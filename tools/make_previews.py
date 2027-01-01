#!/usr/bin/env python3
"""Write a short GIF preview for each package from its generated PNG frames."""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from catalog import PACKAGES  # noqa: E402

OUT = ROOT / "previews"


def frames_for(pkg_id: str) -> list[Image.Image]:
    folder = ROOT / "assets" / "sprites" / pkg_id
    paths = sorted(folder.glob("*.png"))
    images = []
    for path in paths[:8]:
        images.append(Image.open(path).convert("RGBA"))
    if not images:
        raise SystemExit(f"no frames for {pkg_id}")
    return images


def main():
    OUT.mkdir(exist_ok=True)
    for pkg in PACKAGES:
        if not pkg.get("frames"):
            continue
        frames = frames_for(pkg["id"])
        canvas = []
        for frame in frames:
            bg = Image.new("RGBA", (160, 160), (18, 22, 32, 255))
            fitted = frame.copy()
            fitted.thumbnail((128, 128), Image.NEAREST)
            bg.paste(fitted, ((160 - fitted.width) // 2, (160 - fitted.height) // 2), fitted)
            canvas.append(bg.convert("P", palette=Image.ADAPTIVE))
        dest = OUT / f"{pkg['id']}.gif"
        canvas[0].save(dest, save_all=True, append_images=canvas[1:], duration=90, loop=0)
        print(dest.relative_to(ROOT))
    from PIL import ImageDraw
    sheet = Image.new("RGBA", (660, 220), (18, 22, 32, 255))
    draw = ImageDraw.Draw(sheet)
    skins = [
        ("er-charge-brew", (232, 196, 92), "Day"),
        ("er-island-eyes", (40, 70, 120), "Night"),
        ("er-screen-falcon", (20, 90, 50), "Ramadan"),
        ("er-mischief-goose", (180, 140, 40), "Eid"),
        ("er-icon-pinball", (10, 110, 55), "National"),
    ]
    for i, (pkg_id, tint, label) in enumerate(skins):
        frame = frames_for(pkg_id)[0]
        tile = Image.new("RGBA", (120, 170), tint + (255,))
        fitted = frame.copy()
        fitted.thumbnail((96, 96), Image.NEAREST)
        tile.paste(fitted, ((120 - fitted.width) // 2, 36), fitted)
        sheet.paste(tile, (12 + i * 128, 16), tile)
        draw.text((18 + i * 128, 190), label, fill=(255, 248, 236, 255))
    dest = OUT / "skins-contact-sheet.png"
    sheet.save(dest)
    print(dest.relative_to(ROOT))
    for name, pkg_id, tint in (
        ("tiktok-mode", "er-island-eyes", (28, 18, 36)),
        ("charging-preview", "er-charge-brew", (36, 28, 16)),
    ):
        frames = frames_for(pkg_id)
        canvas = []
        for frame in frames[:8]:
            bg = Image.new("RGBA", (180, 180), tint + (255,))
            fitted = frame.copy()
            fitted.thumbnail((140, 140), Image.NEAREST)
            bg.paste(fitted, ((180 - fitted.width) // 2, (180 - fitted.height) // 2), fitted)
            canvas.append(bg.convert("P", palette=Image.ADAPTIVE))
        gif = OUT / f"{name}.gif"
        canvas[0].save(gif, save_all=True, append_images=canvas[1:], duration=90, loop=0)
        print(gif.relative_to(ROOT))


if __name__ == "__main__":
    main()
