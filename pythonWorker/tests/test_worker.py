import hashlib
import hmac
import importlib
import json
import os
import subprocess
import sys
import tempfile
import types
from unittest.mock import MagicMock, patch

try:
    import pytest
except ImportError:  # pragma: no cover - fallback when pytest is not installed in shell
    pytest = None

WORKER_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if WORKER_DIR not in sys.path:
    sys.path.insert(0, WORKER_DIR)


def _install_stub_if_missing(module_name: str, builder):
    if module_name in sys.modules:
        return
    try:
        importlib.import_module(module_name)
    except ImportError:
        sys.modules[module_name] = builder()


def _ensure_optional_dependencies_stubbed():
    """
    Allow importing real worker modules in minimal shells that lack pyvips, pika,
    boto3, dotenv, requests, or fastapi. When real packages are installed, they are used directly.
    """
    def _dotenv_stub():
        mod = types.ModuleType("dotenv")
        mod.load_dotenv = lambda *args, **kwargs: None
        return mod

    def _boto3_stub():
        mod = types.ModuleType("boto3")
        mod.client = MagicMock()
        return mod

    def _botocore_config_stub():
        mod = types.ModuleType("botocore.config")
        class Config:
            def __init__(self, **kwargs):
                self.kwargs = kwargs
        mod.Config = Config
        return mod

    def _botocore_stub():
        mod = types.ModuleType("botocore")
        return mod

    def _pika_stub():
        mod = types.ModuleType("pika")
        exceptions_mod = types.ModuleType("pika.exceptions")
        exceptions_mod.AMQPConnectionError = type("AMQPConnectionError", (Exception,), {})
        mod.exceptions = exceptions_mod
        mod.PlainCredentials = MagicMock()
        mod.ConnectionParameters = MagicMock()
        mod.BlockingConnection = MagicMock()
        sys.modules["pika.exceptions"] = exceptions_mod
        return mod

    def _requests_stub():
        mod = types.ModuleType("requests")
        mod.get = MagicMock()
        mod.post = MagicMock()
        mod.Response = object
        return mod

    def _fastapi_stub():
        mod = types.ModuleType("fastapi")
        class FastAPI:
            def __init__(self, *args, **kwargs):
                self.routes = {}
            def get(self, path):
                def decorator(fn):
                    self.routes[path] = fn
                    return fn
                return decorator
        mod.FastAPI = FastAPI
        responses = types.ModuleType("fastapi.responses")
        class JSONResponse:
            def __init__(self, status_code=200, content=None):
                self.status_code = status_code
                self.content = content
        responses.JSONResponse = JSONResponse
        sys.modules["fastapi.responses"] = responses
        return mod

    def _pyvips_stub():
        mod = types.ModuleType("pyvips")
        class Image:
            @staticmethod
            def new_from_file(path, access=None):
                raise RuntimeError("Stub pyvips image should be mocked in tests")
        mod.Image = Image
        return mod

    _install_stub_if_missing("dotenv", _dotenv_stub)
    _install_stub_if_missing("boto3", _boto3_stub)
    _install_stub_if_missing("botocore", _botocore_stub)
    _install_stub_if_missing("botocore.config", _botocore_config_stub)
    _install_stub_if_missing("pika", _pika_stub)
    _install_stub_if_missing("requests", _requests_stub)
    _install_stub_if_missing("fastapi", _fastapi_stub)
    _install_stub_if_missing("pyvips", _pyvips_stub)


_ensure_optional_dependencies_stubbed()

import awsprovider  # noqa: E402
import main as worker_main  # noqa: E402
from ffmpeg_processor import video_handler  # noqa: E402
from vips_processor import vips_handler  # noqa: E402


class _FakeVipsImage:
    def __init__(self, width: int, height: int):
        self.width = width
        self.height = height
        self.written = []

    def smartcrop(self, crop_w: int, crop_h: int, interesting: str = "attention"):
        return _FakeVipsImage(crop_w, crop_h)

    def resize(self, scale: float):
        return _FakeVipsImage(round(self.width * scale), round(self.height * scale))

    def write_to_file(self, output_path: str, Q: int = 82, strip: bool = True):
        with open(output_path, "wb") as f:
            f.write(f"RIFFxxxxWEBP:{self.width}x{self.height}".encode("ascii"))
        self.written.append((output_path, self.width, self.height, Q, strip))


