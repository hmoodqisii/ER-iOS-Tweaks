#!/usr/bin/env python3
"""رسم معاينة لحلقة الجزيرة. مو تصوير من جوال."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "previews"
OUT.mkdir(exist_ok=True)

frames = []
for i in range(16):
    img = Image.new("RGB", (240, 120), (12, 14, 20))
    draw = ImageDraw.Draw(img)
    box = (58, 28, 182, 68)
    draw.rounded_rectangle(box, radius=20, outline=(40, 44, 54), width=3)
    # قوس يتحرك حول الإطار
    start = (i * 22) % 360
    draw.arc(box, start=start, end=start + 70, fill=(120, 210, 255), width=4)
    frames.append(img)
dest = OUT / "er-island-ring.gif"
frames[0].save(dest, save_all=True, append_images=frames[1:], duration=80, loop=0)
print(dest)
