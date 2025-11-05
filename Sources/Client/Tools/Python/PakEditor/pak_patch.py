from __future__ import annotations

import argparse
import struct
from pathlib import Path


def read_u32(f) -> int:
    data = f.read(4)
    if len(data) != 4:
        raise EOFError("unexpected EOF reading u32")
    return struct.unpack("<I", data)[0]


def get_block_bounds(f, index: int):
    # total images
    f.seek(20)
    total = read_u32(f)
    if index < 0 or index >= total:
        raise IndexError(f"index {index} out of range 0..{total-1}")

    # read directory
    f.seek(24 + index * 8)
    start = read_u32(f)
    aux = read_u32(f)
    end = start + aux
    return start, end


def patch_bmp_in_place(pak_path: str | Path, index: int, bmp_path: str | Path) -> None:
    pak_path = Path(pak_path)
    bmp_path = Path(bmp_path)

    data = bmp_path.read_bytes()
    if not data.startswith(b"BM"):
        raise ValueError("input is not a BMP (missing 'BM' header)")

    with pak_path.open("r+b") as f:
        start, end = get_block_bounds(f, index)
        f.seek(start)
        window = f.read(min(1024 * 1024, end - start))  # scan up to 1MB or block size
        pos = window.find(b"BM")
        if pos == -1:
            raise RuntimeError("could not locate BMP signature within the block")
        bmp_off = start + pos

        # existing bmp size from header
        f.seek(bmp_off + 2)
        old_size = read_u32(f)
        max_size = end - bmp_off

        if len(data) > max_size:
            raise ValueError(
                f"new BMP ({len(data)} bytes) exceeds available space ({max_size} bytes) in block; use smaller BMP"
            )

        # write new data and pad remainder with zeros up to old size (or keep rest untouched)
        f.seek(bmp_off)
        f.write(data)
        # if new smaller than old header size, zero the tail of old_size to reduce artifacts
        if len(data) < old_size:
            pad = old_size - len(data)
            f.write(b"\x00" * pad)


def main():
    ap = argparse.ArgumentParser(description="Patch a BMP into an existing PAK block (in-place)")
    ap.add_argument("pak", help="Path to .pak file")
    ap.add_argument("index", type=int, help="Image index to patch")
    ap.add_argument("bmp", help="Path to new .bmp file")
    args = ap.parse_args()

    patch_bmp_in_place(args.pak, args.index, args.bmp)
    print("Patched successfully.")


if __name__ == "__main__":
    main()