def test_generate_image_presets_creates_three_square_webp_files():
    with tempfile.TemporaryDirectory() as tmpdir:
        input_path = os.path.join(tmpdir, "raw.jpg")
        with open(input_path, "wb") as f:
            f.write(b"\xff\xd8\xff\xe0test")

        out_dir = os.path.join(tmpdir, "out")
        fake_src = _FakeVipsImage(2400, 1600)

        with patch.object(vips_handler.pyvips.Image, "new_from_file", return_value=fake_src):
            presets = vips_handler.generate_image_presets(input_path, out_dir)

        assert set(presets.keys()) == {"thumb", "card", "full"}
        expected = {"thumb": b"300x300", "card": b"600x600", "full": b"1200x1200"}
        for name, expected_dim in expected.items():
            path = presets[name]
            assert path.endswith(f"{name}.webp")
            assert os.path.isfile(path)
            with open(path, "rb") as f:
                data = f.read()
            assert expected_dim in data


def test_generate_image_presets_rejects_decompression_bomb():
    with tempfile.TemporaryDirectory() as tmpdir:
        input_path = os.path.join(tmpdir, "bomb.jpg")
        with open(input_path, "wb") as f:
            f.write(b"\xff\xd8\xff\xe0bomb")

        huge = _FakeVipsImage(20000, 20000)
        with patch.object(vips_handler.pyvips.Image, "new_from_file", return_value=huge):
            try:
                vips_handler.generate_image_presets(input_path, tmpdir)
                raise AssertionError("Expected ValueError for decompression bomb image")
            except ValueError as exc:
                assert "exceeds" in str(exc)


def test_compress_video_uses_safe_subprocess_without_shell():
    with tempfile.TemporaryDirectory() as tmpdir:
        input_path = os.path.join(tmpdir, "in.mp4")
        output_path = os.path.join(tmpdir, "out.mp4")
        with open(input_path, "wb") as f:
            f.write(b"\x00\x00\x00\x18ftypmp42")

        def fake_run(cmd, **kwargs):
            assert isinstance(cmd, list)
            assert kwargs.get("shell", False) is False
            assert kwargs.get("check") is True
            assert kwargs.get("timeout") == 120
            assert "libx264" in cmd
            with open(output_path, "wb") as out:
                out.write(b"transcoded-h264")
            return subprocess.CompletedProcess(cmd, 0, "", "")

        with patch.object(video_handler.subprocess, "run", side_effect=fake_run):
            result = video_handler.compress_video(input_path, output_path)

        assert result == output_path
        assert os.path.isfile(output_path)


def test_process_job_logic_cleans_temp_directory_on_success_and_failure():
    created_dirs = []
    real_tempdir = tempfile.TemporaryDirectory

    class SpyTemporaryDirectory(real_tempdir):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            created_dirs.append(self.name)

    fake_provider = MagicMock()
    fake_provider.upload_file.side_effect = lambda path, key, content_type=None: f"https://cdn.test/{key}"

    fake_response = MagicMock()
    fake_response.iter_content.return_value = [b"\xff\xd8\xff\xe0" + b"0" * 32]
    fake_response.raise_for_status.return_value = None
    fake_response.__enter__.return_value = fake_response
    fake_response.__exit__.return_value = False

    fake_callback_response = MagicMock()
    fake_callback_response.raise_for_status.return_value = None

    job = {
        "mediaId": 77,
        "productId": 12,
        "type": "image",
        "storageKey": "raw/12/uuid.jpg",
        "sourceUrl": "https://cdn.test/raw/12/uuid.jpg",
        "callbackUrl": "https://api.test/api/internal/media/77/complete",
    }

    with patch.object(worker_main.tempfile, "TemporaryDirectory", SpyTemporaryDirectory), \
         patch.object(worker_main, "get_aws_provider", return_value=fake_provider), \
         patch.object(worker_main, "CALLBACK_SECRET", "test-secret"), \
         patch.object(worker_main.requests, "get", return_value=fake_response) as mock_get, \
         patch.object(worker_main.requests, "post", return_value=fake_callback_response) as mock_post, \
         patch.object(vips_handler.pyvips.Image, "new_from_file", return_value=_FakeVipsImage(1500, 1500)):
        result = worker_main.process_job_logic(job)

    assert result["status"] == "Ready"
    assert len(created_dirs) == 1
    assert not os.path.exists(created_dirs[0])
    assert mock_get.call_args.kwargs["timeout"] == 30
    assert mock_post.call_args.kwargs["timeout"] == 30
    sent_body = mock_post.call_args.kwargs["data"]
    sent_sig = mock_post.call_args.kwargs["headers"]["X-Worker-Signature"]
    expected_sig = hmac.new(b"test-secret", sent_body, hashlib.sha256).hexdigest()
    assert sent_sig == expected_sig

    # Verify cleanup on failure as well
    created_dirs.clear()
    with patch.object(worker_main.tempfile, "TemporaryDirectory", SpyTemporaryDirectory), \
         patch.object(worker_main, "get_aws_provider", return_value=fake_provider), \
         patch.object(worker_main.requests, "get", side_effect=RuntimeError("download boom")):
        try:
            worker_main.process_job_logic(job)
            raise AssertionError("Expected RuntimeError")
        except RuntimeError:
            pass

    assert len(created_dirs) == 1
    assert not os.path.exists(created_dirs[0])


