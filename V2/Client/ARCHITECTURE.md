# Helbreath Web Client - Architecture Diagram

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         BROWSER WINDOW                           │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    HTML5 CANVAS                             │ │
│  │                 (640x480 or custom)                         │ │
│  │                                                              │ │
│  │  [Game Rendering Output - Sprites, Effects, UI]            │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                     INPUT LAYER                             │ │
│  │  [Keyboard] [Mouse] [Touch]  →  InputManager               │ │
│  └────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              ↓ ↑
┌─────────────────────────────────────────────────────────────────┐
│                       GAME CONTROLLER                            │
│                         (Game.js)                                │
│                                                                   │
│  • Main game loop (60 FPS)                                       │
│  • State management (menu, loading, game)                        │
│  • Event coordination                                            │
│  • System initialization                                         │
└─────────────────────────────────────────────────────────────────┘
         ↓                    ↓                    ↓
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  RENDERING       │  │  GAME SYSTEMS    │  │  RESOURCES       │
│                  │  │                  │  │                  │
│  • Renderer      │  │  • Magic         │  │  • PakLoader     │
│  • Sprite        │  │  • Skill         │  │  • ResourceMgr   │
│  • Effect        │  │  • Item          │  │  • AudioManager  │
│  • Tile          │  │  • Inventory     │  │                  │
│  • Camera        │  │  • CharInfo      │  │                  │
│                  │  │  • MapData       │  │                  │
└──────────────────┘  └──────────────────┘  └──────────────────┘
         ↓                    ↓                    ↓
┌─────────────────────────────────────────────────────────────────┐
│                         CORE LAYER                               │
│                                                                   │
│  • Constants.js  (Game configuration)                            │
│  • Utils.js      (Helper functions)                              │
│  • Data types    (Numbers, arrays, objects)                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow

### 1. Game Loop Flow

```
┌─────────────┐
│  RAF Loop   │ ←──────────────┐
│  (60 FPS)   │                │
└──────┬──────┘                │
       ↓                       │
┌──────────────┐               │
│    Update    │               │
│  • Input     │               │
│  • Systems   │               │
│  • Effects   │               │
│  • Camera    │               │
└──────┬───────┘               │
       ↓                       │
┌──────────────┐               │
│    Render    │               │
│  • Clear     │               │
│  • Draw      │               │
│  • FPS       │               │
└──────┬───────┘               │
       └───────────────────────┘
```

### 2. Input Flow

```
User Action → DOM Event → InputManager → Game Controller → Game Systems
                                              ↓
                                         Response
                                              ↓
                                         Renderer
```

### 3. Resource Loading Flow

```
Request → ResourceManager → PakLoader → Parse PAK → Extract BMP → ImageData
                                                                        ↓
                                                                    Sprite
                                                                        ↓
                                                                     Cache
```

### 4. Network Flow (Mocked)

```
Game Action → MessageBuilder → XSocket → (Mock) → MessageHandler → Game System
```

---

## 🗂️ Module Dependencies

```
main.js
  └── Game.js
       ├── Renderer.js
       │    ├── Sprite.js
       │    ├── Effect.js
       │    └── Tile.js
       │
       ├── ResourceManager.js
       │    └── PakLoader.js
       │         └── Utils.js
       │
       ├── AudioManager.js
       │
       ├── InputManager.js
       │
       ├── Game Systems
       │    ├── Magic.js
       │    ├── Skill.js
       │    ├── Item.js
       │    ├── CharInfo.js
       │    └── MapData.js
       │
       └── Network
            ├── XSocket.js
            └── MessageHandler.js

Constants.js ← (Used by all modules)
Utils.js ← (Used by many modules)
```

---

## 🎮 Game State Machine

```
         ┌─────────────┐
         │    START    │
         └──────┬──────┘
                ↓
         ┌─────────────┐
    ┌───→│  MAIN MENU  │←───┐
    │    └──────┬──────┘    │
    │           ↓            │
    │    ┌─────────────┐    │
    │    │   LOADING   │    │
    │    └──────┬──────┘    │
    │           ↓            │
    │    ┌─────────────┐    │
    │    │  MAIN GAME  │────┘
    │    └──────┬──────┘
    │           ↓
    │    ┌─────────────┐
    └────│   ON QUIT   │
         └─────────────┘

States:
• NULL (-2)
• ON_QUIT (-1)
• ON_MAINMENU (0)
• ON_CONNECTING (1)
• ON_LOADING (2)
• ON_WAITING_INIT_DATA (3)
• ON_MAINGAME (4)
• ON_CONNECTION_LOST (5)
```

---

## 🎨 Rendering Pipeline

```
┌─────────────────────────────────────────────────┐
│  Scene Graph (World Coordinates)                │
│                                                  │
│  • Background                                    │
│  • Map Tiles                                     │
│  • Static Objects                                │
│  • Dynamic Objects (Characters, NPCs)           │
│  • Effects                                       │
│  • UI Elements                                   │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  Camera Transformation                           │
│  World → Screen coordinates                      │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  Frustum Culling                                 │
│  Skip objects outside view                       │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  Sprite Rendering                                │
│  • Clipping                                      │
│  • Transparency                                  │
│  • Tinting                                       │
│  • Scaling/Rotation                              │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  Canvas 2D Context                               │
│  drawImage() operations                          │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  Display                                         │
└─────────────────────────────────────────────────┘
```

