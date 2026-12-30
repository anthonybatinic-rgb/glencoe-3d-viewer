#!/usr/bin/env python3
"""Draw the Glencoe G mark into PNG icons and splash screens. No third-party image library."""
import struct, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "resources"
OUT.mkdir(exist_ok=True)

# Same chamfered G used by the viewer icon, in a 176 x 200 box.
PARTS = [
    [(0, 20.58), (34, 20.58), (34, 0), (176, 0), (176, 42), (0, 42)],
    [(0, 158), (176, 158), (176, 200), (20.58, 200), (0, 179.42)],
    [(0, 34), (20.58, 34), (20.58, 0), (42, 0), (42, 200), (20.58, 200), (0, 179.42)],
    [(78, 100), (176, 100), (176, 142), (78, 142)],
    [(134, 100), (176, 100), (176, 160), (134, 160)],
]
GW, GH = 176.0, 200.0
BG = (16, 17, 20, 255)
ORANGE = (255, 91, 44, 255)


def write_png(path, w, h, rgba):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + rgba[y * w * 4:(y + 1) * w * 4] for y in range(h))
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def fill_poly(px, w, h, poly, color):
    ys = [p[1] for p in poly]
    y0 = max(0, int(min(ys)))
    y1 = min(h - 1, int(max(ys)) + 1)
    n = len(poly)
    for y in range(y0, y1 + 1):
        xs = []
        yy = y + 0.5
        for i in range(n):
            x1, y1p = poly[i]
            x2, y2p = poly[(i + 1) % n]
            if (y1p <= yy < y2p) or (y2p <= yy < y1p):
                t = (yy - y1p) / (y2p - y1p)
                xs.append(x1 + t * (x2 - x1))
        xs.sort()
        for i in range(0, len(xs) - 1, 2):
            xa = max(0, int(xs[i]))
            xb = min(w - 1, int(xs[i + 1]))
            for x in range(xa, xb + 1):
                o = (y * w + x) * 4
                px[o:o + 4] = bytes(color)


def render(size, mark_scale, bg=BG):
    px = bytearray(bg * (size * size))
    scale = (size * mark_scale) / max(GW, GH)
    ox = (size - GW * scale) / 2
    oy = (size - GH * scale) / 2
    for part in PARTS:
        poly = [(ox + x * scale, oy + y * scale) for x, y in part]
        fill_poly(px, size, size, poly, ORANGE)
    return px


def main():
    icon = render(1024, 0.62)
    write_png(OUT / "icon.png", 1024, 1024, icon)
    # Adaptive foreground: mark only, transparent background, extra padding.
    fg = render(1024, 0.46, bg=(0, 0, 0, 0))
    write_png(OUT / "icon-foreground.png", 1024, 1024, fg)
    splash = render(2732, 0.22)
    write_png(OUT / "splash.png", 2732, 2732, splash)
    write_png(OUT / "splash-dark.png", 2732, 2732, splash)
    print("wrote", OUT)

if __name__ == "__main__":
    main()
