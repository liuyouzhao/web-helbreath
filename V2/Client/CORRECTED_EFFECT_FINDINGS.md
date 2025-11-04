# ✅ CORRECTED Effect Sprite PAK Files - Complete Research

## 🔍 Key Discovery

After thorough C++ code analysis, I found that **most effects are NOT separate PAK files** but are **rendering techniques** applied to existing sprites!

---

## 📋 Accurate Effect Mapping

### 1. **Sword Glow Effect (Wielding Weapons)** 🗡️

**Method:** **TWO different effects combined**

#### A. Weapon Color Glare (RGB Glow)
- **NOT a separate PAK file**
- Applied via `PutTransSpriteRGB()` on weapon sprites
- Controlled by `iWeaponGlare` value (0-3)

**Source Code:** `Game.cpp` lines 8748-8754
```cpp
DKGlare(iWeaponColor, iWeaponIndex, &iWeaponGlare);
switch (iWeaponGlare) {
    case 0: break;
    case 1: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, m_iDrawFlag, 0, 0, dwTime); break; // Red Glare
    case 2: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, 0, m_iDrawFlag, 0, dwTime); break; // Green Glare
    case 3: m_pSprite[iWeaponIndex]->PutTransSpriteRGB(sX, sY, _tmp_cFrame, 0, 0, m_iDrawFlag, dwTime); break; // Blue Glare
}
```

**How it works:**
- Extracts glare value from appearance: `iWeaponGlare = (_tmp_sAppr4 & 0x000C) >> 2`
- `DKGlare()` function adjusts glare for special Dark Knight weapons
- Renders weapon sprite with RGB color overlay (red/green/blue glow)

#### B. Weapon Color Tint
- Applied via `PutSpriteRGB()` using color values from `m_wWR`, `m_wWG`, `m_wWB` arrays
- Different weapons have different base colors (Critical=gold, White, Blue, etc.)

**Weapon Sprites:** `Msw.pak`, `Mswx.pak`, `Msw2.pak`, `MStaff3.pak`, etc.

---

### 2. **Character Shadow (On Ground)** 🌑

**Method:** Rendering effect on character body sprite

**NOT a separate PAK file** - Uses `PutShadowSprite()` or `PutShadowSpriteClip()` functions

**Source Code:** `Game.cpp` lines 8777-8778
```cpp
if (sX < 50)
     m_pSprite[iBodyIndex + (_tmp_cDir - 1)]->PutShadowSprite(sX, sY, _tmp_cFrame, dwTime);
else m_pSprite[iBodyIndex + (_tmp_cDir - 1)]->PutShadowSpriteClip(sX, sY, _tmp_cFrame, dwTime);
```

**How it works:** (from `Sprite.cpp` lines 636-704)
- Takes the **same character body sprite**
- Creates a darkened, skewed projection on the ground
- Darkens pixels using bit shifting: `pDst[...] = ((pDst[...] & 0xE79C) >> 2)`
- Skews the sprite diagonally to simulate ground projection

**Body Sprites Used:** `Bm.pak`, `Wm.pak`, `Ym.pak`, `Bw.pak`, `Ww.pak`, `Yw.pak`

**Detail Level Check:** Only rendered when `m_cDetailLevel != 0` (not in low detail mode)

---

### 3. **Being Hit Effect (Blood/Spark)** 💥

**PAK File:** `effect.pak` ✅

**Effect Sprite Index:** `m_pEffectSpr[8]`

**Effect Types:** 20-27 (Different hit animations)

**Particle System (Critical Strike):** 
- **PAK File:** `effect2.pak` sprite index **1** (`m_pEffectSpr[11]`)
- **Effect Type:** 8 (burst particles)
- **Usage:** Creates particle trails for critical strikes

**Source Code:** `Game.cpp` lines 6787-6798
```cpp
case 20: // critical hit
case 21:
case 22:
case 23:
case 24:
case 25:
case 26:
case 27: // Critical strike with a weapon
    dX = (m_pEffectList[i]->m_mX) - m_sViewPointX;
    dY = (m_pEffectList[i]->m_mY) - m_sViewPointY;
    m_pEffectSpr[8]->PutTransSprite_NoColorKey(dX, dY, 1, dwTime);
    break;
```

