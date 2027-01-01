#!/usr/bin/env python3
"""Draw the Power Saver icon and a settings preview. Not a phone screenshot."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

try:
    import arabic_reshaper
    from bidi.algorithm import get_display
except ImportError:  # Preview still draws English if the shapers are missing.
    arabic_reshaper = None
    get_display = None

ROOT = Path(__file__).resolve().parents[1]
ICON = ROOT / "assets" / "icons" / "er-power-saver.png"
PREVIEW = ROOT / "previews" / "er-power-saver-settings.png"


def font(size: int, arabic: bool = False):
    paths = (
        "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
        "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf",
    ) if arabic else (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    )
    for path in paths:
        if Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def shape(text: str) -> str:
    # Pillow + Noto Sans Arabic already draws logical Arabic in the right order.
    # Reshaping first made the preview letters disconnect.
    return text


def write_icon():
    img = Image.new("RGBA", (180, 180), (18, 42, 36, 255))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((18, 18, 162, 162), radius=36, fill=(28, 92, 64, 255))
    d.polygon([(96, 36), (62, 96), (88, 96), (78, 144), (122, 78), (94, 78)], fill=(255, 214, 64, 255))
    ICON.parent.mkdir(parents=True, exist_ok=True)
    img.save(ICON, "PNG")
    (ROOT / "icons").mkdir(exist_ok=True)
    img.save(ROOT / "icons" / "er-power-saver.png", "PNG")


ROWS = [
    ("Enable this tweak", "شغّل التعديل", False),
    ("Apply again after Inject / respring", "طبّق بعد الحقن أو إعادة التشغيل", False),
    ("Panic — restore every effect now", "طوارئ — رجّع كل شي الحين", False),
    ("Recommended preset", "الإعداد المقترح", True),
    ("Stop wallpaper parallax", "أوقف حركة الخلفية", False),
    ("Stop icon tilt motion", "أوقف ميل الأيقونات", False),
    ("Stop wallpaper blur generation", "أوقف توليد ضباب الخلفية", False),
    ("Stop continuous colour sampling", "أوقف قراءة ألوان الخلفية", False),
    ("Remove Dock glass / blur", "أزل زجاج الدوك", False),
    ("Hide folder blur", "أخفِ ضباب المجلد", False),
    ("Hide icon blurry backgrounds", "أخفِ ضباب خلفيات الأيقونات", False),
    ("Freeze live wallpaper animation", "جمّد حركة الخلفية الحية", False),
    ("Hide Dock shadow", "أخفِ ظل الدوك", False),
    ("Hide wallpaper effect blur views", "أخفِ ضباب تأثير الخلفية", False),
    ("Hide app switcher blur", "أخفِ ضباب مبدل التطبيقات", False),
    ("Hide notification list blur", "أخفِ ضباب قائمة الإشعارات", False),
]


def write_preview():
    w, h = 780, 1780
    img = Image.new("RGB", (w, h), (242, 242, 247))
    d = ImageDraw.Draw(img)
    title = font(32)
    body = font(22)
    small = font(18)
    arabic = font(22, arabic=True)
    arabic_title = font(28, arabic=True)
    d.rectangle((0, 0, w, 148), fill=(18, 42, 36))
    d.text((36, 20), "ER Power Saver", fill=(255, 255, 255), font=title)
    d.text((36, 64), shape("موفر الطاقة"), fill=(255, 214, 64), font=arabic_title)
    d.text((36, 112), "Settings drawing, not a phone screenshot", fill=(210, 230, 214), font=small)
    y = 172
    d.rounded_rectangle((28, y, w - 28, y + 88), radius=18, fill=(255, 255, 255))
    d.text((48, y + 16), "Recommended is on. Extra effect switches stay off.", fill=(40, 40, 40), font=body)
    d.text((48, y + 50), "Refresh rate is never changed.", fill=(90, 90, 90), font=small)
    y = 264
    for english, arabic_label, on in ROWS:
        d.rounded_rectangle((28, y, w - 28, y + 80), radius=16, fill=(255, 255, 255))
        d.text((48, y + 12), english, fill=(20, 20, 20), font=body)
        d.text((48, y + 44), shape(arabic_label), fill=(70, 70, 70), font=arabic)
        track = (52, 199, 89) if on else (199, 199, 204)
        d.rounded_rectangle((w - 132, y + 22, w - 52, y + 58), radius=18, fill=track)
        knob_x = w - 86 if on else w - 126
        d.ellipse((knob_x, y + 24, knob_x + 32, y + 56), fill=(255, 255, 255))
        y += 90
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    img.save(PREVIEW, "PNG")
    print(f"wrote {ICON}")
    print(f"wrote {PREVIEW}")


if __name__ == "__main__":
    write_icon()
    write_preview()
