import pyvips
import os

try:
    print(f"pyvips version: {pyvips.__version__}")
    # Create a small dummy image
    image = pyvips.Image.black(100, 100)
    image.write_to_file("test_vips.jpg")
    print("pyvips test successful")
    if os.path.exists("test_vips.jpg"):
        os.remove("test_vips.jpg")
except Exception as e:
    print(f"pyvips test failed: {e}")
