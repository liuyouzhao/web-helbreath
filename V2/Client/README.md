# Helbreath Web Client (V2)

A complete HTML5 Canvas-based reimplementation of the Helbreath game client, converted from the original C++ codebase.

## 🎮 Overview

This project converts the classic Helbreath MMORPG client from C++ to modern JavaScript/HTML5, making it playable in web browsers without plugins or external dependencies.

### Key Features

- ✅ **Pure HTML5 Canvas rendering** - No DirectX, all rendering done via Canvas API
- ✅ **PAK file parser** - Native JavaScript implementation to read .pak sprite files
- ✅ **Modular architecture** - Clean separation of concerns with independent, testable modules
- ✅ **Mocked network layer** - High-level network interface ready for WebSocket integration
- ✅ **Web Audio API** - Sound effects and music using modern web standards
- ✅ **Comprehensive unit tests** - Visualized testing framework for all major systems
- ✅ **Game systems ported**:
  - Sprite rendering with transparency and effects
  - Magic system with mana costs and casting
  - Skill system with mastery progression
  - Item and inventory management
  - Character stats and progression
  - Effect system with animations
  - Map and tile rendering
  - Input management (keyboard + mouse + touch)

## 📁 Project Structure

```
V2/Client/
├── index.html              # Main game page
├── README.md               # This file
├── src/
│   ├── core/
│   │   ├── Constants.js    # Game constants from GlobalDef.h
│   │   └── Utils.js        # Utility functions from Misc.cpp
│   ├── resources/
│   │   ├── PakLoader.js    # PAK file parser
│   │   └── ResourceManager.js  # Resource loading and caching
│   ├── graphics/
│   │   ├── Sprite.js       # Sprite class (from Sprite.cpp)
│   │   ├── Tile.js         # Tile system (from Tile.cpp)
│   │   ├── Effect.js       # Effect system (from Effect.cpp)
│   │   └── Renderer.js     # Main renderer with camera
│   ├── systems/
│   │   ├── MapData.js      # Map data (from MapData.cpp)
│   │   ├── Magic.js        # Magic system (from Magic.cpp)
│   │   ├── Skill.js        # Skill system (from Skill.cpp)
│   │   ├── Item.js         # Item and inventory (from Item.cpp)
│   │   └── CharInfo.js     # Character info (from CharInfo.cpp)
│   ├── network/
│   │   ├── XSocket.js      # Network socket (from XSocket.cpp)
│   │   └── MessageHandler.js  # Message handling (from Msg.cpp)
│   ├── audio/
│   │   └── AudioManager.js # Audio management (Web Audio API)
│   ├── input/
│   │   └── InputManager.js # Input handling (keyboard/mouse/touch)
│   ├── Game.js             # Main game controller (from Game.cpp)
│   └── main.js             # Entry point and bootstrapping
└── tests/
    ├── test-framework.html # Visual test runner
    ├── test-utils.js       # Test utilities
    ├── test-pakloader.js   # PAK loader tests
    ├── test-sprite.js      # Sprite system tests
    ├── test-magic.js       # Magic system tests
    ├── test-skill.js       # Skill system tests
    ├── test-item.js        # Item system tests
    └── test-network.js     # Network tests
```

## 🚀 Getting Started

### ⚠️ CRITICAL: You MUST Use a Web Server!

**DO NOT open index.html directly!** Modern browsers block JavaScript modules from `file://` protocol.

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge, Safari)
- A local web server (required - see below)

### Running the Client

**Choose ONE of these methods:**

#### Option 1: Python (Recommended - easiest)
```bash
cd V2/Client
python -m http.server 8000
```

#### Option 2: Node.js
```bash
npx http-server V2/Client -p 8000
```

#### Option 3: VS Code
Install "Live Server" extension, right-click index.html → "Open with Live Server"

### Open in Browser
```
http://localhost:8000
```

### 🔍 Troubleshooting
If you see "Failed to initialize game":
1. Make sure you're using `http://localhost:8000` NOT `file://`
2. Open `http://localhost:8000/test-setup.html` for diagnostics
3. Read `TROUBLESHOOTING.md` for detailed help

### Running Tests

Open the test framework in your browser:
```
http://localhost:8000/tests/test-framework.html
```

Click "Run All Tests" to execute the full test suite with visual results.

## 🎨 Architecture

### Module System

Each game system is implemented as an independent, testable module:

#### Core Systems
- **Constants**: Game configuration and constants
- **Utils**: Helper functions for data manipulation, file loading, BMP parsing

#### Resource Management
- **PakLoader**: Parses .pak files and extracts sprite data
- **ResourceManager**: Manages loading, caching, and retrieval of all resources

