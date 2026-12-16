#!/usr/bin/env python3
"""Generate favicon PNGs and ICO for AWORK.RE using only stdlib (zlib for PNG)."""
import math
import struct
import zlib
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(SCRIPT_DIR, "frontend", "public")

# Brand colors
BLUE = (30, 58, 138)      # #1e3a8a deep navy
WHITE = (255, 255, 255)


def cross(ax, ay, bx, by, cx, cy):
    """Cross product sign of (B-A) x (C-A) — positive if C is left of AB."""
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)


def point_in_triangle(px, py, t):
    """True if point (px,py) is inside triangle t = [(x,y),...] (CCW or CW)."""
    (x1, y1), (x2, y2), (x3, y3) = t
    d1 = cross(x1, y1, x2, y2, px, py)
    d2 = cross(x2, y2, x3, y3, px, py)
    d3 = cross(x3, y3, x1, y1, px, py)
    has_neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    has_pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (has_neg and has_pos)


def in_rounded_rect(px, py, size, radius):
    """True if (px,py) is inside a size x size rounded rect with corner radius."""
    if px < 0 or px >= size or py < 0 or py >= size:
        return False
    r = radius
    # Only cut out the four corner circles; center always passes.
    if px < r and py < r and math.hypot(px - r, py - r) > r:
        return False
    if px > size - r and py < r and math.hypot(px - (size - r), py - r) > r:
        return False
    if px < r and py > size - r and math.hypot(px - r, py - (size - r)) > r:
        return False
    if px > size - r and py > size - r and math.hypot(px - (size - r), py - (size - r)) > r:
        return False
    return True


def draw_mono_image(size):
    """Return a list of rows (RGBA tuples) for the AW monogram favicon."""
    blue = BLUE + (255,)
    white = WHITE + (255,)
    px = [[blue] * size for _ in range(size)]

    radius = size * 0.18

    # Normalized monogram geometry (0..1) -> scale to size
    # Outer triangle (A peak): base bottom-left, peak top-center, base bottom-right
    outer = [(0.3125 * size, 0.875 * size),
             (0.50 * size, 0.125 * size),
             (0.6875 * size, 0.875 * size)]
    # Notch 1 (W valley): hole cut out of bottom
    notch1 = [(0.40625 * size, 0.875 * size),
              (0.46875 * size, 0.4375 * size),
              (0.53125 * size, 0.875 * size)]
    # Notch 2
    notch2 = [(0.59375 * size, 0.875 * size),
              (0.65625 * size, 0.4375 * size),
              (0.71875 * size, 0.875 * size)]

    for y in range(size):
        for x in range(size):
            if not in_rounded_rect(x, y, size, radius):
                continue
            inside_outer = point_in_triangle(x + 0.5, y + 0.5, outer)
            inside_notch1 = point_in_triangle(x + 0.5, y + 0.5, notch1)
            inside_notch2 = point_in_triangle(x + 0.5, y + 0.5, notch2)
            # evenodd: filled if inside outer XOR inside any notch
            filled = inside_outer and not (inside_notch1 or inside_notch2)
            px[y][x] = white if filled else blue
    return px


def write_png(path, size):
    px = draw_mono_image(size)
    w = h = size
    # Build raw scanlines with filter byte 0 (none) per row
    raw = bytearray()
    for y in range(h):
        raw.append(0)  # filter type: none
        for x in range(w):
            r, g, b, a = px[y][x]
            raw.extend((r, g, b, a))

    # zlib compress (raw deflate)
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15)
    idat = compressor.compress(bytes(raw)) + compressor.flush()

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)

    def chunk(ctype, data):
        c = ctype + data
        crc = zlib.crc32(c) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + c + struct.pack(">I", crc)

    sig = b"\x89PNG\r\n\x1a\n"
    chunks = b""
    chunks += chunk(b"IHDR", ihdr)
    chunks += chunk(b"IDAT", idat)
    chunks += chunk(b"IEND", b"")

    with open(path, "wb") as f:
        f.write(sig + chunks)


def write_ico(path, png_bytes_by_size):
    """png_bytes_by_size: dict size -> full PNG bytes (with signature)."""
    entries = b""
    image_data = b""
    offset = 6 + 16 * len(png_bytes_by_size)
    for size in sorted(png_bytes_by_size.keys()):
        png = png_bytes_by_size[size]
        # ICO PNG entries store PNG data WITHOUT the 8-byte signature
        png_no_sig = png[8:]
        w = h = size
        entry = struct.pack(
            "<BBBBHHII",
            w if w < 256 else 0,
            h if h < 256 else 0,
            0,  # color count
            0,  # reserved
            1,  # color planes
            32,  # bits per pixel
            len(png_no_sig),
            offset,
        )
        entries += entry
        image_data += png_no_sig
        offset += len(png_no_sig)

    header = struct.pack("<HHH", 0, 1, len(png_bytes_by_size))
    with open(path, "wb") as f:
        f.write(header + entries + image_data)


def main():
    sizes_png = {
        16: "favicon-16.png",
        32: "favicon-32.png",
        180: "apple-touch-icon.png",
    }
    png_bytes = {}
    for size, name in sizes_png.items():
        path = os.path.join(PUBLIC_DIR, name)
        write_png(path, size)
        with open(path, "rb") as f:
            png_bytes[size] = f.read()
        print(f"wrote {path} ({size}x{size})")

    # ICO with 16 and 32
    ico_sizes = {s: png_bytes[s] for s in (16, 32)}
    ico_path = os.path.join(PUBLIC_DIR, "favicon.ico")
    write_ico(ico_path, ico_sizes)
    print(f"wrote {ico_path}")


if __name__ == "__main__":
    main()
