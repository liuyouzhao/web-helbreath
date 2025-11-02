# PAK Mapping Separation - Character vs Equipment

## Overview

Separated sprite mappings into clear, focused files:
- **CharacterPakMapping.js** - Character bodies and hair (appearance)
- **EquipmentPakMapping.js** - Everything equipped (underwear, armor, weapons)
- **SpriteMapping.js** - Map tiles and objects only

---

## File Structure

### **1. CharacterPakMapping.js** (NEW)
**Purpose:** Character appearance (bodies & hair)

**Contains:**
- Body sprites (6 types: Bm, Wm, Ym, Bw, Ww, Yw)
- Hair sprites (Mhr.pak, Whr.pak)

**Global Instance:** `CHARACTER_PAK_MAPPING`

**Methods:**
- `getBodyPakInfo(spriteId)` - Get body PAK info by sprite ID
- `getHairPakInfo(spriteId)` - Get hair PAK info by sprite ID
- `getBodyMapping(gender, skin)` - Get body mapping by metadata
- `getHairMapping(gender)` - Get hair mapping by gender
- `getBodyPakNames()` - Get all body PAK names
- `getHairPakNames()` - Get all hair PAK names
- `getAllPakNames()` - Get all character PAK names
- `getAnyPakInfo(spriteId)` - Try both body and hair

**Example:**
```javascript
// Get body mapping
const body = CHARACTER_PAK_MAPPING.getBodyMapping('male', 'white');
// { pakName: 'Wm.pak', startId: 620, count: 120, ... }

// Get hair mapping
const hair = CHARACTER_PAK_MAPPING.getHairMapping('female');
// { pakName: 'Whr.pak', startId: 11600, count: 96, ... }
```

---

### **2. EquipmentPakMapping.js** (UPDATED)
**Purpose:** Everything the character wears or holds

**Contains:**
- **Underwear** (Mpt.pak, Wpt.pak) ✨ **MOVED FROM CHARACTER**
- Weapons (swords, bows, axes)
- Armor (body, arms, legs)
- Helmets
- Shields
- Mantles
- Boots

**Global Instance:** `EQUIPMENT_PAK_MAPPING`

**New Methods:**
- `getUnderwearPakInfo(spriteId)` - Get underwear PAK info
- `getUnderwearMapping(gender)` - Get underwear mapping by gender
- `getUnderwearPakNames()` - Get all underwear PAK names

**Removed:**
- ❌ `hair` references (moved to CharacterPakMapping)

**Example:**
```javascript
// Get underwear mapping
const undies = EQUIPMENT_PAK_MAPPING.getUnderwearMapping('male');
// { pakName: 'Mpt.pak', startId: 1400, count: 96, ... }
```

---

### **3. SpriteMapping.js** (CLEANED)
**Purpose:** Map tiles and objects ONLY

**Contains:**
- Ground tiles (maptiles1.pak, maptiles2.pak, etc.)
- Structures (Structures1.pak, Sinside1.pak)
- Trees and shadows
- Objects (Objects1-7.pak)
- Special tiles

**Global Instance:** `SPRITE_MAPPING`

**Removed:**
- ❌ All body mapping code
- ❌ All hair mapping code
- ❌ All underwear mapping code
- ❌ All equipment mapping code
- ❌ All character-related methods

**Kept:**
- ✅ `getTilePakInfo(spriteId)`
- ✅ `getObjectPakInfo(spriteId)`
- ✅ `getTilePakNames()`
- ✅ `getObjectPakNames()`
- ✅ `getAnyPakInfo(spriteId)` - Now only tries tiles & objects

**Example:**
```javascript
// Get tile PAK info
const tile = SPRITE_MAPPING.getTilePakInfo(0);
// { pakName: 'maptiles1.pak', startId: 0, count: 32, ... }
```

---

## Clear Separation of Concerns

| Aspect | CharacterPakMapping | EquipmentPakMapping | SpriteMapping |
|--------|-------------------|-------------------|---------------|
| **Purpose** | Character appearance | Character equipment | World terrain |
| **Bodies** | ✅ | ❌ | ❌ |
| **Hair** | ✅ | ❌ | ❌ |
| **Underwear** | ❌ | ✅ | ❌ |
| **Armor** | ❌ | ✅ | ❌ |
| **Weapons** | ❌ | ✅ | ❌ |
| **Tiles** | ❌ | ❌ | ✅ |
| **Objects** | ❌ | ❌ | ✅ |