---

## 🔧 System Interactions

### Magic System

```
Player Action
     ↓
Check Mana → Magic.canCast()
     ↓
Deduct Mana → Magic.cast()
     ↓
Calculate Damage
     ↓
Create Effect → EffectManager
     ↓
Render Effect → Renderer
```

### Inventory System

```
Pick Up Item
     ↓
Create Item → new Item()
     ↓
Add to Inventory → InventoryManager.addItem()
     ↓
Check Stacking
     ↓
Find Empty Slot
     ↓
Update UI
```

### Character Leveling

```
Gain EXP → CharInfo.addExp()
     ↓
Check Required → CharInfo.getRequiredExp()
     ↓
Level Up? → CharInfo.levelUp()
     ↓
Increase Stats
     ↓
Restore HP/MP/SP
     ↓
Show Notification
```

---

## 📦 PAK File Structure

```
PAK File Layout:
┌──────────────────────────────────┐
│  Offset 0-19: Header (Reserved)  │
├──────────────────────────────────┤
│  Offset 20: Image Count (uint32) │
├──────────────────────────────────┤
│  Offset 24: Directory             │
│    Entry 0: [Start, Aux]          │
│    Entry 1: [Start, Aux]          │
│    ...                            │
│    Entry N: [Start, Aux]          │
├──────────────────────────────────┤
│  Image 0 Block:                   │
│    +100: Frame Count              │
│    +104: Brush Data (12 * frames)│
│    +...: BMP Image Data           │
├──────────────────────────────────┤
│  Image 1 Block:                   │
│    ...                            │
└──────────────────────────────────┘

Brush Data (per frame):
┌──────────────────┐
│ sx  : int16 (2)  │  Source X
│ sy  : int16 (2)  │  Source Y
│ szx : int16 (2)  │  Size X
│ szy : int16 (2)  │  Size Y
│ pvx : int16 (2)  │  Pivot X
│ pvy : int16 (2)  │  Pivot Y
└──────────────────┘
Total: 12 bytes
```

---

## 🌐 Network Message Format

```
Message Structure:
{
    type: "MESSAGE_TYPE",
    data: {
        // Type-specific data
    },
    timestamp: 1234567890
}

Message Types:
┌──────────────────┬───────────────────────────────┐
│ LOGIN            │ Authentication                 │
│ LOGOUT           │ Disconnect                     │
│ INIT_PLAYER      │ Player initialization          │
│ INIT_DATA        │ Game data loading              │
│ MOTION           │ Movement updates               │
│ ATTACK           │ Combat action                  │
│ CHAT             │ Chat message                   │
│ ITEM             │ Item update                    │
│ CAST_MAGIC       │ Magic casting                  │
│ USE_SKILL        │ Skill usage                    │
│ PING/PONG        │ Keep-alive                     │
└──────────────────┴───────────────────────────────┘
```

---

## 🎯 Class Relationships

```
Game
├── has → Renderer
│         ├── uses → Sprite
│         └── uses → Effect
│
├── has → ResourceManager
│         └── uses → PakLoader
│
├── has → MagicManager
│         └── contains → Magic[]
│
├── has → SkillManager
│         └── contains → Skill[]
│
├── has → InventoryManager
│         └── contains → Item[]
│
├── has → CharInfo (player)
│
├── has → MapData
│         └── contains → Tile[][]
│
├── has → XSocket
│         └── uses → MessageHandler
│
├── has → AudioManager
│
└── has → InputManager
```

---

## 💾 Memory Management

```
Resource Caching Strategy:

ResourceManager
├── pakCache: Map<url, PakFile>
├── sprites: Map<name, Sprite>
├── tiles: Map<name, Tile>
└── effects: Map<name, Effect>

PakFile
└── imageCache: Map<index, ImageData>

Game Systems
├── magicList: Map<id, Magic>
├── skillList: Map<id, Skill>
└── inventory: Item[50]

Effect Pooling:
• Max 300 active effects
• Auto-cleanup when finished
• Reuse effect objects
```

---

## 🔒 Error Handling

```
Error Flow:

Try/Catch Blocks
      ↓
HBUtils.log(message, 'error')
      ↓
Console Output
      ↓
User Notification (if critical)
      ↓
Graceful Degradation
```

---

## 📊 Performance Considerations

### Optimizations Implemented

1. **Frustum Culling**: Only render visible objects
2. **Resource Caching**: Load once, use many times
3. **Canvas Optimization**: Minimize state changes
4. **Effect Pooling**: Limit active effects
5. **Event Throttling**: Limit input processing
6. **Lazy Loading**: Load resources on demand

### Performance Targets

- **FPS**: 60 (16.67ms per frame)
- **Sprites**: Up to 25,000 cached
- **Draw Calls**: Minimize per frame
- **Memory**: Efficient caching

---

## 🧪 Testing Architecture

```
Test Framework
├── Unit Tests
│   ├── Core (Utils, Constants)
│   ├── Graphics (Sprite, Renderer)
│   ├── Systems (Magic, Skill, Item)
│   └── Network (XSocket, Messages)
│
├── Visual Tests
│   ├── Sprite Rendering
│   └── Effect Rendering
│
└── Integration Tests
    └── Full game loop
```

---

This architecture provides a solid foundation for a web-based MMORPG client with clear separation of concerns, testability, and extensibility.


