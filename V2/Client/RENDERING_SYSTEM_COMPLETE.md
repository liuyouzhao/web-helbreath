# COMPLETE CHARACTER RENDERING SYSTEM

## ✅ Verified from C++ Sources/Client/Game.cpp

---

## 🎯 **CRITICAL CONCEPTS:**

### **1. TWO DIFFERENT INDEXING SYSTEMS:**

**WEAPONS (Sprite ID includes direction):**
```cpp
// C++ line 8601:
iWeaponIndex = DEF_SPRID_WEAPON_M + weapon*64 + 8*weaponOffset + (_tmp_cDir - 1);
// Rendering line 8744:
m_pSprite[iWeaponIndex]->PutSpriteFast(x, y, _tmp_cFrame);  // ONLY frame number!
```

**ALL OTHER EQUIPMENT (Sprite ID does NOT include direction):**
```cpp
// C++ line 8613:
iUndiesIndex = DEF_SPRID_UNDIES_M + underwearType*15 + pose;
// Rendering line 8815:
m_pSprite[iUndiesIndex]->PutSpriteFast(x, y, (_tmp_cDir-1) * 8 + _tmp_cFrame);  // Direction in frame!
```

---

### **2. EQUIPMENT FRAME COUNTS VARY BY ANIMATION:**

| Animation | Equipment Frames/Dir | C++ Line |
|-----------|---------------------|----------|
| **MAGIC** | **16** | 9915 |
| IDLE | 8 | 8815 |
| WALK | 8 | 11765 |
| RUN | 8 | 16648 |
| DYING | 8 | 11454 |
| DEAD | 8 | 11765 |
| **ATTACK** | **4** | 10144 |
| **GET ITEM** | **4** | 10144 |

**Formula:** `equipFrame = (dir - 1) × framesPerDir + frame`

---

### **3. SPRITE LOADING:**

**Character Bodies (lines 3257-3270):**
```cpp
MakeSprite( "Yw", 500 + 15*8*5, 96, TRUE);  // 96 sprites = 12 poses × 8 dirs
```

**Underwear/Hair (lines 3423-3430):**
```cpp
for (i = 0; i < 12; i++) m_pSprite[DEF_SPRID_UNDIES_M + i + 15*0] = ...
// 12 sprites per type = 12 poses
// Each sprite contains all frames for that pose
```

**Weapons (line 3496):**
```cpp
for (i = 0; i < 56; i++) m_pSprite[DEF_SPRID_WEAPON_M + i + 64*1] = ...
// 56 sprites per weapon = 7 poses × 8 directions
// Each sprite is for ONE specific direction
```

**Shields (line 3565):**
```cpp
for (i = 0; i < 7; i++) m_pSprite[DEF_SPRID_SHIELD_M + i + 8*1] = ...
// 7 sprites per shield type = 7 poses
// Each sprite contains all directions and frames
```

---

## 📋 **COMPLETE ANIMATION TABLE:**

| Animation | Body Pose | Weapon Offset | Shield Offset | Equip Frames/Dir | Body Frames |
|-----------|-----------|---------------|---------------|------------------|-------------|
| **ATTACK (0-3)** | 0 or 1 | 0 or 1 | 0 or 1 | **4** | 8 |
| **ATTACK (4+)** | 10 | 5 | 5 | **4** | 8 |
| **IDLE (peace)** | 5 | -1 (none) | -1 (none) | 8 | 8 |
| **IDLE (melee)** | 6 | 4 | 4 | 8 | 8 |
| **IDLE (bow)** | 7 | 4 | 4 | 8 | 8 |
| **WALK (no wpn)** | 2 | 2 | 2 | 8 | 8 |
| **WALK (weapon)** | 3 | 3 | 3 | 8 | 8 |
| **RUN** | 4 | 6 | 6 | 8 | 8 |
| **MAGIC** | 8 | -1 (none) | -1 (none) | **16** | 8 |
| **GET ITEM** | 9 | -1 (none) | -1 (none) | **4** | 8 |
| **DYING (0-5)** | 0 | -1 (none) | -1 (none) | 8 | 6 |
| **DYING (6+)** | 11 | -1 (none) | -1 (none) | 8 | 6 |
| **DEAD** | 11 | -1 (none) | -1 (none) | 8 | 1 (static) |

---

## 🔧 **IMPLEMENTATION:**

### **Weapon Rendering:**
```javascript
// Weapon sprite ID includes direction
iWeaponIndex = base + weapon*64 + 8*offset + (dir-1);
// Frame is just 0-7
weaponFrame = cFrame;
```

### **Equipment Rendering (armor, hair, underwear, etc.):**
```javascript
// Equipment sprite ID does NOT include direction
iUndiesIndex = base + type*15 + pose;
// Frame includes direction
equipFrame = cDir * framesPerDir + cFrame;
```

### **Shield Rendering:**
```javascript
// Shield sprite ID does NOT include direction
iShieldIndex = base + type*8 + offset;
// Frame includes direction (same as equipment)
shieldFrame = cDir * framesPerDir + cFrame;
```

---

**All formulas verified from C++ source code!** ✅