---

## Sprite ID Ranges

### CharacterPakMapping:
- **Bodies**: 500-1219 (720 sprites, 6 PAKs)
- **Hair**: 1600, 11600 (192 sprites, 2 PAKs)

### EquipmentPakMapping:
- **Underwear**: 1400, 11400 (192 sprites, 2 PAKs)
- **Body Armor**: 1800, 11800+
- **Arm Armor**: 2100, 12100+
- **Pants**: 2300, 12300+
- **Boots**: 2500, 12500+
- **Mantles**: 2600, 12600+
- **Helmets**: 2750, 12750+
- **Weapons**: 3000, 13000+
- **Shields**: 6500, 16500+

### SpriteMapping:
- **Tiles**: 0-545
- **Objects**: 100-249

---

## HTML File Updates

All HTML files updated to load CharacterPakMapping:

**index.html:**
```html
<script src="src/resources/SpriteMapping.js"></script>
<script src="src/resources/CharacterPakMapping.js"></script>
```

**test-load-character.html:**
```html
<script src="src/resources/SpriteMapping.js"></script>
<script src="src/resources/CharacterPakMapping.js"></script>
<script src="src/resources/EquipmentPakMapping.js"></script>
```

**test-character.html:**
```html
<script src="src/resources/SpriteMapping.js"></script>
<script src="src/resources/CharacterPakMapping.js"></script>
```

---

## Global Variables

```javascript
SPRITE_MAPPING            // Map tiles & objects
CHARACTER_PAK_MAPPING     // Character bodies & hair
EQUIPMENT_PAK_MAPPING     // Equipment & underwear
```

---

## Benefits

### **1. Clear Responsibility**
Each file has ONE purpose:
- CharacterPakMapping → What you ARE (skin, hair)
- EquipmentPakMapping → What you WEAR (underwear, armor, weapons)
- SpriteMapping → Where you WALK (tiles, objects)

### **2. Logical Grouping**
- Underwear is equipment (you wear it), not character appearance
- Bodies and hair define character type, not what they wear

### **3. Easier Maintenance**
- Want to add new armor? → EquipmentPakMapping
- Want to add new skin color? → CharacterPakMapping
- Want to add new map tiles? → SpriteMapping

### **4. Smaller Files**
- SpriteMapping.js: 456 lines → **175 lines** (cleaned)
- CharacterPakMapping.js: **165 lines** (new, focused)
- EquipmentPakMapping.js: 230 lines → **266 lines** (with underwear)

---

## Migration Notes

### Code that used `SPRITE_MAPPING.getBodyPakInfo()`:
```javascript
// OLD (no longer works)
const info = SPRITE_MAPPING.getBodyPakInfo(620);

// NEW
const info = CHARACTER_PAK_MAPPING.getBodyPakInfo(620);
```

### Code that accessed character mapping:
```javascript
// OLD
SPRITE_MAPPING.getCharacterPakInfo(...)
SPRITE_MAPPING.getBodyMapping(...)
SPRITE_MAPPING.getHairMapping(...)

// NEW
CHARACTER_PAK_MAPPING.getBodyPakInfo(...)
CHARACTER_PAK_MAPPING.getBodyMapping(...)
CHARACTER_PAK_MAPPING.getHairMapping(...)
```

### Code that accessed underwear:
```javascript
// OLD
SPRITE_MAPPING.getUnderwearMapping(...)

// NEW
EQUIPMENT_PAK_MAPPING.getUnderwearMapping(...)
```

---

## Summary

✅ **Created** CharacterPakMapping.js (bodies & hair)
✅ **Moved** underwear from character to equipment
✅ **Cleaned** SpriteMapping.js (tiles & objects only)
✅ **Updated** EquipmentPakMapping.js with underwear methods
✅ **Updated** all HTML files to load new mapping
✅ **No linting errors**

**Result:** Clean, focused, maintainable sprite mapping system!

