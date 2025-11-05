"""
Experimental PAK builder (bmp -> pak) for prototyping.

Warning
- This produces a minimal PAK layout compatible with the companion extractor
  (pak_extract.py), mirroring the client access pattern (directory at 24, block
  start offsets used, frames at block+100, BMP data embedded). It is NOT a full
  reimplementation of Equilibrium PAK internals and is not guaranteed to be
  accepted by the original client.

Use cases
- Build a test PAK for tooling workflows.
- Swap images for external preview with pak_extract.py.
"""

from __future__ import annotations

import argparse
import struct
from pathlib import Path


def build_minimal_pak(output_path: str | Path, bmp_files: list[str | Path]):
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    # File layout:
    #  0..19   : reserved (zeros)
    # 20..23   : uint32 total_images
    # 24..     : directory of N entries (8 bytes each): <start:uint32, aux:uint32>
    # after dir: image blocks; each block:
    #   - padding so block_start aligned to 16 bytes (optional)
    #   - 100 bytes reserved header (zeros)
    #   - uint32 frames (set 1)
    #   - padding to next 16 bytes
    #   - raw BMP bytes starting at some offset such that a scan from block start
    #     finds 'BM' within the first megabyte (our extractor scans 1MB)

    bmp_paths = [Path(p) for p in bmp_files]
    with out.open("wb") as f:
        f.write(b"\x00" * 20)
        f.write(struct.pack("<I", len(bmp_paths)))
        dir_pos = f.tell()
        # placeholder directory
        f.write(b"\x00" * (8 * len(bmp_paths)))

        starts: list[int] = []
        for bmp in bmp_paths:
            # Align block start to 16 bytes
            cur = f.tell()
            pad = (-cur) & 0x0F
            if pad:
                f.write(b"\x00" * pad)
            block_start = f.tell()

            # Write 100 bytes reserved + frames=1
            f.write(b"\x00" * 100)
            f.write(struct.pack("<I", 1))  # frames

            # Pad to 16 again for nicer alignment
            cur = f.tell()
            pad = (-cur) & 0x0F
            if pad:
                f.write(b"\x00" * pad)

            data = bmp.read_bytes()
            if not data.startswith(b"BM"):
                raise ValueError(f"{bmp} is not a BMP (missing BM header)")
            f.write(data)

            starts.append(block_start)

        # Compute aux = block length (next_start - start); last = file_size - last_start
        file_size = f.tell()
        aux_lengths = []
        for i, start in enumerate(starts):
            if i + 1 < len(starts):
                aux_lengths.append(starts[i + 1] - start)
            else:
                aux_lengths.append(file_size - start)

        # Go back and fill directory
        f.seek(dir_pos)
        for start, aux in zip(starts, aux_lengths):
            f.write(struct.pack("<II", start, aux))


def main():
    ap = argparse.ArgumentParser(description="Build a minimal test PAK from BMPs")
    ap.add_argument("output", help="Output .pak path")
    ap.add_argument("bmps", nargs="+", help="Input BMP files (order = indices)")
    args = ap.parse_args()

    build_minimal_pak(args.output, args.bmps)
    print(f"Wrote: {args.output}")


if __name__ == "__main__":
    main()


