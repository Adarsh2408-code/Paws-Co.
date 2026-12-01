import pyvips
import os
from awsprovider import aws_provider


def imgeCompression(
    path: str, originalName: str, compress: int, s3_key: str = None
) -> tuple:
    """
    Compress image using pyvips.

    Args:
        path (str): Input image path
        compress (int): Compression quality (1-100)

    Returns:
        str: Output file path
    """
    try:
        # check if file exitst
        if not os.path.isfile(path):
            raise FileNotFoundError(f"File not found: {path}")

        image = pyvips.Image.new_from_file(path)
        output_path = f"{os.path.splitext(path)[0]}_compressed.jpg"

        image.write_to_file(
            output_path,
            Q=compress,  # JPEG quality
            optimize_coding=True,
            strip=True,
        )

        # get file
        with open(output_path, "rb") as f:
            file_content = f.read()

        # get file size
        file_size = os.path.getsize(output_path)

        # compress image
        print(f" [x] Starting crop_for_reels for {output_path}", flush=True)
        final_reel_path = crop_for_reels(output_path, originalName)

        # Upload to AWS if s3_key is provided
        if s3_key:
            print(f" [x] Uploading processed image to S3: {s3_key}", flush=True)
            aws_provider.upload_file(
                final_reel_path, object_name=s3_key, content_type="image/jpeg"
            )

        # remove intermediate compressed file
        if os.path.exists(output_path):
            os.remove(output_path)

        return file_content, file_size

    except Exception as e:
        raise e


def crop_for_reels(input_path: str, output_path: str):
    # Load the image
    image = pyvips.Image.new_from_file(input_path)

    # Target Aspect Ratio (9:16)
    target_ratio = 9 / 16

    width = image.width
    height = image.height
    current_ratio = width / height

    if current_ratio > target_ratio:
        # Image is too wide (Landscape)
        # We keep the height and calculate a narrower width
        new_height = height
        new_width = int(height * target_ratio)
    else:
        # Image is too tall
        # We keep the width and calculate a shorter height
        new_width = width
        new_height = int(width / target_ratio)

    # Use smartcrop to center the "interesting" part of the image
    # 'interesting' can be: 'none', 'centre', 'entropy', 'attention'
    cropped_image = image.smartcrop(new_width, new_height, interesting="attention")

    # Final resize to standard Reel dimensions (1080x1920) for consistency
    # This ensures even small photos are scaled up/down to the right size
    scale = 1080 / new_width
    final_image = cropped_image.resize(scale)

    print(f"file name is {output_path}")

    # Ensure the directory exists
    target_dir = "compress&CropImage"
    if not os.path.exists(target_dir):
        os.makedirs(target_dir)

    final_output_path = os.path.join(target_dir, os.path.basename(output_path))
    print(f" [x] Saving final reel image to: {final_output_path}", flush=True)

    # Save the result
    final_image.write_to_file(final_output_path, Q=90, optimize_coding=True)
    print(f" [x] Successfully saved reel image: {final_output_path}", flush=True)

    return final_output_path
