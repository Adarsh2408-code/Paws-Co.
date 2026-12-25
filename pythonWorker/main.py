import hashlib
import hmac
import json
import logging
import os
import tempfile
import threading
import time
from contextlib import asynccontextmanager

import pika
import requests
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from awsprovider import get_aws_provider
from ffmpeg_processor.video_handler import compress_video
from vips_processor.vips_handler import generate_image_presets

load_dotenv()


class JsonLogFormatter(logging.Formatter):
    _RESERVED = {
        "name", "msg", "args", "levelname", "levelno", "pathname", "filename",
        "module", "exc_info", "exc_text", "stack_info", "lineno", "funcName",
        "created", "msecs", "relativeCreated", "thread", "threadName",
        "processName", "process", "taskName", "message",
    }

    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for key, value in record.__dict__.items():
            if key not in self._RESERVED and not key.startswith("_"):
                payload[key] = value
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def _configure_logging() -> logging.Logger:
    root = logging.getLogger()
    root.setLevel(os.getenv("LOG_LEVEL", "INFO").upper())
    handler = logging.StreamHandler()
    handler.setFormatter(JsonLogFormatter())
    root.handlers.clear()
    root.addHandler(handler)
    return logging.getLogger("media_worker")


logger = _configure_logging()

# RabbitMQ Configuration
RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", "5672"))
RABBITMQ_USER = os.getenv("RABBITMQ_USER", "guest")
RABBITMQ_PASS = os.getenv("RABBITMQ_PASS", "guest")

PROCESS_QUEUE = os.getenv("RABBITMQ_QUEUE", "media.process")
DEAD_LETTER_EXCHANGE = os.getenv("RABBITMQ_DLX", "media.dlx")
DEAD_LETTER_QUEUE = os.getenv("RABBITMQ_DLQ", "media.process.dlq")
DEAD_LETTER_ROUTING_KEY = os.getenv("RABBITMQ_DLQ_ROUTING_KEY", "media.process.dlq")

# Worker HTTP / Security Configuration
HTTP_TIMEOUT_SECONDS = 30
MAX_DOWNLOAD_IMAGE_BYTES = 10 * 1024 * 1024
MAX_DOWNLOAD_VIDEO_BYTES = 100 * 1024 * 1024
CALLBACK_BASE_URL = (os.getenv("MEDIA_CALLBACK_BASE_URL") or "").rstrip("/")
CALLBACK_SECRET = os.getenv("MEDIA_CALLBACK_SECRET") or ""

_consumer_thread: threading.Thread | None = None
_consumer_connection = None
_shutdown_event = threading.Event()


def sign_payload(raw_body: bytes, secret: str) -> str:
    """Compute lowercase hex HMAC-SHA256 signature over raw callback body bytes."""
    if not secret:
        raise ValueError("MEDIA_CALLBACK_SECRET is not configured.")
    return hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


def send_completion_callback(
    media_id: int | str,
    payload: dict,
    callback_url: str | None = None,
    secret: str | None = None,
    timeout: int = HTTP_TIMEOUT_SECONDS,
) -> requests.Response:
    """
    Send an HMAC-SHA256 signed completion callback to the backend API.
    Always uses timeout=30 and raise_for_status().
    """
    target_url = callback_url or (
        f"{CALLBACK_BASE_URL}/api/internal/media/{media_id}/complete" if CALLBACK_BASE_URL else ""
    )
    if not target_url:
        raise ValueError("Media completion callback URL is not configured.")

    signing_secret = secret if secret is not None else CALLBACK_SECRET
    raw_body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    signature = sign_payload(raw_body, signing_secret)

    headers = {
        "Content-Type": "application/json",
        "X-Worker-Signature": signature,
    }
    response = requests.post(target_url, data=raw_body, headers=headers, timeout=timeout)
    response.raise_for_status()
    return response


def _send_failed_callback_best_effort(data: dict | None, reason: str) -> None:
    if not isinstance(data, dict):
        return
    media_id = data.get("mediaId") or data.get("MediaId")
    if media_id is None:
        return

    callback_url = data.get("callbackUrl") or data.get("CallbackUrl")
    if not callback_url and not CALLBACK_BASE_URL:
        return
    if not CALLBACK_SECRET:
        return

    payload = {
        "status": "Failed",
        "failureReason": str(reason)[:500],
    }
    try:
        send_completion_callback(media_id, payload, callback_url=callback_url)
        logger.info("Sent Failed completion callback", extra={"mediaId": media_id})
    except Exception as cb_exc:
        logger.error(
            "Failed to send Failed completion callback",
            extra={"mediaId": media_id, "error": str(cb_exc)},
        )


