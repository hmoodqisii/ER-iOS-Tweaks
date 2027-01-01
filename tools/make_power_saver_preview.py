#!/usr/bin/env python3
"""Realistic 3x Settings mockup for Power Saver. Drawing, not a phone screenshot."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ICON = ROOT / "assets" / "icons" / "er-power-saver.png"
PREVIEW = ROOT / "previews" / "er-power-saver-settings.png"
SCALE = 3
PT_W = 430
W = PT_W * SCALE


def font(size: int, arabic: bool = False, bold: bool = False):
    if arabic:
        path = (
            "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
            if bold
            else "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
        )
    else:
        path = (
            "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf"
            if bold
            else "/usr/share/fonts/truetype/macos/Inter-Regular.ttf"
        )
    if Path(path).is_file():
        return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def write_icon():
    size = 180
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=40, fill=(18, 92, 58, 255))
    shade = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.ellipse((-20, 90, 200, 230), fill=(8, 48, 32, 90))
    overlay = Image.alpha_composite(overlay, shade)
    bolt = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bolt)
    bd.polygon(
        [(102, 28), (58, 96), (88, 96), (74, 154), (128, 78), (96, 78)],
        fill=(255, 214, 74, 255),
    )
    glow = bolt.filter(ImageFilter.GaussianBlur(radius=6))
    img = Image.alpha_composite(img, overlay)
    img = Image.alpha_composite(img, glow)
    img = Image.alpha_composite(img, bolt)
    ICON.parent.mkdir(parents=True, exist_ok=True)
    img.save(ICON, "PNG")
    (ROOT / "icons").mkdir(exist_ok=True)
    img.save(ROOT / "icons" / "er-power-saver.png", "PNG")


ROWS = [
    ("شغّل التعديل", False),
    ("طبّق بعد الحقن أو إعادة التشغيل", False),
    ("طوارئ — رجّع كل شي الحين", False),
    ("الإعداد المقترح", True),
    ("أوقف حركة الخلفية", False),
    ("أوقف ميل الأيقونات", False),
    ("أوقف توليد ضباب الخلفية", False),
    ("أوقف قراءة ألوان الخلفية", False),
    ("أزل زجاج الدوك", False),
    ("أخفِ ضباب المجلد", False),
    ("أخفِ ضباب خلفيات الأيقونات", False),
    ("جمّد حركة الخلفية الحية", False),
    ("أخفِ ظل الدوك", False),
    ("أخفِ ضباب تأثير الخلفية", False),
    ("أخفِ ضباب مبدل التطبيقات", False),
    ("أخفِ ضباب قائمة الإشعارات", False),
]


def toggle(draw: ImageDraw.ImageDraw, x: int, y: int, on: bool):
    w, h = 51 * SCALE, 31 * SCALE
    fill = (52, 199, 89) if on else (229, 229, 234)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=fill)
    knob = 27 * SCALE
    kx = x + w - knob - 2 * SCALE if on else x + 2 * SCALE
    ky = y + 2 * SCALE
    draw.ellipse((kx, ky, kx + knob, ky + knob), fill=(255, 255, 255))


def write_preview():
    row_h = 52 * SCALE
    top = 168 * SCALE
    h = top + 90 * SCALE + len(ROWS) * row_h + 72 * SCALE
    img = Image.new("RGB", (W, h), (242, 242, 247))
    d = ImageDraw.Draw(img)
    # شريط حالة و عنوان كبير مثل الإعدادات
    d.rectangle((0, 0, W, 54 * SCALE), fill=(242, 242, 247))
    d.text((W - 28 * SCALE, 18 * SCALE), "9:41", fill=(0, 0, 0), font=font(15 * SCALE, bold=True), anchor="ra")
    d.text((W - 20 * SCALE, 78 * SCALE), "موفر الطاقة", fill=(0, 0, 0), font=font(32 * SCALE, arabic=True, bold=True), anchor="ra")
    d.text((W - 20 * SCALE, 122 * SCALE), "رسم للإعدادات، مو لقطة من جوال", fill=(110, 110, 115), font=font(13 * SCALE, arabic=True), anchor="ra")

    y = top
    card_x0, card_x1 = 16 * SCALE, W - 16 * SCALE
    d.rounded_rectangle((card_x0, y, card_x1, y + 74 * SCALE), radius=12 * SCALE, fill=(255, 255, 255))
    d.text((card_x1 - 16 * SCALE, y + 16 * SCALE), "الإعداد المقترح يشغّل المجموعة الآمنة.", fill=(28, 28, 30), font=font(15 * SCALE, arabic=True), anchor="ra")
    d.text((card_x1 - 16 * SCALE, y + 42 * SCALE), "معدل التحديث يبقى كما ضبطه النظام.", fill=(110, 110, 115), font=font(13 * SCALE, arabic=True), anchor="ra")

    y = top + 90 * SCALE
    card_h = len(ROWS) * row_h
    d.rounded_rectangle((card_x0, y, card_x1, y + card_h), radius=12 * SCALE, fill=(255, 255, 255))
    label_font = font(16 * SCALE, arabic=True)
    for i, (label, on) in enumerate(ROWS):
        ry = y + i * row_h
        if i:
            d.line((card_x0 + 16 * SCALE, ry, card_x1, ry), fill=(229, 229, 234), width=SCALE)
        d.text((card_x1 - 16 * SCALE, ry + row_h / 2), label, fill=(28, 28, 30), font=label_font, anchor="rm")
        toggle(d, card_x0 + 16 * SCALE, int(ry + (row_h - 31 * SCALE) / 2), on)
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    img.save(PREVIEW, "PNG")
    print(f"wrote {ICON}")
    print(f"wrote {PREVIEW}")


if __name__ == "__main__":
    write_icon()
    write_preview()
