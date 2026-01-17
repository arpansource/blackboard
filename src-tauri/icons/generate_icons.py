#!/usr/bin/env python3
from PIL import Image
import os

# Load the source logo
source_path = "blackboard-logo.png"
if not os.path.exists(source_path):
    print(f"Error: {source_path} not found")
    exit(1)

logo = Image.open(source_path)

# Ensure the image is in RGBA format (required by Tauri)
if logo.mode != 'RGBA':
    logo = logo.convert('RGBA')
    print(f"Converted logo to RGBA format")

# Generate required sizes
sizes = {
    "32x32.png": (32, 32),
    "128x128.png": (128, 128),
    "128x128@2x.png": (256, 256),
}

for filename, size in sizes.items():
    resized = logo.resize(size, Image.Resampling.LANCZOS)
    # Ensure RGBA format
    if resized.mode != 'RGBA':
        resized = resized.convert('RGBA')
    resized.save(filename, format='PNG')
    print(f"Generated {filename} ({size[0]}x{size[1]}) in RGBA format")

# Generate ICO file (Windows) - multi-size ICO
ico_sizes = [16, 32, 48, 64, 128, 256]
ico_images = []
for size in ico_sizes:
    resized = logo.resize((size, size), Image.Resampling.LANCZOS)
    # Ensure RGBA format
    if resized.mode != 'RGBA':
        resized = resized.convert('RGBA')
    ico_images.append(resized)

# Save as ICO (ICO format supports RGBA)
ico_images[0].save("icon.ico", format="ICO", sizes=[(s, s) for s in ico_sizes])
print("Generated icon.ico in RGBA format")
