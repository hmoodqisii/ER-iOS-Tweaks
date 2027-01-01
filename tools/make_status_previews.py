#!/usr/bin/env python3
"""Realistic status-bar mockups for the new tweaks. Drawings, not phone captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "previews"
SCALE = 3


def font(size, bold=False):
    path = "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf" if bold else "/usr/share/fonts/truetype/macos/Inter-Medium.ttf"
    return ImageFont.truetype(path, size) if Path(path).is_file() else ImageFont.load_default()


def base():
    w, h = 420 * SCALE, 120 * SCALE
    img = Image.new("RGB", (w, h), (28, 24, 48))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((147 * SCALE, 18 * SCALE, 273 * SCALE, 54 * SCALE), radius=18 * SCALE, fill=(6, 6, 8))
    d.text((24 * SCALE, 22 * SCALE), "9:41", fill=(255, 255, 255), font=font(15 * SCALE, True))
    return img, d


def save(img, name):
    OUT.mkdir(exist_ok=True)
    dest = OUT / name
    img.save(dest, "PNG")
    print(dest)


def main():
    img, d = base()
    d.text((210 * SCALE, 62 * SCALE), "↓ 1.2 MB/s    ↑ 84 KB/s", fill=(235, 242, 255), font=font(11 * SCALE), anchor="ma")
    save(img, "er-net-speed.png")

    img, d = base()
    d.text((24 * SCALE, 22 * SCALE), "9:41", fill=(28, 24, 48), font=font(15 * SCALE, True))
    d.text((24 * SCALE, 16 * SCALE), "9:41", fill=(255, 255, 255), font=font(13 * SCALE, True))
    d.text((24 * SCALE, 34 * SCALE), "2027-01-01", fill=(220, 226, 240), font=font(9 * SCALE))
    save(img, "er-status-date.png")

    img, d = base()
    d.text((392 * SCALE, 24 * SCALE), "82% +", fill=(255, 255, 255), font=font(12 * SCALE, True), anchor="ra")
    save(img, "er-battery-hint.png")


if __name__ == "__main__":
    main()
