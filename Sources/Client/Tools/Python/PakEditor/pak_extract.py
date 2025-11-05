"""
Minimal PAK inspector/extractor modeled after the Helbreath client access pattern.

Notes
- The client reads total image count at offset 20.
- The directory starts at offset 24, with 8 bytes per entry:
  - uint32: block start offset (used by the client)
  - uint32: unknown/reserved (often length or flags)
- For each image block, the client reads total frames at (block_start + 100).
- Bitmap data appears embedded; we heuristically scan for 'BM' and use bfSize.

This tool is for inspection and prototyping. The exact Equilibrium PAK internals
are more complex; this follows what the client actually reads.
"""

from __future__ import annotations

import argparse
import struct
from pathlib import Path


def read_u32(f) -> int:
    data = f.read(4)
    if len(data) != 4:
        raise EOFError("unexpected EOF reading u32")
    return struct.unpack("<I", data)[0]


def list_images(pak_path: str | Path):
    pak_path = Path(pak_path)
    with pak_path.open("rb") as f:
        f.seek(20)
        total_images = read_u32(f)

        directory = []
        f.seek(24)
        for i in range(total_images):
            start = read_u32(f)
            aux = read_u32(f)
            directory.append((i, start, aux))
    return total_images, directory


def image_info(pak_path: str | Path, index: int):
    total, directory = list_images(pak_path)
    if index < 0 or index >= total:
        raise IndexError(f"index {index} out of range 0..{total-1}")
    _, start, aux = directory[index]
    with open(pak_path, "rb") as f:
        f.seek(start + 100)
        frames = read_u32(f)
    return {"index": index, "offset": start, "aux": aux, "frames": frames}


def extract_first_bmp(pak_path: str | Path, index: int, out_dir: str | Path = "extracted") -> Path:
    info = image_info(pak_path, index)
    start = info["offset"]
    pak_path = Path(pak_path)

    with pak_path.open("rb") as f:
        f.seek(start)
        window = f.read(1024 * 1024)
        pos = window.find(b"BM")
        if pos == -1:
            raise RuntimeError("BMP signature not found within 1MB from block start")
        bmp_off = start + pos
        f.seek(bmp_off)
        header = f.read(14)
        if len(header) != 14 or header[:2] != b"BM":
            raise RuntimeError("invalid BMP header at discovered position")
        bfSize = struct.unpack("<I", header[2:6])[0]
        f.seek(bmp_off)
        bmp_data = f.read(bfSize)

    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / f"{pak_path.stem}_img{index}.bmp"
    with out_file.open("wb") as w:
        w.write(bmp_data)
    return out_file


def main():
    ap = argparse.ArgumentParser(description="Inspect and extract BMPs from Helbreath PAK")
    ap.add_argument("pak", help="Path to .pak file")
    ap.add_argument("--list", action="store_true", help="List image directory")
    ap.add_argument("--index", type=int, default=0, help="Image index to extract")
    ap.add_argument("--out", default="extracted", help="Output directory")
    args = ap.parse_args()

    if args.list:
        total, directory = list_images(args.pak)
        print(f"Total images: {total}")
        for i, start, aux in directory[:100]:
            print(f"{i:5d}  start={start:10d}  aux={aux:10d}")
        return

    info = image_info(args.pak, args.index)
    print(f"Image info: {info}")
    out = extract_first_bmp(args.pak, args.index, args.out)
    print(f"Extracted: {out}")


if __name__ == "__main__":
    main()