#### Graphics
- **Sprite**: Handles sprite rendering with transparency, scaling, rotation, tinting
- **Renderer**: Main rendering engine with camera support and frustum culling
- **Effect**: Visual effects with animation and lifetime management

#### Game Systems
- **Magic**: Spell casting, mana costs, damage calculation, mastery
- **Skill**: Skill progression, mastery levels, stamina costs
- **Item**: Item properties, stacking, durability
- **Inventory**: Item management, moving, gold tracking
- **CharInfo**: Character stats, leveling, HP/MP/SP management
- **MapData**: Map loading, tile management, walkability

#### Network
- **XSocket**: High-level socket interface (mocked for now, ready for WebSocket)
- **MessageHandler**: Message parsing and routing

#### Audio & Input
- **AudioManager**: Sound effects and music using Web Audio API
- **InputManager**: Unified keyboard, mouse, and touch input handling

### Data Flow

```
User Input → InputManager → Game Controller → Game Systems → Renderer → Canvas
                                    ↓
                            Network (XSocket) → MessageHandler
                                    ↓
                            Resource Manager → PAK Loader → Sprites
```

## 🧪 Testing

All major systems include unit tests with visual feedback:

### Test Categories

1. **Core Utils** - Data parsing, conversions, utilities
2. **PAK Loader** - File format parsing and sprite extraction
3. **Sprite System** - Rendering, collision detection, transformations
4. **Magic System** - Spell casting, mana management, effects
5. **Skill System** - Skill usage, mastery, progression
6. **Item System** - Items, stacking, inventory management
7. **Network** - Socket communication, message handling

### Visual Tests

The test framework includes visual rendering tests that display sprites, effects, and other graphical elements on a canvas for manual verification.

## 📋 Implementation Notes

### Differences from Original

1. **No DirectX**: All rendering uses HTML5 Canvas 2D API
2. **No Windows API**: All file I/O uses Fetch API and ArrayBuffers
3. **No TCP/UDP Sockets**: Network layer uses mock interface (ready for WebSocket)
4. **Web Audio API**: Replaces DirectSound for audio playback
5. **Event-driven input**: Uses DOM events instead of DirectInput

### PAK File Format

The .pak files contain sprite data in the following format:

```
Offset 20: Total image count (uint32)
Offset 24: Directory entries (8 bytes each)
  - Block start offset (uint32)
  - Aux data (uint32)

For each image:
  - Offset blockStart + 100: Frame count (uint32)
  - Offset blockStart + 104: Brush data (12 bytes per frame)
    - Source X (int16)
    - Source Y (int16)
    - Size X (int16)
    - Size Y (int16)
    - Pivot X (int16)
    - Pivot Y (int16)
  - Offset blockStart + 108 + (frames * 12): BMP image data
```

### Network Protocol

The network layer implements a message-based protocol:

```javascript
{
  type: 'MESSAGE_TYPE',
  data: { ... },
  timestamp: Date.now()
}
```

Message types include: LOGIN, MOVE, ATTACK, CHAT, ITEM, MAGIC, etc.

## 🔧 Configuration

Key configuration values in `Constants.js`:

```javascript
HB_CONSTANTS = {
  SCREEN: { WIDTH: 640, HEIGHT: 480 },
  VERSION: { UPPER: 4, LOWER: 0 },
  MAX: { SPRITES: 25000, ITEMS: 50, ... }
}
```

## 🎯 Current Status

### ✅ Completed
- Core module architecture
- PAK file parsing ✅ **ALL 334 PAK FILES**
- AMD map file parsing ✅ **ALL 87 MAPS**
- Sprite rendering system
- Magic system with casting ✅ **60+ REAL SPELLS FROM CONFIG**
- Skill system with mastery ✅ **24 REAL SKILLS FROM CONFIG**
- Item and inventory management
- Character information and stats
- Effect system with animations
- Map data structure
- **World Builder** ✅ **NEW! Loads real maps**
- Tile-based map rendering ✅ **NEW!**
- Network layer (mocked)
- Audio manager (Web Audio API)
- Input manager (keyboard/mouse/touch)
- Camera navigation ✅ **NEW!**
- Main game controller and loop
- Comprehensive unit test framework
- **746 game resources integrated** ✅
- **Character Rendering System** ✅ **95% COMPLETE**
  - PixiJS WebGL rendering with GPU acceleration
  - Body, hair, and equipment rendering (underwear, armor, weapons, helmet, mantle, boots, leggings)
  - Color tinting system for armor and weapons
  - Animation system (12 poses, 8 directions, multiple frames)
  - Equipment layering and draw order
  - Performance: **2000+ characters @ 60 FPS**
  - Sprite pool optimization (zero allocations)
  - Cached texture system (PIXI.Spritesheet)