**Loading Code:** `Game.cpp` line 3765
```cpp
MakeEffectSpr("effect", 0, 10, FALSE);  // Loads indices 0-9
```

**Character Animation:** When being hit, character plays damage animation together with this sprite effect

---

### 4. **Cast Magic Circle (Ground Glow)** 🔮

**PAK File:** `effect5.pak` ✅ ⭐ **VERIFIED BY USER**

**PAK Sprite Index:** **#7** (the 7th sprite in effect5.pak)

**Multiple Magic Circle Effects:**

#### A. **Primary Magic Circle (Casting at feet)**
- **effect5.pak sprite #7** ⭐ VERIFIED
- This is the main casting circle that appears on the ground at character's feet
- Used for general spell casting animations

#### B. **Berserk Magic Circle (Level 6 Berserk spell)**
- **effect8.pak sprite #1**
- Effect Sprite Index: `m_pEffectSpr[58]`
- Effect Type: 150 (Berserk circle)

**Source Code for Berserk:** `Game.cpp` lines 7805-7809
```cpp
case 150: // Berserk : Circle 6 magic
    dX  = (m_pEffectList[i]->m_dX*32)  - m_sViewPointX;
    dY  = (m_pEffectList[i]->m_dY*32)  - m_sViewPointY;
    m_pEffectSpr[58]->PutTransSprite_NoColorKey(dX, dY, m_pEffectList[i]->m_cFrame, dwTime);
    break;
```

**Loading Code for effect5.pak:** `Game.cpp` lines 3769-3773
```cpp
m_hPakFile = CreateFile("sprites\\effect5.pak", GENERIC_READ, NULL, NULL, OPEN_EXISTING, NULL, NULL);
if( m_hPakFile != INVALID_HANDLE_VALUE )
{   for (i = 0; i <= 6; i++) // Loads sprites 1-7 from effect5.pak
        m_pEffectSpr[i+ 24] = new class CSprite(m_hPakFile, &m_DDraw, "effect5", i+1, FALSE);
```

