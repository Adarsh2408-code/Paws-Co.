import subprocess
import os
import logging

logger = logging.getLogger(__name__)


def compress_video(
    input_path, output_path, target_width=1080, target_height=1920, crf=23
):
    """
    Compresses and resizes a video to 9:16 ratio for reels.
    Uses center crop if the aspect ratio is different.
    """
    ffmpeg_path = os.getenv("FFMPEG_PATH", "ffmpeg")
    try:
        # Check if ffmpeg is available
        try:
            subprocess.run(
                [ffmpeg_path, "-version"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
        except (subprocess.CalledProcessError, FileNotFoundError):
            logger.error(
                f"FFmpeg not found at '{ffmpeg_path}'. Please install FFmpeg or set FFMPEG_PATH in .env."
            )
            return False

        # FFmpeg filter string:
        # 1. Scale to fit the target dimensions while maintaining aspect ratio
        # 2. Crop to the target dimensions
        # This handles both horizontal and vertical videos to result in a 9:16 output
        filter_complex = (
            f"scale='if(gt(a,{target_width}/{target_height}),-2,{target_width})':"
            f"'if(gt(a,{target_width}/{target_height}),{target_height},-2)',"
            f"crop={target_width}:{target_height}"
        )

        command = [
            ffmpeg_path,
            "-y",  # Overwrite output
            "-i",
            input_path,
            "-vf",
            filter_complex,
            "-c:v",
            "libx264",
            "-crf",
            str(crf),  # Compression level (18-28 is good, higher is more compressed)
            "-preset",
            "medium",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-movflags",
            "+faststart",  # Better for web streaming
            output_path,
        ]

        logger.info(f"Running FFmpeg command: {' '.join(command)}")
        result = subprocess.run(command, capture_output=True, text=True)

        if result.returncode != 0:
            logger.error(f"FFmpeg error: {result.stderr}")
            return False

        logger.info(f"Video compressed successfully: {output_path}")
        return True

    except Exception as e:
        logger.error(f"Error during video compression: {e}")
        return False