### 🚧 In Progress

#### Character System (Priority)
1. **Missing Equipment Loading (5%)**
   - Some equipment sprites not loaded during initialization
   - Need to identify and add missing equipment PAK files
   
2. **Character Shadows (Next Priority)**
   - Render shadow sprite for each character
   - Shadows must be rendered FIRST (before all character layers for all characters)
   - Challenge: Maintaining correct render order across all characters
   
3. **Effect System Integration**
   - ✅ Being hit blood/spark → **effect.pak** index 8
   - ✅ Weapon glow → `PutTransSpriteRGB()` on weapon sprite (NOT a pak)
   - ✅ Magic circle ground glow (casting) → **effect5.pak** sprite #7 ⭐ VERIFIED
   - ✅ Critical attack shine → **effect5.pak** sprite #3 (index 26)
   - ✅ Character shadow → `PutShadowSprite()` on body sprite (NOT a pak)
   - See **CORRECTED_EFFECT_FINDINGS.md** for complete details

#### Map System Migration
- **Map rendering to PixiJS** (Currently Canvas 2D)
  - Convert tile rendering from HTML5 Canvas to PixiJS
  - Expected: Massive performance improvement for large maps
  - Priority: High (after character shadows)

#### Other Systems
- NPC rendering
- Audio playback
- Full UI system implementation

### 📝 Todo
- Dialog boxes and UI panels
- Chat system
- Party system
- Guild system
- Quest system
- Font rendering (FNT format)
- Mobile touch controls optimization

## 🔍 PAK File Viewer Tool

A visual debugging tool to inspect PAK files and verify sprite contents:

### **pak-viewer.html**
- Lists all 300+ PAK files from resources/SPRITES
- Select any PAK file to view all its sprite images
- Filter by index (e.g., "0-10" or "5,8,12")
- Shows sprite dimensions, frame counts, and rendered images
- Useful for verifying which PAK files contain specific effects

**Usage:**
```bash
# Open in browser (requires local server due to CORS)
python -m http.server 8000
# Visit: http://localhost:8000/pak-viewer.html
```

**Key Effect PAK Files Identified:**
| PAK File | Purpose | Sprite Index | PAK Sprite # |
|----------|---------|--------------|--------------|
| `effect.pak` | Being hit blood/spark | m_pEffectSpr[8] | #8 |
| `effect5.pak` | Critical attack shine | m_pEffectSpr[26] | #3 |
| `effect5.pak` | **Magic circle casting (feet)** ⭐ | - | **#7** (VERIFIED) |
| `effect8.pak` | Berserk magic circle | m_pEffectSpr[58] | #1 |
| Body paks | Shadow rendering | Bm/Wm/Ym.pak | (PutShadowSprite) |
| Weapon paks | Sword glow/glare | Msw/Mswx.pak | (RGB overlay) |

**Item Display PAK Files:**
| PAK File | Purpose | Notes |
|----------|---------|-------|
| `item-equipM.pak` | Male equipment board icons ⭐ | Character info dialog (F5) |
| `item-equipW.pak` | Female equipment board icons ⭐ | Character info dialog (F5) |
| `item-ground.pak` | Items on ground ⭐ | All items for picking up (VERIFIED) |
| `item-pack.pak` | Items in bag/inventory ⭐ | Backpack display (VERIFIED) |

**Additional Effects Verified:**
| PAK File | Sprite # | Effect | Status |
|----------|----------|--------|--------|
| `effect.pak` | #7 | Shooting arrow effect ⭐ | VERIFIED |
| `effect.pak` | #8 | Being hit blood/spark | Verified |
| `effect5.pak` | #3 | Critical attack shine | Verified |
| `effect5.pak` | #7 | Magic circle casting ⭐ | VERIFIED |

**Note:** Most effects are rendering techniques, not separate files!

## 🐛 Known Issues

1. PAK file loading requires actual .pak files with proper format
2. Audio playback requires user interaction (browser security)
3. Some C++ specific optimizations not yet ported

## 🤝 Contributing

When adding new features:

1. Keep modules independent and testable
2. Add unit tests for new functionality
3. Follow existing code structure and naming
4. Document complex algorithms
5. Update README with changes

## 📜 License

Based on the original Helbreath client source code.

## 🙏 Credits

- Original Helbreath client by Soph (1998)
- V3.51 compatibility by Cleroth
- Equilibrium Project by Diuuude & Snoopy81
- Web conversion by [Your Team]

## 📚 Additional Resources

- [Original C++ source](../../Sources/Client/)
- [Server documentation](../../Server/Docs/)
- [PAK file documentation](../../Sources/Client/Tools/Python/PakEditor/)

---

**Note**: This is a work in progress. The client is functional but still being actively developed.