**Note:** effect5.pak contains BOTH the critical attack effect (sprite #3) AND the magic circle casting effect (sprite #7)

---

### 5. **Critical Attack Shining Effect** ✨

**PAK File:** `effect5.pak` ✅

**Effect Sprite Index:** `m_pEffectSpr[26]`

**Effect Type:** 1 (Special Ability: Attack Effect)

**Source Code:** `Game.cpp` lines 8735-8736
```cpp
case 1: 
    m_pEffectSpr[26]->PutTransSprite(sX, sY, _tmp_iEffectFrame, dwTime); 
    break; // Special Ability: Attack Effect
```

**Loading Code:** `Game.cpp` lines 3769-3773
```cpp
m_hPakFile = CreateFile("sprites\\effect5.pak", GENERIC_READ, NULL, NULL, OPEN_EXISTING, NULL, NULL);
if( m_hPakFile != INVALID_HANDLE_VALUE )
{   for (i = 0; i <= 6; i++) // Because effectn°0 is EnergySphere
        m_pEffectSpr[i+ 24] = new class CSprite(m_hPakFile, &m_DDraw, "effect5", i+1, FALSE);
```

**Sprite Index in PAK:** Index 3 in effect5.pak (loads indices 1-7, so m_pEffectSpr[26] = 24+2 = index 3)

**Note:** This is a separate sprite overlay effect that appears ON TOP of the character during special ability attacks

---

## 🎯 Summary Table

| # | Effect Description | Implementation | PAK File | Notes |
|---|-------------------|----------------|----------|-------|
| 1 | **Sword Glow** | RGB color transformation | Weapon sprites | `PutTransSpriteRGB()` with glare color |
| 2 | **Character Shadow** | Rendering function | Body sprites | `PutShadowSprite()` on Bm/Wm/Ym/Bw/Ww/Yw.pak |
| 3 | **Being Hit (Blood/Spark)** | Sprite overlay | **effect.pak** | Index 8, effect types 20-27 |
| 4 | **Magic Circle Casting** ⭐ | Sprite overlay | **effect5.pak** | **Sprite #7** (VERIFIED) |
| 5 | **Critical Attack Shining** | Sprite overlay | **effect5.pak** | Sprite #3 (index 26) |

---

## 🔬 Technical Implementation Details

### Shadow Rendering Algorithm
**File:** `Sprite.cpp` lines 636-704

The shadow is NOT stored anywhere - it's **calculated in real-time**:

1. Uses the same sprite as the character body
2. Projects it diagonally on the ground (skewed)
3. Darkens each pixel by bit-shifting: `pixel = (pixel & 0xE79C) >> 2`
4. Rendering formula creates isometric shadow projection

### Weapon Glare Algorithm
**File:** `Game.cpp` lines 45221-45230

```cpp
void CGame::DKGlare(int iWeaponColor, int iWeaponIndex, int *iWeaponGlare)
{   
    if (iWeaponColor != 9) return;  // Only for Heavy-Red weapons
    if (weapon is Msw3 or Wsw3)     // Specific Dark Knight weapons
        *iWeaponGlare = 3;           // Blue glare
    else if (weapon is MStaff3 or WStaff3)
        *iWeaponGlare = 2;           // Green glare
}
```

Special logic for Dark Knight set weapons!

---

## 🎨 To View These Sprites

### Use the PAK Viewer Tool:

1. **Start server:**
   ```bash
   cd V2/Client
   python -m http.server 8000
   ```

2. **Open:** `http://localhost:8000/pak-viewer.html`

3. **View specific effects:**
   - `effect.pak` → Look for sprite index 8 (hit effect)
   - `effect5.pak` → Look for sprite index 3 (critical attack shine)
   - `effect8.pak` → Look for sprite index 1 (magic circle)
   - `Bm.pak` → Character body (shadow is calculated from this)
   - `Msw.pak` → Weapons (glare is RGB overlay on these)

---

## 💡 Key Insights

1. **Shadows are NOT stored** - they're a rendering effect that darkens and skews the character sprite
2. **Weapon glow is NOT stored** - it's an RGB color overlay rendered in real-time
3. **Only 3 effects use separate PAK files:**
   - Being hit effect (effect.pak)
   - Magic circle (effect8.pak)
   - Critical attack shine (effect5.pak)

This is actually brilliant design - saves memory and allows dynamic customization!

---

---

## 🎒 **Additional PAK File Findings**

### **Equipment Display Sprites** (Character Info Board)

**PAK Files:** 
- `item-equipM.pak` - Male equipment display icons ⭐ VERIFIED
- `item-equipW.pak` - Female equipment display icons ⭐ VERIFIED

**Purpose:** 
- Used for rendering weapons/armors/mantles in the **character equipment board**
- These are the **2D icon representations** shown in dialogs (F5 Character Info, Inventory, etc.)
- Different from the actual in-game character sprites worn on the character model

**Item Rendering PAK Files:**
- `item-ground.pak` - **All items on the ground (for picking up)** ⭐ VERIFIED
- `item-pack.pak` - **Items in the bag/inventory** ⭐ VERIFIED
- `item-dynamic.pak` - Dynamic objects (flags, minerals, statues, etc.)

### **Additional Effect Sprites Verified**

**EFFECT.PAK (effect.pak):**
- **Index #7** - **Shooting arrow effect** ⭐ VERIFIED
- Index #8 - Being hit blood/spark effect
- Contains 10 sprites total (indices 0-9)

**EFFECT4.PAK (effect4.pak):**
- Loads 5 sprites at indices 19-23
- **Index #21** (sprite #2) - **Ice Strike effect** 🧊 (effect types 41-46)
- **Index #23** (sprite #4) - **Poison Cloud effect** ☠️ (3-stage animation)
- See **EFFECT4_PAK_USAGE.md** for complete breakdown

---

**Research Date:** 2025-11-04  
**Source Files Analyzed:**
- `hb382/Sources/Client/Game.cpp` (45,687 lines)
- `hb382/Sources/Client/Sprite.cpp` (3,147 lines)
- `hb382/Sources/Client/Tile.h`
- `hb382/Sources/Client/MapData.cpp`

**Tool Created:** `V2/Client/pak-viewer.html` (with 8-bit BMP support)  
**Verified By User:** Magic circle (effect5.pak #7), Equipment display paks

