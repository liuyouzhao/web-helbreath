# Game Resources

This folder contains all the original Helbreath game resources copied from the C++ client.

## 📁 Directory Structure

```
resources/
├── CONTENTS/     - Configuration files (69 files)
│   ├── MAGICCFG.TXT      - Magic spells configuration
│   ├── SKILLCFG.TXT      - Skills configuration  
│   ├── ItemName.cfg      - Item names
│   ├── GameMsgList.txt   - Game messages
│   ├── contents*.txt     - Dialog and UI text
│   └── ...
│
├── FONTS/        - Font files (7 files)
│   ├── ENG00.FNT         - English font
│   ├── Hangul00.fnt      - Korean font
│   └── ...
│
├── MAPDATA/      - Map definition files (87 files)
│   ├── aresden.amd       - Aresden city map
│   ├── elvine.amd        - Elvine city map
│   ├── middleland.amd    - Middle land map
│   └── ...
│
├── MUSIC/        - Background music (21 files)
│   ├── aresden.wav       - Aresden theme
│   ├── elvine.wav        - Elvine theme
│   ├── lost.mp3          - Dungeon music
│   └── ...
│
├── SOUNDS/       - Sound effects (228 files)
│   ├── M*.WAV            - Magic sounds
│   ├── E*.WAV            - Effect sounds
│   ├── C*.WAV            - Combat sounds
│   └── ...
│
└── SPRITES/      - Sprite PAK files (334 files)
    ├── interface.pak     - UI elements
    ├── EFFECT.PAK        - Visual effects
    ├── item-ground.pak   - Item sprites
    ├── maptiles*.pak     - Tile graphics
    ├── monster.pak       - Monster sprites
    └── ...
```

## 🎨 PAK Files (Sprites)

PAK files contain compressed sprite sheets with frame animations.

**File Format:**
- Offset 20: Total image count
- Offset 24: Directory (8 bytes per image)
- Each image contains:
  - Frame count
  - Brush data (positions, sizes, pivots)
  - BMP image data

**Key PAK Files:**
- `interface.pak` - Game UI elements
- `EFFECT.PAK` - Magic and combat effects
- `item-ground.pak` - Items on ground
- `item-equipM.pak` - Male equipment
- `item-equipW.pak` - Female equipment
- `maptiles1-6.pak` - Map tile graphics
- `monster.pak` - Monster sprites
- Character sprites (Wm.pak, Ym.pak, etc.)

## 📝 Configuration Files

### MAGICCFG.TXT
Format: `magic = ID  Name  ManaCost  ReqInt  Cost  OnMenu`

Example:
```
magic = 0  Magic-Missile  8  18  100  4 5 6  1
magic = 10 Energy-Bolt    15  24  200  4 5 6  1
```

### SKILLCFG.TXT
Format: `skill = ID  Name  Cost  Visible`

Example:
```
skill = 0  Mining   0 1
skill = 1  Fishing  0 1
```

### ItemName.cfg
Contains item definitions with stats and properties.

## 🗺️ Map Data (.amd files)

AMD files define map layouts, tiles, objects, and spawn points.

**Major Maps:**
- `aresden.amd` - Aresden city
- `elvine.amd` - Elvine city
- `middleland.amd` - Middle land (PvP zone)
- `huntzone*.amd` - Hunting grounds
- `fightzone*.amd` - Arena maps
- `*dungeon*.amd` - Dungeon maps

## 🎵 Audio Files

### Music (BGM)
- WAV and MP3 formats
- Looping background music for different maps
- Examples: aresden.wav, elvine.wav, dungeon.wav

### Sound Effects
- WAV format
- Organized by type:
  - M* - Magic sounds
  - E* - Effect sounds
  - C* - Combat sounds

## 🚀 Using Resources

### Load a PAK File

```javascript
const pakLoader = new PakLoader();
const pakFile = await pakLoader.loadPakFile('resources/SPRITES/interface.pak');
const imageData = await pakFile.loadImage(0);
const sprite = new Sprite(imageData, 'sprite-name');
```

### Load Configuration

```javascript
const response = await fetch('resources/CONTENTS/MAGICCFG.TXT');
const text = await response.text();
magicManager.parseMagicConfig(text);
```

### Load Audio

```javascript
await audioManager.loadMusic('aresden', 'resources/MUSIC/aresden.wav');
audioManager.playMusic('aresden');
```

## 🧪 Testing Resources

### PAK Viewer
Open `pak-viewer.html` to browse and inspect PAK files interactively.

### Sprite Demo
Open `sprite-demo.html` to see actual game sprites loaded and animated.

### Resource Browser
Navigate to http://localhost:8000/resources/ to browse all files.

## 📊 Statistics

- **Total Files**: 746 files
- **CONTENTS**: 69 config/text files
- **FONTS**: 7 font files
- **MAPDATA**: 87 map files
- **MUSIC**: 21 music files
- **SOUNDS**: 228 sound effects
- **SPRITES**: 334 PAK sprite files

## ⚠️ Notes

1. All files are in their original format
2. PAK files use the Helbreath custom format
3. Config files are plain text
4. Audio files are standard WAV/MP3
5. Font files are custom FNT format (not yet implemented)
6. Map files are binary AMD format (not yet fully implemented)

## 🔧 Next Steps

To use these resources in the game:

1. ✅ PAK loader implemented and working
2. ✅ Config parsers updated for real format
3. ⏳ Font renderer (FNT format) - TODO
4. ⏳ Map loader (AMD format) - TODO
5. ⏳ Full sprite integration - IN PROGRESS

See `sprite-demo.html` and `pak-viewer.html` for working examples!

