#!/usr/bin/env python3
"""Realistic 3x mockup of the Island ring. Drawing, not a phone capture."""
from __future__ import annotations

import math
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "previews"
SCALE = 3
PT_W, PT_H = 420, 168
W, H = PT_W * SCALE, PT_H * SCALE
ISLAND = (147.33, 20.0, 125.33, 36.67)


def font(size: int, bold: bool = False):
    path = (
        "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf"
        if bold
        else "/usr/share/fonts/truetype/macos/Inter-Medium.ttf"
    )
    if Path(path).is_file():
        return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def wallpaper() -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W]
    x = xx / (W - 1)
    y = yy / (H - 1)
    r = 18 + 42 * (1 - y) + 28 * np.sin(x * 3.1) * (1 - y)
    g = 22 + 18 * y + 36 * np.exp(-((x - 0.22) ** 2 + (y - 0.18) ** 2) / 0.08)
    b = 38 + 70 * (1 - y) + 40 * np.exp(-((x - 0.78) ** 2 + (y - 0.12) ** 2) / 0.07)
    blob = np.exp(-((x - 0.62) ** 2 * 4.2 + (y - 0.55) ** 2 * 9.0))
    r = r + 70 * blob
    g = g + 28 * blob
    b = b + 18 * blob
    dusk = np.exp(-((x - 0.18) ** 2 * 5.0 + (y - 0.72) ** 2 * 6.0))
    r = r + 36 * dusk
    g = g + 16 * dusk
    b = b + 48 * dusk
    img = np.stack([r, g, b], axis=-1)
    noise = np.random.default_rng(7).normal(0, 2.4, img.shape)
    img = np.clip(img + noise, 0, 255).astype(np.uint8)
    base = Image.fromarray(img, "RGB").filter(ImageFilter.GaussianBlur(radius=1.1))
    return base


def sdf_stadium(px, py, rect):
    x, y, w, h = rect
    cx, cy = x + w / 2, y + h / 2
    rad = h / 2
    dx = np.abs(px - cx) - (w / 2 - rad)
    dy = np.abs(py - cy)
    qx = np.maximum(dx, 0)
    qy = np.maximum(dy, 0)
    outside = np.sqrt(qx * qx + qy * qy)
    inside = np.minimum(np.maximum(dx, dy), 0)
    return outside + inside - rad


def ring_alpha(sdf, radius, width):
    dist = np.abs(sdf - radius)
    half = width / 2
    return np.clip(half + 0.65 - dist, 0, 1)


def angle_map(px, py, rect):
    x, y, w, h = rect
    cx, cy = x + w / 2, y + h / 2
    return (np.arctan2(py - cy, px - cx) + math.pi) / (2 * math.pi)


def mix(c0, c1, t):
    t = t[..., None]
    return c0 * (1 - t) + c1 * t


def gradient_color(t, stops):
    t = np.mod(t, 1.0)
    out = np.zeros(t.shape + (3,), dtype=np.float32)
    n = len(stops) - 1
    scaled = t * n
    idx = np.clip(scaled.astype(np.int32), 0, n - 1)
    local = scaled - idx
    for i in range(n):
        mask = idx == i
        if not np.any(mask):
            continue
        col = mix(np.array(stops[i], dtype=np.float32), np.array(stops[i + 1], dtype=np.float32), local)
        out[mask] = col[mask]
    return out


def composite(base, color, alpha):
    a = np.clip(alpha, 0, 1)[..., None]
    return base * (1 - a) + color * a


