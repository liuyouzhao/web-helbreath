# 📖 PAK Viewer Quick Reference Guide

## 🎯 How to Find Each Effect

Use `pak-viewer.html` to visually verify the sprite effects identified from the C++ code analysis.

---

## 🔍 Effect Location Guide

### 1. **Being Hit Effect (Blood/Spark)** 💥

**Open:** `effect.pak`  
**Filter:** `8`  
**What to look for:** Blood splatter or spark effect sprite

This sprite appears when a character takes damage (effect types 20-27).

---

### 2. **Shooting Arrow Effect** 🏹 ⭐

**Open:** `effect.pak`  
**Filter:** `7`  
**What to look for:** Flying arrow sprite animation

⭐ **VERIFIED BY USER** - This is the arrow projectile effect when shooting arrows!

---

### 3. **Critical Attack Shining Effect** ✨

**Open:** `effect5.pak`  
**Filter:** `3` (or view all and look at index 3)  
**What to look for:** Shining/sparkling effect animation

**Technical Note:**
- PAK file has sprites 0-6 (7 total)
- Index 0 is "EnergySphere" (not loaded)
- Indices 1-7 are loaded to m_pEffectSpr[24-30]
- So m_pEffectSpr[26] = effect5.pak sprite #3

This appears when a character uses Special Ability Attack.

---

### 4. **Magic Circle Ground Glow (Casting at Feet)** 🔮 ⭐

**Open:** `effect5.pak`  
**Filter:** `7`  
**What to look for:** Circular magic glow/circle pattern

⭐ **VERIFIED BY USER** - This is the magic circle that appears at character's feet when casting spells!

**Additional Magic Circle (Berserk spell only):**
- `effect8.pak` sprite #1 (index 58) is for the Level 6 Berserk spell specifically
- effect5.pak sprite #7 is for general spell casting circles

This appears on the ground when casting magic spells.

---

### 5. **Item Display Sprites** 🎒 ⭐

**Equipment Icons (Character Info Dialog F5):**
- **Open:** `item-equipM.pak` or `item-equipW.pak`
- **What to look for:** 2D icons of weapons, armors, helmets, shields, mantles
- ⭐ **VERIFIED** - These show in the character equipment board

**Ground Items (For Picking Up):**
- **Open:** `item-ground.pak`
- **What to look for:** Item sprites as they appear on the ground
- ⭐ **VERIFIED** - All items when dropped

**Inventory Items (In Bag):**
- **Open:** `item-pack.pak`
- **What to look for:** Item icons for inventory slots
- ⭐ **VERIFIED** - Items in backpack display

---

### 4. **Weapon Glow/Glare** 🗡️

**Open:** Any weapon pak (e.g., `Msw.pak`, `Mswx.pak`, `MStaff3.pak`)  
**What to look for:** Regular weapon sprites

**Important:** The glow effect is **NOT visible in PAK viewer** because it's a real-time rendering effect!

**How it works:**
- The game renders the weapon sprite normally
- Then renders it **again** with `PutTransSpriteRGB()` using color overlay:
  - Red glare: `RGB(m_iDrawFlag, 0, 0)`
  - Green glare: `RGB(0, m_iDrawFlag, 0)`
  - Blue glare: `RGB(0, 0, m_iDrawFlag)`
- Creates a glowing aura effect

**Dark Knight Set:** Special weapons (Msw3, MStaff3) get automatic glare when wielded

---

### 5. **Character Shadow** 🌑

**Open:** Any body pak (e.g., `Bm.pak`, `Wm.pak`, `Bw.pak`)  
**What to look for:** Character body sprites

**Important:** The shadow is **NOT visible in PAK viewer** because it's a real-time rendering effect!

**How it works:**
- Uses `PutShadowSprite()` function in `Sprite.cpp`
- Takes the character's current frame
- Projects it diagonally on the ground
- Darkens all pixels by 75% (bit shift >> 2)
- Creates realistic isometric shadow

**Detail Level:** Only rendered when detail level is NOT low

---

## 🧪 Testing in PAK Viewer

### Step-by-Step:

1. **Open pak-viewer.html** in your browser
2. **Select from dropdown:** Choose the pak file you want to inspect
3. **Optional filter:** Enter sprite indices (e.g., "0-10" or "3,8,26")
4. **Click "Load PAK File"**
5. **View results:** All sprites will be displayed with their:
   - Index number
   - Frame count
   - Dimensions (width x height)
   - Rendered image