def download_source_file(source_url: str, destination_path: str, max_bytes: int, timeout: int = HTTP_TIMEOUT_SECONDS) -> int:
    """Stream remote media to destination_path with strict timeout, status check, and size cap."""
    with requests.get(source_url, stream=True, timeout=timeout) as response:
        response.raise_for_status()
        total_bytes = 0
        with open(destination_path, "wb") as out_file:
            for chunk in response.iter_content(chunk_size=1024 * 64):
                if not chunk:
                    continue
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise ValueError(f"Downloaded media exceeds max allowed size of {max_bytes} bytes.")
                out_file.write(chunk)
        if total_bytes == 0:
            raise ValueError("Downloaded media file is empty.")
        return total_bytes


def process_job_logic(data: dict) -> dict:
    """
    Download, process, upload generated assets, and send HMAC-signed Ready callback.
    Every job executes strictly inside tempfile.TemporaryDirectory() so zero temp files leak.
    Raises on any error so callers never ack failed jobs.
    """
    if not isinstance(data, dict):
        raise ValueError("Job payload must be a JSON object.")

    source_url = data.get("sourceUrl") or data.get("SourceUrl") or data.get("s3Url")
    if not source_url or not isinstance(source_url, str):
        raise ValueError("Missing required 'sourceUrl' in job payload.")

    media_id = data.get("mediaId") or data.get("MediaId")
    product_id = data.get("productId") or data.get("ProductId") or "general"
    storage_key = str(data.get("storageKey") or data.get("StorageKey") or data.get("filePath") or "")
    callback_url = data.get("callbackUrl") or data.get("CallbackUrl")

    job_type = str(data.get("type") or data.get("Type") or data.get("jobType") or "image").lower()
    if job_type == "image" and storage_key.lower().endswith(".mp4"):
        job_type = "video"

    if job_type not in ("image", "video"):
        raise ValueError(f"Unsupported job type: {job_type}")

    provider = get_aws_provider()
    object_prefix = f"processed/{product_id}/{media_id if media_id is not None else 'item'}"

    logger.info(
        "Starting media job",
        extra={"mediaId": media_id, "productId": product_id, "jobType": job_type, "storageKey": storage_key},
    )

    with tempfile.TemporaryDirectory(prefix="media_job_") as tmpdir:
        if job_type == "image":
            input_path = os.path.join(tmpdir, "input_image")
            download_source_file(source_url, input_path, max_bytes=MAX_DOWNLOAD_IMAGE_BYTES)

            preset_paths = generate_image_presets(input_path, tmpdir)
            thumb_url = provider.upload_file(preset_paths["thumb"], f"{object_prefix}/thumb.webp", content_type="image/webp")
            card_url = provider.upload_file(preset_paths["card"], f"{object_prefix}/card.webp", content_type="image/webp")
            full_url = provider.upload_file(preset_paths["full"], f"{object_prefix}/full.webp", content_type="image/webp")

            callback_payload = {
                "status": "Ready",
                "thumbUrl": thumb_url,
                "cardUrl": card_url,
                "fullUrl": full_url,
                "videoUrl": None,
            }
        else:
            input_path = os.path.join(tmpdir, "input.mp4")
            output_path = os.path.join(tmpdir, "output.mp4")
            download_source_file(source_url, input_path, max_bytes=MAX_DOWNLOAD_VIDEO_BYTES)

            compress_video(input_path, output_path)
            video_url = provider.upload_file(output_path, f"{object_prefix}/video.mp4", content_type="video/mp4")

            callback_payload = {
                "status": "Ready",
                "thumbUrl": None,
                "cardUrl": None,
                "fullUrl": None,
                "videoUrl": video_url,
            }

    if media_id is not None:
        send_completion_callback(media_id, callback_payload, callback_url=callback_url)

    logger.info(
        "Media job completed successfully",
        extra={"mediaId": media_id, "productId": product_id, "jobType": job_type},
    )
    return callback_payload