def draw_status(img: Image.Image):
    draw = ImageDraw.Draw(img)
    draw.text((28 * SCALE, 16 * SCALE), "9:41", fill=(255, 255, 255), font=font(15 * SCALE, bold=True))
    # بطارية واقعية في الزاوية
    x, y, w, h = 368 * SCALE, 18 * SCALE, 25 * SCALE, 12 * SCALE
    draw.rounded_rectangle((x, y, x + w, y + h), radius=3 * SCALE, outline=(255, 255, 255, 220), width=max(2, SCALE // 2))
    draw.rounded_rectangle((x + 2 * SCALE, y + 2 * SCALE, x + w - 5 * SCALE, y + h - 2 * SCALE), radius=2 * SCALE, fill=(255, 255, 255))
    draw.rounded_rectangle((x + w + SCALE, y + 3.5 * SCALE, x + w + 2.4 * SCALE, y + h - 3.5 * SCALE), radius=SCALE, fill=(255, 255, 255, 180))
    # إشارة وواي فاي مبسطة وناعمة
    for i, ht in enumerate((4, 6, 8, 10)):
        bx = 338 * SCALE + i * 3.2 * SCALE
        by = 28 * SCALE - ht * SCALE
        draw.rounded_rectangle((bx, by, bx + 2.2 * SCALE, 28 * SCALE), radius=SCALE, fill=(255, 255, 255))


def island_layer(base: np.ndarray) -> np.ndarray:
    yy, xx = np.mgrid[0:H, 0:W]
    px = xx / SCALE
    py = yy / SCALE
    sdf = sdf_stadium(px, py, ISLAND)
    body = np.clip(0.7 - sdf, 0, 1)
    shade = np.clip((-sdf) / 8.0, 0, 1)
    color = np.zeros((H, W, 3), dtype=np.float32)
    color[..., 0] = 6 + 8 * shade
    color[..., 1] = 6 + 8 * shade
    color[..., 2] = 8 + 10 * shade
    out = composite(base, color, body)
    # عدسة الكاميرا
    cam_x, cam_y, cam_r = 247.2, 38.3, 5.15
    cam = np.sqrt((px - cam_x) ** 2 + (py - cam_y) ** 2)
    lens = np.clip(cam_r + 0.55 - cam, 0, 1)
    glass = np.clip((cam_r - 1.7) + 0.5 - cam, 0, 1)
    pupil = np.clip(1.55 + 0.4 - cam, 0, 1)
    out = composite(out, np.array([18, 20, 26], dtype=np.float32), lens)
    out = composite(out, np.array([28, 46, 72], dtype=np.float32), glass * 0.95)
    out = composite(out, np.array([8, 10, 14], dtype=np.float32), pupil)
    highlight = np.clip(1.1 - np.sqrt((px - (cam_x - 1.3)) ** 2 + (py - (cam_y - 1.4)) ** 2), 0, 1)
    out = composite(out, np.array([190, 210, 230], dtype=np.float32), highlight * 0.55)
    return out


def snake_mask(ang, head, length):
    # ang و head بين 0 و 1 حول المحيط التقريبي
    delta = np.mod(head - ang, 1.0)
    body = np.clip((length - delta) / 0.018, 0, 1)
    taper = np.clip(1.0 - (delta / max(length, 1e-4)) ** 1.35, 0, 1)
    return body * taper


STOPS = [
    (255, 255, 255),
    (186, 226, 255),
    (120, 176, 255),
    (232, 244, 255),
    (255, 255, 255),
]
GLOW = np.array([150, 206, 255], dtype=np.float32)
CHARGE = [
    (168, 245, 176),
    (52, 214, 102),
    (28, 168, 78),
    (120, 232, 140),
    (168, 245, 176),
]


def render_frame(wall: Image.Image, t: float, charging: bool) -> Image.Image:
    canvas = wall.copy()
    draw_status(canvas)
    base = np.asarray(canvas).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    px = xx / SCALE
    py = yy / SCALE
    pad = 3.2
    ring = (ISLAND[0] - pad, ISLAND[1] - pad, ISLAND[2] + pad * 2, ISLAND[3] + pad * 2)
    sdf = sdf_stadium(px, py, ring)
    ang = angle_map(px, py, ring)
    thick = 2.6 * SCALE
    core = ring_alpha(sdf * SCALE, 0, thick)
    glow_band = ring_alpha(sdf * SCALE, 0, thick + 7.5 * SCALE)

    if charging:
        level = 0.18 + 0.74 * (0.5 - 0.5 * math.cos(t * math.pi * 2))
        # تعبئة من أعلى الجزيرة مع عقارب الساعة
        filled = np.clip((level - np.mod(ang + 0.25, 1.0)) / 0.012, 0, 1)
        track = core * 0.22
        fill = core * filled
        cols = gradient_color(ang + t * 0.15, CHARGE)
        glow_col = np.array([48, 210, 96], dtype=np.float32)
        base = composite(base, np.array([255, 255, 255], dtype=np.float32), track)
        glow = Image.fromarray(np.clip(glow_band * filled * 255, 0, 255).astype(np.uint8), "L")
        glow = glow.filter(ImageFilter.GaussianBlur(radius=7))
        glow_a = np.asarray(glow).astype(np.float32) / 255.0
        base = composite(base, glow_col, glow_a * 0.85)
        base = composite(base, cols, fill)
        hi = ring_alpha(sdf * SCALE, -0.35 * SCALE, thick * 0.38)
        base = composite(base, np.array([230, 255, 236], dtype=np.float32), hi * filled * 0.55)
        img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
        img_np = island_layer(np.asarray(img).astype(np.float32))
        img = Image.fromarray(np.clip(img_np, 0, 255).astype(np.uint8), "RGB")
        draw = ImageDraw.Draw(img)
        pct = f"{int(round(level * 100))}%"
        tw = draw.textlength(pct, font=font(11 * SCALE, bold=True))
        draw.text(((PT_W * SCALE - tw) / 2, (ISLAND[1] + ISLAND[3] + 9) * SCALE), pct, fill=(245, 255, 248), font=font(11 * SCALE, bold=True))
        return img

    head = t % 1.0
    length = 0.22
    snake = snake_mask(ang, head, length)
    glow = Image.fromarray(np.clip(glow_band * snake * 255, 0, 255).astype(np.uint8), "L")
    glow = glow.filter(ImageFilter.GaussianBlur(radius=8))
    glow_a = np.asarray(glow).astype(np.float32) / 255.0
    base = composite(base, GLOW, glow_a * 0.9)
    cols = gradient_color(ang * 1.0 + t * 0.35, STOPS)
    base = composite(base, cols, core * snake)
    hi = ring_alpha(sdf * SCALE, -0.4 * SCALE, thick * 0.36)
    base = composite(base, np.array([255, 255, 255], dtype=np.float32), hi * snake * 0.55)
    img_np = island_layer(base)
    return Image.fromarray(np.clip(img_np, 0, 255).astype(np.uint8), "RGB")


def write_gif(movie: Path, dest: Path):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("ffmpeg is required for the GIF preview")
    palette = dest.with_suffix(".palette.png")
    subprocess.run(
        [ffmpeg, "-y", "-i", str(movie), "-vf", "fps=16,scale=1260:-1:flags=lanczos,palettegen=stats_mode=diff", str(palette)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [ffmpeg, "-y", "-i", str(movie), "-i", str(palette), "-lavfi", "fps=16,scale=1260:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=sierra2_4a", str(dest)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    palette.unlink(missing_ok=True)


def write_mp4(frames: list[Image.Image], dest: Path):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("ffmpeg is required for the MP4 preview")
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        for i, frame in enumerate(frames):
            frame.save(folder / f"f{i:03d}.png")
        cmd = [
            ffmpeg, "-y", "-framerate", "24",
            "-i", str(folder / "f%03d.png"),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
            "-movflags", "+faststart",
            str(dest),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    OUT.mkdir(exist_ok=True)
    wall = wallpaper()
    frames = []
    snake_n = 36
    charge_n = 18
    for i in range(snake_n):
        frames.append(render_frame(wall, i / snake_n, False))
    for i in range(charge_n):
        frames.append(render_frame(wall, i / charge_n, True))
    movie = OUT / "er-island-ring.mp4"
    write_mp4(frames, movie)
    gif = OUT / "er-island-ring.gif"
    write_gif(movie, gif)
    print(gif)
    print(movie)


if __name__ == "__main__":
    main()
