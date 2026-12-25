import logging
import os
import subprocess

logger = logging.getLogger(__name__)

FFMPEG_TIMEOUT_SECONDS = int(os.getenv("FFMPEG_TIMEOUT_SECONDS", "120"))


def compress_video(
    input_path: str,
    output_path: str,
    max_width: int = 1280,
    crf: int = 23,
    timeout: int = FFMPEG_TIMEOUT_SECONDS,
) -> str:
    """
    Transcode a product video to web-ready H.264 MP4 using subprocess.run with
    NO shell=True, strict check=True, and a hard timeout.
    Raises FileNotFoundError, CalledProcessError, TimeoutExpired, or RuntimeError on failure.
    """
    if not os.path.isfile(input_path):
        raise FileNotFoundError(f"Input video not found: {input_path}")

    ffmpeg_path = os.getenv("FFMPEG_PATH", "ffmpeg")

    # Preserve aspect ratio while capping width and ensuring even dimensions for yuv420p
    scale_filter = f"scale='min({max_width},iw)':-2"

    command = [
        ffmpeg_path,
        "-y",
        "-i",
        input_path,
        "-vf",
        scale_filter,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        str(crf),
        "-preset",
        "medium",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        output_path,
    ]

    logger.info("Running FFmpeg H.264 transcode", extra={"ffmpeg": ffmpeg_path, "timeoutSeconds": timeout})
    subprocess.run(
        command,
        check=True,
        timeout=timeout,
        capture_output=True,
        text=True,
    )

    if not os.path.isfile(output_path) or os.path.getsize(output_path) == 0:
        raise RuntimeError(f"FFmpeg produced an empty or missing output file: {output_path}")

    logger.info("Video transcode complete", extra={"outputPath": output_path, "sizeBytes": os.path.getsize(output_path)})
    return output_path
