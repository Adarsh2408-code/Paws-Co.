import urllib
import os
import json
import threading
import requests
import pika
import io
import random
import string
import urllib.parse
from PIL import Image
from fastapi import FastAPI, BackgroundTasks, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from vips_processor.vips_handler import imgeCompression
from ffmpeg_processor.video_handler import compress_video
from awsprovider import aws_provider
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

app = FastAPI(title="Sigma Python Worker API", lifespan=lambda app: lifespan(app))

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# RabbitMQ Configuration
RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", 5672))
RABBITMQ_USER = os.getenv("RABBITMQ_USER", "guest")
RABBITMQ_PASS = os.getenv("RABBITMQ_PASS", "guest")
# Global variables for connection tracking
RABBITMQ_QUEUES = os.getenv(
    "RABBITMQ_QUEUES", "media_video_tasks,media_image_tasks"
).split(",")
_consumer_thread = None
_consumer_connection = None


def process_message(ch, method, properties, body):
    try:
        print(f" [x] Received message body: {body}", flush=True)
        data = json.loads(body)
        print(f" [x] Parsed message data: {data}", flush=True)
        print(f" [x] Received from RabbitMQ ({method.routing_key})", flush=True)

        # Use the shared logic
        process_job_logic(data)

        ch.basic_ack(delivery_tag=method.delivery_tag)
    except Exception as e:
        import traceback

        print(f" [!] Error processing message: {e}", flush=True)
        traceback.print_exc()
        # Acknowledge anyway to avoid clogging, or use nack with requeue=False
        ch.basic_ack(delivery_tag=method.delivery_tag)


def start_rabbitmq_consumer():
    global _consumer_connection
    while True:
        try:
            # If we already have a connection that is open, don't create a new one
            if _consumer_connection and _consumer_connection.is_open:
                print(
                    " [!] RabbitMQ connection already open. Skipping re-connect.",
                    flush=True,
                )
                break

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

            # Ensure the worker only gets one message at a time
            channel.basic_qos(prefetch_count=1)

            for queue in RABBITMQ_QUEUES:
                channel.queue_declare(queue=queue, durable=True)
                channel.basic_consume(queue=queue, on_message_callback=process_message)

            print(
                f" [*] Waiting for messages in {RABBITMQ_QUEUES}. To exit press CTRL+C",
                flush=True,
            )

            channel.start_consuming()
        except pika.exceptions.AMQPConnectionError:
            print(" [!] Connection lost. Retrying in 5 seconds...")
            import time

            time.sleep(5)
        except Exception as e:
            print(f" [!] Unexpected error: {e}")
            import time

            time.sleep(5)


# rabbit MQ worker for image processing


def compress_image_with_worker(data: dict):
    if data is None:
        return
    try:
        source = data.get("s3Url") or data.get("sourceUrl")
        if not source:
            print(" [!] No s3Url or sourceUrl found in message data", flush=True)
            return

        # Get the original name or derive from source
        name = (
            data.get("originalName") or os.path.basename(source) or "unknown_image.jpg"
        )

        # Create a safe filename (replace spaces and special chars)
        safe_name = "".join([c if c.isalnum() or c in "._-" else "_" for c in name])

        # get image from public url in form of stream
        print(f" [x] Fetching image from: {source}", flush=True)
        response = requests.get(source, stream=True)

        # open and save image to a folder
        if response.status_code == 200:
            if not os.path.exists("rawImages"):
                os.makedirs("rawImages")

            file_path = f"rawImages/{safe_name}"
            with open(file_path, "wb") as f:
                for chunk in response.iter_content(chunk_size=1024):
                    f.write(chunk)

            print(f" [x] Image downloaded to {file_path}", flush=True)

            img_content, file_size = imgeCompression(
                file_path, safe_name, 50, s3_key=data.get("filePath")
            )
            print(f" [x] Image compressed successfully", flush=True)
            print(f" [x] Image size: {file_size}", flush=True)

        # convert to image using PIL
        # image = Image.open(encoded_name)

    except Exception as e:
        import traceback

        print(f" [!] Error fetching or compressing image: {e}", flush=True)
        traceback.print_exc()


