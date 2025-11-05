PakEditor (experimental)

This folder contains minimal Python scripts to inspect and prototype-edit Helbreath PAK files by mirroring how the client opens them (CreateFile + fixed offsets).

Tools
- pak_extract.py: list image entries and extract the first BMP found inside a block.
- pak_build.py: build a minimal PAK from BMPs for testing with the extractor.

Usage examples
1) List directory and extract one image:
   python pak_extract.py "C:\\workspace\\helbeathe\\Client\\Helbreath\\SPRITES\\BG.pak" --list
   python pak_extract.py "C:\\workspace\\helbeathe\\Client\\Helbreath\\SPRITES\\BG.pak" --index 0 --out out

2) Build a minimal test PAK from BMPs:
   python pak_build.py out\\BG_test.pak images\\bg0.bmp images\\bg1.bmp

Important
- These scripts are for tooling and experimentation. They are not a full reimplementation of the Equilibrium PAK format and are not guaranteed to be accepted by the original client without further reverse engineering.