def test_corrupt_payload_and_callback_failure_trigger_nack_without_ack():
    ch = MagicMock()
    method = MagicMock()
    method.delivery_tag = 42

    # 1. Corrupt JSON payload
    worker_main.process_message(ch, method, None, b"{not-valid-json")
    ch.basic_ack.assert_not_called()
    ch.basic_nack.assert_called_once_with(delivery_tag=42, requeue=False)

    # 2. Valid JSON but processing/callback fails -> sends Failed callback best effort and nacks
    ch.reset_mock()
    payload = json.dumps({
        "mediaId": 99,
        "productId": 5,
        "type": "image",
        "sourceUrl": "https://cdn.test/raw/5/broken.jpg",
        "callbackUrl": "https://api.test/api/internal/media/99/complete",
    }).encode("utf-8")

    with patch.object(worker_main, "process_job_logic", side_effect=RuntimeError("corrupt media")), \
         patch.object(worker_main, "_send_failed_callback_best_effort") as mock_failed_cb:
        worker_main.process_message(ch, method, None, payload)

    ch.basic_ack.assert_not_called()
    mock_failed_cb.assert_called_once()
    ch.basic_nack.assert_called_once_with(delivery_tag=42, requeue=False)


def test_process_message_acks_only_after_processing_and_callback_succeed():
    ch = MagicMock()
    method = MagicMock()
    method.delivery_tag = 7
    payload = json.dumps({"mediaId": 10, "productId": 2, "type": "image", "sourceUrl": "https://cdn.test/ok.jpg"}).encode("utf-8")

    with patch.object(worker_main, "process_job_logic", return_value={"status": "Ready"}):
        worker_main.process_message(ch, method, None, payload)

    ch.basic_ack.assert_called_once_with(delivery_tag=7)
    ch.basic_nack.assert_not_called()


def test_aws_provider_supports_s3_endpoint_url_and_raises_on_upload_error():
    env = {
        "AWS_ACCESS_KEY": "key",
        "AWS_SECRET_KEY": "secret",
        "AWS_BUCKET_NAME": "pawsco-r2",
        "S3_ENDPOINT_URL": "https://acct.r2.cloudflarestorage.com",
        "S3_FORCE_PATH_STYLE": "true",
    }
    mock_s3 = MagicMock()
    with patch.dict(os.environ, env, clear=False), \
         patch.object(awsprovider.boto3, "client", return_value=mock_s3) as mock_client:
        provider = awsprovider.AWSProvider()

    assert mock_client.call_args.kwargs["endpoint_url"] == "https://acct.r2.cloudflarestorage.com"
    assert provider.build_public_url("processed/1/thumb.webp") == (
        "https://acct.r2.cloudflarestorage.com/pawsco-r2/processed/1/thumb.webp"
    )

    mock_s3.upload_file.side_effect = RuntimeError("S3 outage")
    try:
        provider.upload_file("/tmp/nonexistent", "processed/1/thumb.webp", content_type="image/webp")
        raise AssertionError("Expected upload_file to raise on failure")
    except RuntimeError as exc:
        assert "S3 outage" in str(exc)


def test_declare_rabbitmq_topology_sets_durable_dlq():
    ch = MagicMock()
    worker_main.declare_rabbitmq_topology(ch)

    ch.exchange_declare.assert_called_once_with(
        exchange="media.dlx",
        exchange_type="direct",
        durable=True,
        auto_delete=False,
    )
    ch.queue_declare.assert_any_call(
        queue="media.process.dlq",
        durable=True,
        exclusive=False,
        auto_delete=False,
    )
    ch.queue_bind.assert_called_once_with(
        queue="media.process.dlq",
        exchange="media.dlx",
        routing_key="media.process.dlq",
    )
    ch.queue_declare.assert_any_call(
        queue="media.process",
        durable=True,
        exclusive=False,
        auto_delete=False,
        arguments={
            "x-dead-letter-exchange": "media.dlx",
            "x-dead-letter-routing-key": "media.process.dlq",
        },
    )


if __name__ == "__main__":
    tests = [obj for name, obj in list(globals().items()) if name.startswith("test_") and callable(obj)]
    for test_fn in tests:
        test_fn()
        print(f"PASS {test_fn.__name__}")
    print(f"\nRan {len(tests)} tests successfully.")
