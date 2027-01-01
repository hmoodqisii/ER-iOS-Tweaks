#!/usr/bin/env python3
"""Sprite GIF previews were removed with the overlay packages."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    print("no sprite previews; use tools/make_ring_preview.py")
    print(ROOT / "previews")


if __name__ == "__main__":
    main()
