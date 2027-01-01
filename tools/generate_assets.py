#!/usr/bin/env python3
"""Write original pixel-art PNG frames for every ER package.

Each frame is its own file under assets/sprites/<package-id>/.
The drawings are generated here; they are not copied from other tweaks.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "sprites"
ICON_DIR = ROOT / "assets" / "icons"
SCALE = 4

# Shared palette letters. Packages pick colours; transparent is ".".
PAL = {
    ".": (0, 0, 0, 0),
    "k": (28, 22, 18, 255),
    "w": (255, 248, 236, 255),
    "g": (232, 196, 92, 255),
    "y": (255, 214, 64, 255),
    "o": (214, 122, 42, 255),
    "b": (92, 58, 32, 255),
    "c": (196, 92, 48, 255),
    "r": (196, 48, 48, 255),
    "p": (232, 120, 150, 255),
    "n": (48, 120, 72, 255),
    "l": (120, 196, 110, 255),
    "s": (70, 150, 210, 255),
    "d": (36, 64, 110, 255),
    "u": (180, 210, 230, 255),
    "m": (120, 78, 48, 255),
    "t": (240, 220, 180, 255),
    "e": (255, 255, 255, 255),
    "a": (40, 40, 48, 255),
    "f": (90, 90, 100, 255),
    "h": (255, 170, 70, 255),
    "v": (150, 70, 180, 255),
    "q": (60, 40, 28, 255),
    "i": (255, 236, 200, 255),
    "z": (20, 16, 14, 255),
}


def blank(w: int, h: int) -> list[list[str]]:
    return [["." for _ in range(w)] for _ in range(h)]


def put(grid, x, y, ch):
    if 0 <= y < len(grid) and 0 <= x < len(grid[0]):
        grid[y][x] = ch


def rect(grid, x, y, w, h, ch):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            put(grid, xx, yy, ch)


def oval(grid, cx, cy, rx, ry, ch):
    for yy in range(cy - ry, cy + ry + 1):
        for xx in range(cx - rx, cx + rx + 1):
            if rx and ry and ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.05:
                put(grid, xx, yy, ch)


def save(grid, path: Path, scale: int = SCALE):
    h, w = len(grid), len(grid[0])
    img = Image.new("RGBA", (w, h))
    pix = img.load()
    for y in range(h):
        for x in range(w):
            pix[x, y] = PAL.get(grid[y][x], (255, 0, 255, 255))
    if scale != 1:
        img = img.resize((w * scale, h * scale), Image.NEAREST)
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG")


def write_frames(pkg: str, name: str, frames: list):
    folder = OUT / pkg
    for i, grid in enumerate(frames):
        save(grid, folder / f"{name}_{i:02d}.png")


def icon_from(grid, path: Path):
    save(grid, path, scale=4)


# ---------- drawings ----------

def dallah(frame: int, theme: str = "dallah"):
    g = blank(24, 24)
    bob = (0, 1, 0, -1, 0, 1, 0, -1)[frame % 8]
    pour = frame % 8
    if theme == "rocket":
        rect(g, 9, 4 + bob, 6, 14, "w")
        rect(g, 10, 2 + bob, 4, 3, "r")
        put(g, 8, 16 + bob, "o")
        put(g, 15, 16 + bob, "o")
        rect(g, 10, 18, 4, 2, "y")
        put(g, 11, 21, "h")
        put(g, 12, 22, "o")
        return g
    if theme == "rose":
        oval(g, 12, 8 + bob, 6, 5, "p")
        oval(g, 12, 8 + bob, 3, 3, "r")
        put(g, 12, 8 + bob, "y")
        rect(g, 11, 13, 2, 8, "n")
        oval(g, 8, 16, 3, 2, "l")
        oval(g, 16, 18, 3, 2, "l")
        return g
    # dallah: belly, neck, lid, spout, handle, base
    oval(g, 11, 13 + bob, 7, 6, "g")
    oval(g, 11, 13 + bob, 5, 4, "y")
    rect(g, 9, 5 + bob, 4, 5, "g")
    rect(g, 8, 3 + bob, 6, 2, "y")
    put(g, 11, 2 + bob, "g")
    rect(g, 16, 9 + bob, 5, 2, "g")
    put(g, 21, 8 + bob, "y")
    put(g, 22, 9 + bob + (1 if pour > 4 else 0), "c")
    rect(g, 4, 10 + bob, 2, 6, "b")
    put(g, 5, 9 + bob, "b")
    rect(g, 7, 19, 9, 2, "b")
    rect(g, 8, 21, 7, 1, "q")
    if pour in (3, 4, 5):
        put(g, 22, 12 + bob, "c")
        put(g, 22, 14 + bob, "c")
    return g


def cup(fill: int):
    g = blank(20, 20)
    rect(g, 4, 6, 11, 11, "w")
    rect(g, 5, 7, 9, 9, "i")
    rect(g, 15, 9, 3, 5, "w")
    put(g, 17, 10, "t")
    rect(g, 5, 16, 9, 1, "t")
    level = max(0, min(5, fill))
    if level:
        rect(g, 6, 16 - level, 7, level, "c")
        put(g, 7, 16 - level, "o")
    return g


def steam(frame: int):
    g = blank(12, 16)
    phase = frame % 8
    y = 12 - phase
    put(g, 5, y, "u")
    put(g, 6, y - 1, "e")
    put(g, 4, y - 2, "u")
    put(g, 7, y - 3, "e")
    put(g, 5, y - 4, "u")
    put(g, 3, y - 5, "e")
    return g


def date_fruit():
    g = blank(12, 12)
    oval(g, 6, 7, 4, 5, "b")
    oval(g, 6, 7, 2, 3, "m")
    put(g, 6, 2, "n")
    put(g, 7, 3, "l")
    return g


def eye(look: int, blink: int, sleepy: bool):
    g = blank(20, 16)
    if sleepy:
        rect(g, 3, 8, 14, 2, "k")
        put(g, 4, 7, "k")
        put(g, 16, 7, "k")
        return g
    if blink:
        lid = 6 + min(2, blink)
        oval(g, 10, 8, 8, 6, "e")
        rect(g, 2, lid, 16, 3, "w")
        rect(g, 3, 8, 14, 1, "k")
        return g
    oval(g, 10, 8, 8, 6, "e")
    oval(g, 10, 8, 8, 6, "w")
    px = 10 + look
    oval(g, px, 8, 3, 3, "d")
    oval(g, px, 8, 2, 2, "s")
    put(g, px, 8, "z")
    put(g, px - 1, 7, "e")
    rect(g, 3, 3, 14, 1, "k")
    return g


def tear():
    g = blank(8, 12)
    oval(g, 4, 7, 3, 4, "s")
    put(g, 4, 2, "u")
    put(g, 3, 6, "e")
    return g


def falcon(frame: int, coat: str, flying: bool):
    g = blank(24, 24)
    body = "w" if coat == "shaheen" else "m"
    wing = "u" if coat == "shaheen" else "b"
    shade = "t" if coat == "shaheen" else "q"
    flap = (0, 1, 2, 1, 0, -1, -2, -1)[frame % 8] if flying else 0
    oval(g, 11, 13, 6, 4, body)
    oval(g, 11, 14, 4, 2, shade)
    oval(g, 17, 10, 3, 3, body)
    put(g, 20, 10, "y")
    put(g, 21, 10, "o")
    put(g, 18, 9, "k")
    put(g, 16, 8, "k")
    if flying:
        rect(g, 2, 9 - flap, 8, 3, wing)
        rect(g, 3, 11 - flap, 6, 1, shade)
        rect(g, 13, 9 + flap, 8, 3, wing)
        put(g, 4, 8 - flap, "e")
    else:
        rect(g, 6, 15, 4, 3, wing)
        rect(g, 13, 18, 2, 3, "y")
        rect(g, 9, 18, 2, 3, "y")
        put(g, 8, 21, "o")
        put(g, 14, 21, "o")
    return g


def burqa():
    g = blank(14, 10)
    rect(g, 2, 2, 10, 6, "f")
    rect(g, 3, 3, 8, 4, "a")
    put(g, 5, 4, "e")
    put(g, 9, 4, "e")
    put(g, 5, 5, "k")
    put(g, 9, 5, "k")
    return g


def bell():
    g = blank(10, 10)
    oval(g, 5, 5, 3, 3, "y")
    rect(g, 4, 2, 2, 2, "g")
    put(g, 5, 8, "g")
    put(g, 4, 4, "e")
    return g


def goose(frame: int, flee: bool):
    g = blank(24, 24)
    step = (0, 1, 2, 1, 0, -1, -2, -1)[frame % 8]
    lean = 2 if flee else 0
    oval(g, 11 + lean, 13, 7, 4, "w")
    oval(g, 12 + lean, 14, 5, 2, "t")
    oval(g, 18 + lean, 8, 3, 3, "w")
    rect(g, 17 + lean, 10, 2, 4, "w")
    put(g, 21 + lean, 8, "o")
    put(g, 22 + lean, 8, "h")
    put(g, 19 + lean, 7, "k")
    rect(g, 8, 17, 2, 3 + max(0, step), "o")
    rect(g, 13, 17, 2, 3 + max(0, -step), "o")
    put(g, 7, 20 + max(0, step), "h")
    put(g, 14, 20 + max(0, -step), "h")
    if flee:
        put(g, 4, 11, "u")
        put(g, 2, 10, "u")
        put(g, 3, 13, "e")
        put(g, 6, 9, "u")
    return g


def footprint():
    g = blank(8, 8)
    oval(g, 4, 4, 2, 2, "m")
    put(g, 2, 2, "b")
    put(g, 4, 1, "b")
    put(g, 6, 2, "b")
    return g


def broom(frame: int):
    g = blank(16, 12)
    rect(g, 2, 2, 10, 2, "b")
    sway = frame % 2
    rect(g, 10, 4, 4, 6, "y")
    put(g, 11 + sway, 10, "g")
    return g


def sign():
    g = blank(16, 10)
    rect(g, 1, 1, 14, 7, "t")
    rect(g, 2, 2, 12, 5, "i")
    return g


def ball(frame: int = 0):
    g = blank(16, 16)
    oval(g, 8, 8, 6, 6, "s")
    oval(g, 8, 8, 4, 4, "d")
    shine = frame % 4
    put(g, 5 + shine, 5, "e")
    put(g, 6 + shine, 6, "u")
    rect(g, 3, 8, 10, 1, "w")
    return g


def basket(frame: int = 0):
    g = blank(20, 12)
    sway = frame % 2
    rect(g, 2, 3 + sway, 16, 7, "o")
    rect(g, 3, 4 + sway, 14, 5, "b")
    rect(g, 4, 5 + sway, 12, 1, "y")
    put(g, 2, 2 + sway, "h")
    put(g, 17, 2 + sway, "h")
    return g


def egg(cracks: int):
    g = blank(14, 16)
    oval(g, 7, 9, 5, 6, "i")
    if cracks >= 1:
        put(g, 6, 7, "k")
        put(g, 7, 8, "k")
    if cracks >= 2:
        put(g, 8, 9, "k")
        put(g, 5, 10, "k")
        put(g, 9, 11, "k")
    return g


def dragon(frame: int, stage: int):
    g = blank(16, 16)
    body = "n" if stage < 2 else "l"
    oval(g, 8, 10, 4 + min(stage, 2), 3, body)
    oval(g, 12, 7, 2, 2, body)
    put(g, 13, 6, "k")
    put(g, 14, 8, "y")
    if stage >= 1:
        rect(g, 3, 8, 3, 2, body)
    if stage >= 2:
        put(g, 6, 5, "r")
        put(g, 9, 4, "r")
    if frame % 2:
        put(g, 4, 12, "n")
    return g


def heart():
    g = blank(8, 8)
    put(g, 2, 2, "r")
    put(g, 5, 2, "r")
    rect(g, 1, 3, 6, 2, "r")
    rect(g, 2, 5, 4, 1, "r")
    put(g, 3, 6, "r")
    return g


def spark():
    g = blank(8, 8)
    put(g, 4, 1, "y")
    put(g, 4, 6, "y")
    put(g, 1, 4, "y")
    put(g, 6, 4, "y")
    put(g, 4, 4, "h")
    return g


def fish(frame: int, gold: bool):
    g = blank(14, 8)
    col = "y" if gold else "s"
    oval(g, 7, 4, 5, 2, col)
    put(g, 2, 3 + (frame % 2), col)
    put(g, 2, 5 - (frame % 2), col)
    put(g, 10, 3, "k")
    return g


def bubble():
    g = blank(8, 8)
    oval(g, 4, 4, 3, 3, "u")
    put(g, 3, 3, "e")
    return g


def camel(frame: int):
    g = blank(16, 14)
    oval(g, 8, 8, 5, 3, "t")
    oval(g, 12, 5, 2, 2, "t")
    rect(g, 5, 10, 2, 3, "m")
    rect(g, 10, 10, 2, 3 - (frame % 2), "m")
    put(g, 13, 4, "k")
    return g


def drum():
    g = blank(14, 10)
    oval(g, 7, 5, 6, 3, "c")
    rect(g, 2, 5, 10, 3, "b")
    return g


def note():
    g = blank(8, 10)
    oval(g, 3, 7, 2, 2, "v")
    rect(g, 4, 2, 1, 6, "v")
    put(g, 5, 2, "v")
    return g


def hat(kind: int):
    g = blank(12, 8)
    if kind == 0:
        rect(g, 2, 4, 8, 2, "r")
        rect(g, 4, 2, 4, 3, "r")
    elif kind == 1:
        rect(g, 1, 5, 10, 2, "k")
        rect(g, 3, 2, 6, 3, "a")
    else:
        oval(g, 6, 4, 4, 2, "g")
        put(g, 6, 2, "y")
    return g


def ant(frame: int):
    g = blank(10, 8)
    oval(g, 4, 4, 2, 2, "k")
    oval(g, 7, 4, 2, 2, "a")
    put(g, 2, 3 + (frame % 2), "k")
    put(g, 2, 5 - (frame % 2), "k")
    return g


def brick():
    g = blank(8, 6)
    rect(g, 0, 1, 8, 4, "c")
    rect(g, 1, 2, 6, 2, "o")
    return g


def house(glow: bool):
    g = blank(16, 14)
    rect(g, 3, 6, 10, 7, "t")
    rect(g, 2, 4, 12, 3, "c")
    rect(g, 7, 9, 2, 4, "b")
    put(g, 5, 8, "y" if glow else "d")
    put(g, 10, 8, "y" if glow else "d")
    return g


def tent():
    g = blank(16, 12)
    for i in range(6):
        rect(g, 8 - i, 3 + i, 1 + i * 2, 1, "o")
    rect(g, 7, 8, 2, 3, "b")
    return g


def headphones():
    g = blank(16, 12)
    rect(g, 3, 3, 10, 2, "a")
    rect(g, 2, 5, 3, 5, "v")
    rect(g, 11, 5, 3, 5, "v")
    return g


def dancer(frame: int):
    g = blank(12, 16)
    oval(g, 6, 3, 2, 2, "t")
    rect(g, 5, 6, 3, 5, "s")
    arm = frame % 2
    put(g, 3, 7 + arm, "t")
    put(g, 9, 8 - arm, "t")
    rect(g, 4, 11, 2, 4, "d")
    rect(g, 7, 11, 2, 4, "d")
    return g


def planet(kind: int):
    g = blank(12, 12)
    cols = ["s", "o", "l", "v"]
    oval(g, 6, 6, 4, 4, cols[kind % 4])
    if kind % 2 == 0:
        rect(g, 1, 6, 10, 1, "u")
    return g


def portal(frame: int):
    g = blank(16, 16)
    oval(g, 8, 8, 6, 6, "v")
    oval(g, 8, 8, 4, 4, "d")
    put(g, 8, 8, "e" if frame % 2 == 0 else "y")
    return g


def dune():
    g = blank(32, 12)
    for x in range(32):
        h = 4 + int(3 * ((x % 16) / 16))
        rect(g, x, 12 - h, 1, h, "o")
    return g


def sun():
    g = blank(12, 12)
    oval(g, 6, 6, 4, 4, "y")
    return g


def star():
    g = blank(8, 8)
    put(g, 4, 1, "e")
    put(g, 4, 6, "e")
    put(g, 1, 4, "e")
    put(g, 6, 4, "e")
    put(g, 4, 4, "y")
    return g


def fire(frame: int):
    g = blank(10, 12)
    oval(g, 5, 8, 3, 3, "r")
    put(g, 5, 4 + (frame % 2), "h")
    put(g, 4, 6, "y")
    return g


def meteor():
    g = blank(12, 6)
    put(g, 9, 2, "e")
    rect(g, 2, 2, 6, 1, "u")
    return g


def plant(stage: int, theme: str):
    g = blank(12, 16)
    rect(g, 5, 12, 2, 3, "n")
    h = 3 + stage * 2
    rect(g, 5, 12 - h, 2, h, "l")
    if theme == "ramadan":
        oval(g, 6, 12 - h, 2, 2, "y")
    elif theme == "national":
        put(g, 4, 12 - h, "n")
        put(g, 8, 12 - h, "w")
    elif theme == "spring":
        oval(g, 6, 12 - h, 3, 2, "p")
    else:
        put(g, 3, 12 - h + 1, "l")
        put(g, 8, 12 - h + 2, "l")
    return g


def butterfly(frame: int):
    g = blank(10, 8)
    wing = 2 if frame % 2 == 0 else 1
    oval(g, 3, 4, wing, 2, "v")
    oval(g, 7, 4, wing, 2, "p")
    rect(g, 4, 3, 2, 3, "k")
    return g


def lantern(frame: int):
    g = blank(10, 14)
    sway = frame % 2
    rect(g, 4, 1, 2, 2, "g")
    rect(g, 2 + sway, 3, 6, 7, "y")
    rect(g, 3 + sway, 4, 4, 5, "h")
    rect(g, 4 + sway, 10, 2, 2, "g")
    return g


def crescent():
    g = blank(12, 12)
    oval(g, 6, 6, 4, 4, "y")
    oval(g, 8, 5, 3, 3, ".")
    return g


def ripple():
    g = blank(12, 12)
    oval(g, 6, 6, 5, 5, "u")
    oval(g, 6, 6, 3, 3, ".")
    return g


def flake():
    g = blank(8, 8)
    put(g, 4, 1, "e")
    put(g, 4, 6, "e")
    put(g, 1, 4, "e")
    put(g, 6, 4, "e")
    put(g, 4, 4, "u")
    return g


def petal():
    g = blank(8, 8)
    oval(g, 4, 4, 2, 3, "p")
    return g


def leaf():
    g = blank(8, 8)
    oval(g, 4, 4, 3, 2, "o")
    put(g, 4, 6, "b")
    return g


def drop_face(happy: bool):
    g = blank(12, 14)
    oval(g, 6, 8, 4, 5, "s")
    put(g, 6, 2, "u")
    put(g, 4, 7, "k")
    put(g, 8, 7, "k")
    if happy:
        put(g, 5, 10, "k")
        put(g, 7, 10, "k")
    else:
        rect(g, 5, 10, 3, 1, "k")
    return g


def face(mood: str, coat: str):
    g = blank(14, 14)
    base = "l" if coat == "cactus" else "t"
    oval(g, 7, 7, 6, 6, base)
    if mood == "happy":
        put(g, 5, 6, "k")
        put(g, 9, 6, "k")
        put(g, 6, 9, "k")
        put(g, 8, 9, "k")
    elif mood == "tired":
        rect(g, 4, 6, 2, 1, "k")
        rect(g, 8, 6, 2, 1, "k")
        rect(g, 5, 10, 4, 1, "k")
    else:
        put(g, 5, 6, "k")
        put(g, 9, 6, "k")
        rect(g, 5, 9, 4, 1, "k")
    if mood == "charge":
        rect(g, 3, 5, 3, 2, "a")
        rect(g, 8, 5, 3, 2, "a")
    return g


def wheel_slice():
    g = blank(16, 16)
    oval(g, 8, 8, 7, 7, "g")
    oval(g, 8, 8, 2, 2, "r")
    return g


def pointer():
    g = blank(8, 10)
    put(g, 4, 8, "r")
    rect(g, 3, 2, 3, 6, "r")
    return g


def confetti(kind: int):
    g = blank(6, 6)
    cols = ["r", "y", "s", "p", "l"]
    rect(g, 1, 1, 3, 3, cols[kind % 5])
    return g


def sticker_eye():
    g = blank(12, 8)
    oval(g, 6, 4, 5, 3, "e")
    oval(g, 6, 4, 2, 2, "d")
    return g


def monster():
    g = blank(12, 12)
    oval(g, 6, 7, 5, 4, "v")
    put(g, 4, 6, "e")
    put(g, 8, 6, "e")
    put(g, 4, 6, "k")
    put(g, 8, 6, "k")
    return g


def glasses():
    g = blank(14, 8)
    oval(g, 4, 4, 3, 2, "a")
    oval(g, 10, 4, 3, 2, "a")
    rect(g, 6, 3, 2, 1, "a")
    return g


def thief(frame: int):
    g = blank(14, 16)
    oval(g, 7, 5, 3, 3, "a")
    rect(g, 5, 8, 5, 5, "f")
    rect(g, 4, 13, 2, 2 + (frame % 2), "a")
    rect(g, 8, 13, 2, 3 - (frame % 2), "a")
    return g


def date_piece():
    g = blank(10, 12)
    oval(g, 5, 7, 3, 4, "b")
    put(g, 5, 2, "n")
    return g


def cloud():
    g = blank(14, 8)
    oval(g, 5, 4, 3, 2, "f")
    oval(g, 9, 4, 3, 2, "f")
    return g


def snake(theme: str):
    g = blank(10, 10)
    col = "n" if theme == "snake" else "t"
    oval(g, 5, 5, 4, 3, col)
    put(g, 7, 4, "k")
    return g


def apple():
    g = blank(8, 8)
    oval(g, 4, 5, 3, 3, "r")
    put(g, 4, 2, "n")
    return g


def camel_car():
    g = blank(10, 8)
    oval(g, 5, 4, 4, 2, "t")
    put(g, 8, 3, "k")
    return g


PACKAGES = [
    "er-charge-brew",
    "er-island-eyes",
    "er-screen-falcon",
    "er-mischief-goose",
    "er-icon-pinball",
    "er-dragon-egg",
    "er-dock-aquarium",
    "er-mini-drummer",
    "er-tiny-builders",
    "er-music-island",
    "er-island-portal",
    "er-desert-scene",
    "er-dock-garden",
    "er-lantern-lock",
    "er-magic-touch",
    "er-pocket-weather",
    "er-focus-dallah",
    "er-water-buddy",
    "er-battery-face",
    "er-decision-wheel",
    "er-creator-stage",
    "er-icon-dance",
    "er-shadow-thief",
    "er-sneaky-stickers",
    "er-date-catch",
    "er-bubble-pop",
    "er-star-memory",
    "er-pixel-snake",
]


def build_all():
    # Charge Brew
    p = "er-charge-brew"
    write_frames(p, "dallah", [dallah(i, "dallah") for i in range(8)])
    write_frames(p, "rocket", [dallah(i, "rocket") for i in range(8)])
    write_frames(p, "rose", [dallah(i, "rose") for i in range(8)])
    write_frames(p, "cup", [cup(i) for i in range(6)])
    write_frames(p, "steam", [steam(i) for i in range(8)])
    write_frames(p, "date", [date_fruit()])
    icon_from(dallah(0), ICON_DIR / f"{p}.png")

    p = "er-island-eyes"
    frames = []
    for look in (-4, -2, 0, 2, 4):
        frames.append(eye(look, 0, False))
    write_frames(p, "look", frames)
    write_frames(p, "blink", [eye(0, 1, False), eye(0, 2, False), eye(0, 1, False)])
    write_frames(p, "sleep", [eye(0, 0, True), eye(0, 0, True)])
    write_frames(p, "tear", [tear()])
    icon_from(eye(0, 0, False), ICON_DIR / f"{p}.png")

    p = "er-screen-falcon"
    write_frames(p, "shaheen_idle", [falcon(i, "shaheen", False) for i in range(4)])
    write_frames(p, "shaheen_fly", [falcon(i, "shaheen", True) for i in range(8)])
    write_frames(p, "hur_idle", [falcon(i, "hur", False) for i in range(4)])
    write_frames(p, "hur_fly", [falcon(i, "hur", True) for i in range(8)])
    write_frames(p, "burqa", [burqa()])
    write_frames(p, "bell", [bell()])
    icon_from(falcon(0, "shaheen", True), ICON_DIR / f"{p}.png")

    p = "er-mischief-goose"
    write_frames(p, "walk", [goose(i, False) for i in range(8)])
    write_frames(p, "flee", [goose(i, True) for i in range(4)])
    write_frames(p, "print", [footprint()])
    write_frames(p, "broom", [broom(i) for i in range(2)])
    write_frames(p, "sign", [sign()])
    icon_from(goose(0, False), ICON_DIR / f"{p}.png")

    p = "er-icon-pinball"
    write_frames(p, "ball", [ball(i) for i in range(4)])
    write_frames(p, "basket", [basket(i) for i in range(2)])
    icon_from(ball(0), ICON_DIR / f"{p}.png")

    p = "er-dragon-egg"
    write_frames(p, "egg", [egg(i) for i in range(3)])
    write_frames(p, "dragon", [dragon(i, s) for s in range(3) for i in range(2)])
    write_frames(p, "heart", [heart()])
    write_frames(p, "spark", [spark()])
    icon_from(egg(1), ICON_DIR / f"{p}.png")

    p = "er-dock-aquarium"
    write_frames(p, "fish", [fish(i, False) for i in range(2)])
    write_frames(p, "gold", [fish(i, True) for i in range(2)])
    write_frames(p, "bubble", [bubble()])
    icon_from(fish(0, False), ICON_DIR / f"{p}.png")

    p = "er-mini-drummer"
    write_frames(p, "camel", [camel(i) for i in range(2)])
    write_frames(p, "drum", [drum()])
    write_frames(p, "note", [note()])
    write_frames(p, "hat", [hat(i) for i in range(3)])
    icon_from(camel(0), ICON_DIR / f"{p}.png")

    p = "er-tiny-builders"
    write_frames(p, "ant", [ant(i) for i in range(2)])
    write_frames(p, "brick", [brick()])
    write_frames(p, "house", [house(False), house(True)])
    write_frames(p, "tent", [tent()])
    icon_from(ant(0), ICON_DIR / f"{p}.png")

    p = "er-music-island"
    write_frames(p, "phones", [headphones()])
    write_frames(p, "dance", [dancer(i) for i in range(4)])
    icon_from(headphones(), ICON_DIR / f"{p}.png")

    p = "er-island-portal"
    write_frames(p, "portal", [portal(i) for i in range(2)])
    write_frames(p, "planet", [planet(i) for i in range(4)])
    icon_from(portal(0), ICON_DIR / f"{p}.png")

    p = "er-desert-scene"
    write_frames(p, "dune", [dune()])
    write_frames(p, "sun", [sun()])
    write_frames(p, "star", [star()])
    write_frames(p, "fire", [fire(i) for i in range(2)])
    write_frames(p, "meteor", [meteor()])
    write_frames(p, "rain", [bubble()])
    sand = blank(8, 8)
    oval(sand, 4, 4, 3, 2, "t")
    put(sand, 2, 3, "y")
    write_frames(p, "sand", [sand])
    palm = blank(16, 20)
    rect(palm, 7, 8, 2, 11, "b")
    oval(palm, 8, 6, 6, 3, "n")
    oval(palm, 5, 8, 3, 2, "l")
    oval(palm, 11, 8, 3, 2, "l")
    write_frames(p, "palm", [palm])
    icon_from(sun(), ICON_DIR / f"{p}.png")

    p = "er-dock-garden"
    for theme in ("plain", "spring", "ramadan", "national"):
        write_frames(p, theme, [plant(s, theme) for s in range(4)])
    write_frames(p, "fly", [butterfly(i) for i in range(2)])
    icon_from(plant(3, "spring"), ICON_DIR / f"{p}.png")

    p = "er-lantern-lock"
    write_frames(p, "lantern", [lantern(i) for i in range(2)])
    write_frames(p, "moon", [crescent()])
    icon_from(lantern(0), ICON_DIR / f"{p}.png")

    p = "er-magic-touch"
    write_frames(p, "star", [star()])
    write_frames(p, "ripple", [ripple()])
    write_frames(p, "heart", [heart()])
    icon_from(star(), ICON_DIR / f"{p}.png")

    p = "er-pocket-weather"
    write_frames(p, "rain", [bubble()])
    write_frames(p, "snow", [flake()])
    write_frames(p, "petal", [petal()])
    write_frames(p, "leaf", [leaf()])
    icon_from(flake(), ICON_DIR / f"{p}.png")

    p = "er-focus-dallah"
    write_frames(p, "dallah", [dallah(i) for i in range(2)])
    write_frames(p, "cup", [cup(i) for i in range(6)])
    icon_from(dallah(1), ICON_DIR / f"{p}.png")

    p = "er-water-buddy"
    write_frames(p, "sad", [drop_face(False)])
    write_frames(p, "happy", [drop_face(True)])
    icon_from(drop_face(True), ICON_DIR / f"{p}.png")

    p = "er-battery-face"
    for coat in ("face", "cactus"):
        for mood in ("happy", "ok", "tired", "charge"):
            write_frames(p, f"{coat}_{mood}", [face(mood, coat)])
    icon_from(face("happy", "face"), ICON_DIR / f"{p}.png")

    p = "er-decision-wheel"
    write_frames(p, "wheel", [wheel_slice()])
    write_frames(p, "pointer", [pointer()])
    write_frames(p, "bit", [confetti(i) for i in range(4)])
    icon_from(wheel_slice(), ICON_DIR / f"{p}.png")

    p = "er-creator-stage"
    write_frames(p, "bit", [confetti(i) for i in range(4)])
    write_frames(p, "star", [star()])
    icon_from(star(), ICON_DIR / f"{p}.png")

    p = "er-icon-dance"
    write_frames(p, "note", [note()])
    icon_from(note(), ICON_DIR / f"{p}.png")

    p = "er-shadow-thief"
    write_frames(p, "thief", [thief(i) for i in range(2)])
    icon_from(thief(0), ICON_DIR / f"{p}.png")

    p = "er-sneaky-stickers"
    write_frames(p, "eye", [sticker_eye()])
    write_frames(p, "glasses", [glasses()])
    write_frames(p, "monster", [monster()])
    icon_from(glasses(), ICON_DIR / f"{p}.png")

    p = "er-date-catch"
    write_frames(p, "date", [date_piece()])
    write_frames(p, "star", [star()])
    write_frames(p, "cloud", [cloud()])
    write_frames(p, "basket", [basket()])
    icon_from(date_piece(), ICON_DIR / f"{p}.png")

    p = "er-bubble-pop"
    write_frames(p, "bubble", [bubble()])
    write_frames(p, "gold", [spark()])
    icon_from(bubble(), ICON_DIR / f"{p}.png")

    p = "er-star-memory"
    write_frames(p, "star", [star()])
    write_frames(p, "face", [face("ok", "face"), face("happy", "face")])
    icon_from(star(), ICON_DIR / f"{p}.png")

    p = "er-pixel-snake"
    write_frames(p, "snake", [snake("snake")])
    write_frames(p, "camel", [camel_car()])
    write_frames(p, "apple", [apple()])
    icon_from(snake("snake"), ICON_DIR / f"{p}.png")

    # Source icon: a small dallah on a dark square.
    src = blank(16, 16)
    rect(src, 0, 0, 16, 16, "d")
    d = dallah(0)
    for y in range(16):
        for x in range(16):
            if d[y][x] != ".":
                src[y][x] = d[y][x]
    icon_from(src, ROOT / "assets" / "icon.png")
    print(f"wrote sprites for {len(PACKAGES)} packages")


if __name__ == "__main__":
    build_all()
