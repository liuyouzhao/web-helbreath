# SpriteMapping → GeometryMapping Rename

## Overview

Renamed `SpriteMapping.js` to `GeometryMapping.js` to reflect its focused purpose: **map geometry only** (tiles and objects).

---

## Changes

### **1. File Renamed**
- ❌ `src/resources/SpriteMapping.js`
- ✅ `src/resources/GeometryMapping.js`

### **2. Class Renamed**
- ❌ `class SpriteMapping`
- ✅ `class GeometryMapping`

### **3. Global Instance Renamed**
- ❌ `const SPRITE_MAPPING = new SpriteMapping();`
- ✅ `const GEOMETRY_MAPPING = new GeometryMapping();`

---

## Files Updated

### **HTML Files (8 files):**
Updated script tags from `SpriteMapping.js` → `GeometryMapping.js`:
- ✅ `index.html`
- ✅ `test-load-character.html`
- ✅ `test-character.html`
- ✅ `world-map-viewer.html`
- ✅ `test-character-pak.html`
- ✅ `debug-map-sprites.html`

### **JavaScript Files (4 files):**
Updated references from `SPRITE_MAPPING` → `GEOMETRY_MAPPING`:
- ✅ `src/WorldBuilder.js` (6 references)
- ✅ `src/core/SpriteManager.js` (2 references)
- ✅ `src/renderers/CharacterRenderer.js` (1 reference → `CHARACTER_PAK_MAPPING`)
- ✅ `src/core/SpriteLoader.js` (1 reference → `CHARACTER_PAK_MAPPING`)

---

## Global Variables (Final State)

```javascript
// Map geometry (tiles & objects)
GEOMETRY_MAPPING         // GeometryMapping instance

// Character appearance (bodies & hair)
CHARACTER_PAK_MAPPING    // CharacterPakMapping instance

// Equipment (underwear, armor, weapons)
EQUIPMENT_PAK_MAPPING    // EquipmentPakMapping instance (already existed)
```

---

## API Changes

### **Before:**
```javascript
// For map tiles/objects
SPRITE_MAPPING.getTilePakInfo(spriteId);
SPRITE_MAPPING.getObjectPakInfo(spriteId);

// For character sprites
SPRITE_MAPPING.getCharacterPakInfo(spriteId);
```

### **After:**
```javascript
// For map tiles/objects
GEOMETRY_MAPPING.getTilePakInfo(spriteId);
GEOMETRY_MAPPING.getObjectPakInfo(spriteId);

// For character sprites
CHARACTER_PAK_MAPPING.getBodyPakInfo(spriteId);
CHARACTER_PAK_MAPPING.getHairPakInfo(spriteId);
```

---

## Clear Naming Convention

| Global Variable | File | Purpose |
|----------------|------|---------|
| `GEOMETRY_MAPPING` | GeometryMapping.js | Map geometry (tiles, objects) |
| `CHARACTER_PAK_MAPPING` | CharacterPakMapping.js | Character appearance (bodies, hair) |
| `EQUIPMENT_PAK_MAPPING` | EquipmentPakMapping.js | Character equipment (underwear, armor, weapons) |

---

## Benefits

### **1. Self-Documenting**
The name `GeometryMapping` clearly indicates it's for map geometry, not characters.

### **2. No Confusion**
- `GEOMETRY_MAPPING` → Obviously for maps
- `CHARACTER_PAK_MAPPING` → Obviously for characters
- `EQUIPMENT_PAK_MAPPING` → Obviously for equipment

### **3. Consistent Naming**
All three follow the pattern: `<Purpose>Mapping` or `<Purpose>PakMapping`

---

## File Structure (Final)

```
V2/Client/src/resources/
├── GeometryMapping.js      ✨ RENAMED (was SpriteMapping.js)
│   └── GEOMETRY_MAPPING
├── CharacterPakMapping.js  ✨ NEW
│   └── CHARACTER_PAK_MAPPING
└── EquipmentPakMapping.js  ✨ UPDATED
    └── EQUIPMENT_PAK_MAPPING
```

---

## Summary of All Changes

✅ **Renamed** SpriteMapping.js → GeometryMapping.js
✅ **Updated** 8 HTML files (script tags)
✅ **Updated** 4 JavaScript files (code references)
✅ **Changed** SPRITE_MAPPING → GEOMETRY_MAPPING (map operations)
✅ **Changed** SPRITE_MAPPING → CHARACTER_PAK_MAPPING (character operations)
✅ **Deleted** old SpriteMapping.js
✅ **No linting errors**

**Result:** Clear, self-documenting sprite mapping system!