def process_message(ch, method, properties, body: bytes) -> None:
    """
    RabbitMQ consumer callback.
    ONLY calls basic_ack AFTER R2/S3 uploads AND HMAC-signed completion callback succeed.
    On unrecoverable errors, attempts a Failed callback, then calls basic_nack(requeue=False)
    to route the message to media.process.dlq.
    """
    data = None
    try:
        data = json.loads(body)
        if not isinstance(data, dict):
            raise ValueError("Decoded RabbitMQ payload is not a JSON object.")

        process_job_logic(data)
        ch.basic_ack(delivery_tag=method.delivery_tag)
        logger.info(
            "Message acknowledged",
            extra={"deliveryTag": method.delivery_tag, "mediaId": data.get("mediaId") or data.get("MediaId")},
        )
    except Exception as exc:
        logger.exception(
            "Unrecoverable media job failure; routing message to DLQ",
            extra={"deliveryTag": method.delivery_tag, "error": str(exc)},
        )
        _send_failed_callback_best_effort(data, str(exc))
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False)


def declare_rabbitmq_topology(channel) -> None:
    """Declare durable dead-letter exchange/queue and durable media.process queue."""
    channel.exchange_declare(
        exchange=DEAD_LETTER_EXCHANGE,
        exchange_type="direct",
        durable=True,
        auto_delete=False,
    )
    channel.queue_declare(
        queue=DEAD_LETTER_QUEUE,
        durable=True,
        exclusive=False,
        auto_delete=False,
    )
    channel.queue_bind(
        queue=DEAD_LETTER_QUEUE,
        exchange=DEAD_LETTER_EXCHANGE,
        routing_key=DEAD_LETTER_ROUTING_KEY,
    )
    channel.queue_declare(
        queue=PROCESS_QUEUE,
        durable=True,
        exclusive=False,
        auto_delete=False,
        arguments={
            "x-dead-letter-exchange": DEAD_LETTER_EXCHANGE,
            "x-dead-letter-routing-key": DEAD_LETTER_ROUTING_KEY,
        },
    )


def start_rabbitmq_consumer() -> None:
    global _consumer_connection
    while not _shutdown_event.is_set():
        try:
            credentials = pika.PlainCredentials(RABBITMQ_USER, RABBITMQ_PASS)
            parameters = pika.ConnectionParameters(
                host=RABBITMQ_HOST,
                port=RABBITMQ_PORT,
                credentials=credentials,
                heartbeat=600,
                blocked_connection_timeout=300,
            )

            _consumer_connection = pika.BlockingConnection(parameters)
            channel = _consumer_connection.channel()
            channel.basic_qos(prefetch_count=1)
            declare_rabbitmq_topology(channel)
            channel.basic_consume(queue=PROCESS_QUEUE, on_message_callback=process_message, auto_ack=False)

            logger.info("Consuming from RabbitMQ", extra={"queue": PROCESS_QUEUE, "dlq": DEAD_LETTER_QUEUE})
            channel.start_consuming()
        except pika.exceptions.AMQPConnectionError as exc:
            logger.warning("RabbitMQ connection lost; retrying", extra={"error": str(exc)})
            time.sleep(5)
        except Exception as exc:
            logger.exception("Unexpected RabbitMQ consumer error; retrying", extra={"error": str(exc)})
            time.sleep(5)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _consumer_thread
    _shutdown_event.clear()
    if _consumer_thread is None or not _consumer_thread.is_alive():
        _consumer_thread = threading.Thread(target=start_rabbitmq_consumer, daemon=True)
        _consumer_thread.start()
        logger.info("RabbitMQ consumer thread initialized")

    yield

    _shutdown_event.set()
    if _consumer_connection and _consumer_connection.is_open:
        logger.info("Closing RabbitMQ connection")
        _consumer_connection.close()


app = FastAPI(title="Paws-Co. Python Media Worker", lifespan=lifespan)


@app.get("/")
async def root():
    return {"service": "paws-co-media-worker", "queue": PROCESS_QUEUE, "dlq": DEAD_LETTER_QUEUE}


@app.get("/health")
async def health_check():
    connected = bool(_consumer_connection and getattr(_consumer_connection, "is_open", False))
    status = "healthy" if connected else "degraded"
    return JSONResponse(
        status_code=200,
        content={
            "status": status,
            "rabbitmq_connected": connected,
            "queue": PROCESS_QUEUE,
            "dlq": DEAD_LETTER_QUEUE,
        },
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