### Popular PAK Files to Explore:

**Effect Sprites:**
- `effect5.pak` - Critical attack (#3) and magic circle (#7)
- `effect.pak` - Hit effects, energy sphere
- `effect8.pak` - Berserk magic circle

**Equipment Display Icons:**
- `item-equipM.pak` - Male equipment icons for character board ⭐
- `item-equipW.pak` - Female equipment icons for character board ⭐
- `item-pack.pak` - Inventory item icons
- `item-ground.pak` - Ground item sprites

**Character Sprites:**
- `Bm.pak`, `Wm.pak`, `Ym.pak` - Male body sprites
- `Bw.pak`, `Ww.pak`, `Yw.pak` - Female body sprites

---

## 📊 Effect Pak Files Complete List

All effect-related PAK files in the game:

| PAK File | Loaded At | Sprite Count | Purpose |
|----------|-----------|--------------|---------|
| `effect.pak` | Index 0 | 10 | Basic hit effects, energy sphere |
| `effect2.pak` | Index 10 | 3 | Additional combat effects |
| `effect3.pak` | Index 13 | 6 | Magic effects |
| `effect4.pak` | Index 19 | 5 | Status effects |
| `effect5.pak` | Index 24-30 | 7 | **Critical attack, special abilities** |
| `effect6.pak` | Index 40 | 5 | Area effects |
| `effect7.pak` | Index 45 | 12 | Weather effects |
| `effect8.pak` | Index 57 | 9 | **Magic circles, berserk** |
| `effect9.pak` | Index 66 | 21 | Large area magic |
| `effect10.pak` | Index 87 | 2 | Hero item effects |
| `effect11.pak` | Index 89 | 14 | Cancel, resurrection, gates |
| `effect11s.pak` | Index 104 | 1 | Special spell effect |
| `effect13.pak` | Index 105 | 3 | Custom effects |
| `effect14.pak` | Index 108 | 10 | China special effects |
| `CruEffect1.pak` | Index 31 | 9 | Crusade war effects |
| `yseffect2.pak` | Index 140 | 8 | Abaddon death |
| `yseffect3.pak` | Index 152 | 16 | Soul/spirit effects |
| `yseffect4.pak` | Index 133 | 7 | Abaddon map thunder |

---

## 🎮 Rendering Techniques Used

### Technique 1: Direct Sprite (Static)
- Load sprite from PAK
- Render as-is
- Example: Interface elements, items

### Technique 2: RGB Color Overlay (Dynamic)
- Load base sprite
- Apply color transformation in real-time
- Example: Weapon glare, armor tinting

### Technique 3: Shadow Projection (Algorithmic)
- Take existing sprite
- Apply darkening + diagonal skew
- Example: Character shadows

### Technique 4: Effect Overlay (Animated)
- Load separate effect sprite
- Render on top of character
- Example: Hit effects, magic circles, critical attacks

---

## 💻 Code References

### Shadow Rendering
**File:** `Sprite.cpp:636-704`
```cpp
void CSprite::PutShadowSprite(int sX, int sY, int sFrame, DWORD dwTime)
{
    // Darkens and skews sprite for ground shadow
    pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] = 
        ((pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] & 0xE79C) >> 2);
}
```

### Weapon Glare
**File:** `Game.cpp:8748-8754`
```cpp
DKGlare(iWeaponColor, iWeaponIndex, &iWeaponGlare);
switch (iWeaponGlare) {
    case 1: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, m_iDrawFlag, 0, 0, dwTime); break; // Red
    case 2: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, 0, m_iDrawFlag, 0, dwTime); break; // Green
    case 3: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, 0, 0, m_iDrawFlag, dwTime); break; // Blue
}
```

### Special Ability Effect
**File:** `Game.cpp:8735-8736`
```cpp
case 1: m_pEffectSpr[26]->PutTransSprite(sX, sY, _tmp_iEffectFrame, dwTime); break; // Attack Effect
case 2: m_pEffectSpr[27]->PutTransSprite(sX, sY, _tmp_iEffectFrame, dwTime); break; // Protect Effect
```

---

**Last Updated:** 2025-11-04  
**Verified:** All findings tested against C++ source code

