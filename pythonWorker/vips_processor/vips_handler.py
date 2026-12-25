import logging
import os

import pyvips

logger = logging.getLogger(__name__)

# Decompression-bomb guards
MAX_IMAGE_DIMENSION = int(os.getenv("MAX_IMAGE_DIMENSION", "10000"))
MAX_IMAGE_PIXELS = int(os.getenv("MAX_IMAGE_PIXELS", "50000000"))  # 50 MP

# Square 1:1 WebP output presets
IMAGE_PRESETS: dict[str, int] = {
    "thumb": 300,
    "card": 600,
    "full": 1200,
}

DEFAULT_WEBP_QUALITY = int(os.getenv("WEBP_QUALITY", "82"))


def validate_image_dimensions(
    width: int,
    height: int,
    max_dimension: int = MAX_IMAGE_DIMENSION,
    max_pixels: int = MAX_IMAGE_PIXELS,
) -> None:
    """Guard against malformed or decompression-bomb images."""
    if width <= 0 or height <= 0:
        raise ValueError(f"Invalid image dimensions: {width}x{height}")
    if width > max_dimension or height > max_dimension:
        raise ValueError(
            f"Image dimension {width}x{height} exceeds maximum allowed dimension of {max_dimension}px."
        )
    if width * height > max_pixels:
        raise ValueError(
            f"Image pixel count {width * height} exceeds maximum allowed limit of {max_pixels} pixels."
        )


def generate_image_presets(
    input_path: str,
    output_dir: str,
    presets: dict[str, int] | None = None,
    quality: int = DEFAULT_WEBP_QUALITY,
    max_dimension: int = MAX_IMAGE_DIMENSION,
    max_pixels: int = MAX_IMAGE_PIXELS,
) -> dict[str, str]:
    """
    Generate square 1:1 WebP presets (thumb 300x300, card 600x600, full 1200x1200)
    into output_dir using pyvips. Validates dimensions before processing to prevent
    decompression bombs.
    """
    if not os.path.isfile(input_path):
        raise FileNotFoundError(f"Input image not found: {input_path}")

    os.makedirs(output_dir, exist_ok=True)
    target_presets = presets or IMAGE_PRESETS

    image = pyvips.Image.new_from_file(input_path, access="random")
    width = int(image.width)
    height = int(image.height)
    validate_image_dimensions(width, height, max_dimension=max_dimension, max_pixels=max_pixels)

    # Smart-crop to 1:1 square centered on the most salient region
    side = min(width, height)
    square_image = image.smartcrop(side, side, interesting="attention")

    generated_paths: dict[str, str] = {}
    for preset_name, target_size in target_presets.items():
        scale = target_size / float(side)
        resized = square_image.resize(scale)
        output_path = os.path.join(output_dir, f"{preset_name}.webp")
        resized.write_to_file(output_path, Q=quality, strip=True)
        generated_paths[preset_name] = output_path
        logger.info(
            "Generated WebP preset",
            extra={"preset": preset_name, "size": target_size, "outputPath": output_path},
        )

    return generated_paths
