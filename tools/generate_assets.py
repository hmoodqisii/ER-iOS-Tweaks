#!/usr/bin/env python3
"""Write the realistic source icon. Pixel-art sprites are no longer used."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]


def write_icon():
    size = 180
    img = Image.new("RGB", (size, size), (12, 16, 28))
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rounded_rectangle((28, 72, 152, 112), radius=20, fill=(4, 5, 8, 255))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle((24, 68, 156, 116), radius=24, outline=(120, 196, 255, 220), width=6)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=4))
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.arc((26, 70, 154, 114), start=210, end=40, fill=(230, 244, 255, 255), width=5)
    out = Image.alpha_composite(img.convert("RGBA"), glow)
    out = Image.alpha_composite(out, overlay)
    out = Image.alpha_composite(out, ring)
    dest = ROOT / "assets" / "icon.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.convert("RGB").save(dest, "PNG")
    print(dest)


if __name__ == "__main__":
    write_icon()
