#!/usr/bin/env python3
"""Render realistic tweak previews and icons with headless Chrome. Not pixel art."""
from __future__ import annotations

import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "previews"
ICONS = ROOT / "assets" / "icons"
CHROME = "google-chrome"

CARDS = [
    ("er-power-saver", "موفر الطاقة", "الخلفية ثابتة والدوك بلا زجاج", "#1c2430", "#7dcea0"),
    ("er-island-ring", "حلقة الجزيرة", "السماكة تكبر للخارج وقوة النور تنضبط", "#141820", "#7ec8ff"),
    ("er-net-speed", "سرعة الشبكة", "تنزيل 1.2 م.ب/ث    رفع 84 ك.ب/ث", "#1a2030", "#d6e4ff"),
    ("er-status-date", "تاريخ الساعة", "9:41\n2027-01-01", "#1a2030", "#ffffff"),
    ("er-battery-hint", "نسبة البطارية", "82% +", "#1a2030", "#ffffff"),
    ("er-icon-clean", "تنظيف الأيقونات", "أسماء باهتة وشارات مخفية", "#243044", "#f2f5fb"),
    ("er-no-home-bar", "إخفاء شريط الهوم", "الشريط الأبيض مخفي", "#1a2030", "#d0d6e2"),
    ("er-no-page-dots", "إخفاء نقاط الصفحات", "النقاط مخفية", "#1a2030", "#d0d6e2"),
    ("er-no-camera-swipe", "منع سحب الكاميرا", "السحب ما يفتح الكاميرا", "#10141c", "#f2f5fb"),
    ("er-hide-lock-buttons", "إخفاء أزرار القفل", "الكشاف والكاميرا مخفيان", "#10141c", "#f2f5fb"),
    ("er-no-app-library", "إخفاء مكتبة التطبيقات", "آخر صفحة بلا مكتبة", "#243044", "#f2f5fb"),
    ("er-face-skip", "فتح الوجه بدون سحب", "Face ID يفتح مباشرة", "#10141c", "#f2f5fb"),
    ("er-tap-to-lock", "قفل بنقرتين", "نقرتان على مكان فاضي", "#243044", "#f2f5fb"),
    ("er-hide-lock-clock", "إخفاء ساعة القفل", "الوقت والتاريخ مخفيان", "#10141c", "#f2f5fb"),
    ("er-hide-lock-status", "إخفاء شريط حالة القفل", "الشريط مخفي على القفل", "#10141c", "#f2f5fb"),
]


def html(title, line, bg, fg, ring):
    island = ""
    if ring:
        island = """
        <div class="island"></div>
        <div class="ring"></div>
        """
    else:
        island = '<div class="island"></div>'
    body = line.replace("\n", "<br>")
    return f"""<!doctype html>
<html lang="ar"><head><meta charset="utf-8">
<style>
html,body{{margin:0;background:{bg};font-family:"Noto Naskh Arabic","Noto Sans Arabic",sans-serif;}}
.phone{{width:1260px;height:420px;position:relative;overflow:hidden;
background:radial-gradient(1200px 400px at 50% -40px,#3a4660, {bg});}}
.island{{position:absolute;left:50%;top:54px;width:376px;height:110px;margin-left:-188px;
background:#050608;border-radius:55px;}}
.ring{{position:absolute;left:50%;top:48px;width:388px;height:122px;margin-left:-194px;
border-radius:61px;border:8px solid transparent;
background:linear-gradient({bg},{bg}) padding-box,
conic-gradient(from 200deg,#7ec8ff,#b48cff,#ff7ab8,#ffd27a,#7dffc3,#7ec8ff) border-box;
box-shadow:0 0 10px rgba(126,200,255,.7), 0 0 28px rgba(180,140,255,.35);}}
.caption{{position:absolute;left:48px;right:48px;bottom:42px;color:{fg};}}
h1{{margin:0 0 8px;font-size:42px;font-weight:600;}}
p{{margin:0;font-size:28px;opacity:.9;line-height:1.35;}}
</style></head>
<body><div class="phone">{island}<div class="caption"><h1>{title}</h1><p>{body}</p></div></div></body></html>
"""


def shoot(src: Path, dest: Path, w: int, h: int):
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        dest.unlink()
    try:
        subprocess.run([
            "timeout", "20",
            CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
            "--user-data-dir=/tmp/er-chrome-preview",
            f"--window-size={w},{h}", f"--screenshot={dest}", src.as_uri(),
        ], check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception:
        pass
    if not dest.is_file() or dest.stat().st_size < 1000:
        raise SystemExit(f"preview render failed: {dest}")


def main():
    OUT.mkdir(exist_ok=True)
    ICONS.mkdir(parents=True, exist_ok=True)
    tmp = Path("/tmp/er-previews")
    tmp.mkdir(exist_ok=True)
    for pkg, title, line, bg, fg in CARDS:
        page = tmp / f"{pkg}.html"
        page.write_text(html(title, line, bg, fg, pkg == "er-island-ring"), encoding="utf-8")
        preview = OUT / f"{pkg}.png"
        shoot(page, preview, 1260, 420)
        img = Image.open(preview).convert("RGB")
        side = min(img.size[0], img.size[1])
        left = (img.size[0] - side) // 2
        icon = img.crop((left, 0, left + side, side)).resize((180, 180), Image.Resampling.LANCZOS)
        icon.save(ICONS / f"{pkg}.png", "PNG")
        print(preview)


if __name__ == "__main__":
    main()