def compress_video_with_worker(data: dict):
    if data is None:
        return
    try:
        source = data.get("s3Url") or data.get("sourceUrl")
        if not source:
            print(" [!] No s3Url or sourceUrl found in message data", flush=True)
            return

        name = data.get("originalName") or os.path.basename(source) or "unknown_video.mp4"
        safe_name = "".join([c if c.isalnum() or c in "._-" else "_" for c in name])

        if not os.path.exists("rawVideos"):
            os.makedirs("rawVideos")

        file_path = f"rawVideos/{safe_name}"
        print(f" [x] Fetching video from: {source}", flush=True)
        response = requests.get(source, stream=True)

        if response.status_code == 200:
            with open(file_path, "wb") as f:
                for chunk in response.iter_content(chunk_size=1024 * 1024):  # 1MB chunks for video
                    f.write(chunk)

            print(f" [x] Video downloaded to {file_path}", flush=True)

            if not os.path.exists("compress&CropVideo"):
                os.makedirs("compress&CropVideo")

            output_name = f"compressed_{safe_name}"
            output_path = f"compress&CropVideo/{output_name}"

            success = compress_video(file_path, output_path)

            if success:
                print(f" [x] Video compressed successfully: {output_path}", flush=True)
                # Upload to AWS
                s3_key = data.get("filePath")
                if s3_key:
                    print(f" [x] Uploading processed video to S3: {s3_key}", flush=True)
                    aws_provider.upload_file(output_path, s3_key, content_type="video/mp4")
                    print(f" [x] S3 sync complete", flush=True)
            else:
                print(f" [!] Video compression failed", flush=True)

    except Exception as e:
        import traceback
        print(f" [!] Error fetching or compressing video: {e}", flush=True)
        traceback.print_exc()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _consumer_thread

    # Startup logic
    if _consumer_thread is None or not _consumer_thread.is_alive():
        _consumer_thread = threading.Thread(target=start_rabbitmq_consumer, daemon=True)
        _consumer_thread.start()
        print(" [*] RabbitMQ Consumer Thread Initialized", flush=True)
    else:
        print(" [!] RabbitMQ Consumer Thread already running", flush=True)

    yield

    # Shutdown logic
    if _consumer_connection and _consumer_connection.is_open:
        print(" [*] Closing RabbitMQ connection...", flush=True)
        _consumer_connection.close()


@app.get("/")
async def root():
    return {"message": "Sigma Python Worker is running", "queues": RABBITMQ_QUEUES}


@app.post("/compress")
async def compress_image(file: UploadFile = File(...), quality: int = 70):
    """
    Compresses an uploaded image and returns the result.
    """
    try:
        # Read the image
        img_content = await file.read()
        image = Image.open(io.BytesIO(img_content))

        # Convert RGBA to RGB if necessary (JPEG doesn't support alpha)
        if image.mode in ("RGBA", "P"):
            image = image.convert("RGB")

        # Compress in memory
        out_io = io.BytesIO()
        image.save(out_io, format="JPEG", quality=quality, optimize=True)
        out_io.seek(0)

        return StreamingResponse(
            out_io,
            media_type="image/jpeg",
            headers={
                "Content-Disposition": f"attachment; filename=compressed_{file.filename}"
            },
        )
    except Exception as e:
        return {"error": str(e)}


@app.post("/process-task")
async def manual_process_task(task_data: dict, background_tasks: BackgroundTasks):
    """
    Manually trigger the processing logic for a media task.
    This mimics receiving a message from RabbitMQ.
    """
    # We use background_tasks to not block the HTTP response
    background_tasks.add_task(process_job_logic, task_data)
    return {"message": "Task received and queued for processing", "task": task_data}


def process_job_logic(data: dict):
    # This is the core logic that both RabbitMQ and the API endpoint will use
    try:
        print(f" [x] Processing task: {data}", flush=True)
        job_type = data.get("type") or data.get("jobType")
        
        # Robust check: if type is image but file is mp4, treat as video
        file_path_lower = (data.get("filePath") or "").lower()
        if job_type == "image" and file_path_lower.endswith(".mp4"):
            print(" [!] Task labeled as image but file is .mp4. Treating as video.", flush=True)
            job_type = "video"
            
        if job_type == "video":
            compress_video_with_worker(data)
        else:
            # Default to image for backward compatibility
            compress_image_with_worker(data)
            
        print(" [x] Processing complete", flush=True)
    except Exception as e:
        print(f" [!] Error during processing: {e}", flush=True)


@app.get("/health")
async def health_check():
    return {"status": "healthy", "rabbitmq": "connected (background thread)"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
