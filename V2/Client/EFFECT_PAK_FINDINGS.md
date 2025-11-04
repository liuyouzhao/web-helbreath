# Effect Sprite PAK Files - Research Findings

## Summary

After thorough analysis of the Helbreath C++ client source code (`hb382/Sources/Client/Game.cpp`), here are the PAK files for each requested effect:

---

## 🎯 Effect PAK File Mapping

### 1. **Sword Glow Effect (Wielding Weapons)**

**Method:** RGB Color Transformation (NOT a separate PAK file)

The weapon glow is achieved by applying color transformations to the weapon sprite itself using the `PutSpriteRGB()` function.

**Source Code Location:** `Game.cpp` lines 677-693
```cpp
m_Misc.ColorTransfer(m_DDraw.m_cPixelFormat, RGB(130, 90, 10), &m_wWR[5], &m_wWG[5], &m_wWB[5]); // Critical
m_Misc.ColorTransfer(m_DDraw.m_cPixelFormat, RGB(145, 145, 145), &m_wWR[7], &m_wWG[7], &m_wWB[7]); // White
m_Misc.ColorTransfer(m_DDraw.m_cPixelFormat, RGB(135, 104, 30), &m_wWR[15], &m_wWG[15], &m_wWB[15]); // Golden special weapon
```

**Implementation:** 
- Weapon sprites: `Msw.pak`, `Mswx.pak`, `Msw2.pak`, etc.
- Color glow applied at render time
- No separate effect sprite needed

---

### 2. **Character Shadow (On Ground)**

**Method:** Shadow Rendering Function (NOT a separate PAK file)

Shadows are rendered using `PutShadowSprite()` or `PutShadowSpriteClip()` functions that darken the character's own sprite.

**Source Code Location:** `Sprite.cpp` lines 636-802

**Implementation:**
```cpp
void CSprite::PutShadowSprite(int sX, int sY, int sFrame, DWORD dwTime)
{
    // Darkens sprite pixels using bit shifting
    pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] = 
        ((pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] & 0xE79C) >> 2);
}
```

**Character sprites:** `Bm.pak`, `Wm.pak`, `Ym.pak`, `Bw.pak`, `Ww.pak`, `Yw.pak`

---

### 3. **Being Hit Effect (Blood/Spark)**

**PAK File:** `effect.pak`

**Effect Sprite Index:** `m_pEffectSpr[8]`

**Effect Types:** 20-27 (Critical hit / weapon strikes)

**Source Code Location:** `Game.cpp` lines 6787-6798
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
MakeEffectSpr("effect", 0, 10, FALSE);  // Loads 10 sprites (indices 0-9)
```

**Animation:** Blood/spark sprite shown when character takes damage

---

### 4. **Cast Magic Circle (Ground Glow)**

**PAK File:** `effect8.pak`

**Effect Sprite Index:** `m_pEffectSpr[58]`

**Effect Type:** 150 (Berserk/Magic circle)

**Source Code Location:** `Game.cpp` lines 7805-7809
```cpp
case 150: // Berserk : Circle 6 magic
    dX  = (m_pEffectList[i]->m_dX*32)  - m_sViewPointX;
    dY  = (m_pEffectList[i]->m_dY*32)  - m_sViewPointY;
    m_pEffectSpr[58]->PutTransSprite_NoColorKey(dX, dY, m_pEffectList[i]->m_cFrame, dwTime);
    break;
```

**Loading Code:** `Game.cpp` line 3778
```cpp
MakeEffectSpr("effect8", 57, 9, FALSE);  // Loads 9 sprites starting at index 57
```

**Animation:** Circular magic glow on ground when casting spells

---

### 5. **Critical Attack Shining Effect (Full Skill Power)**

**PAK File:** `effect5.pak`

**Effect Sprite Index:** `m_pEffectSpr[26]`

**Effect Type:** 1 (Special Ability: Attack Effect)

**Source Code Location:** `Game.cpp` lines 8735-8737
```cpp
case 1: 
    m_pEffectSpr[26]->PutTransSprite(sX, sY, _tmp_iEffectFrame, dwTime); 
    break; // Special Ability: Attack Effect
```

**Loading Code:** `Game.cpp` lines 3769-3772
```cpp
m_hPakFile = CreateFile("sprites\\effect5.pak", GENERIC_READ, NULL, NULL, OPEN_EXISTING, NULL, NULL);
if( m_hPakFile != INVALID_HANDLE_VALUE )
{   
    for (i = 0; i <= 6; i++)
        m_pEffectSpr[i+ 24] = new class CSprite(m_hPakFile, &m_DDraw, "effect5", i+1, FALSE);
```

**Animation:** Powerful shining/sparkling effect when performing critical attack

---

## 📋 Quick Reference Table

| # | Effect Description | PAK File | Sprite Index | Method |
|---|-------------------|----------|--------------|--------|
| 1 | Sword Glow | Weapon paks (Msw.pak, etc.) | N/A | RGB color transform |
| 2 | Character Shadow | Character paks (Bm.pak, etc.) | N/A | PutShadowSprite() |
| 3 | Being Hit (Blood/Spark) | **effect.pak** | m_pEffectSpr[8] | Effect types 20-27 |
| 4 | Magic Circle Casting | **effect8.pak** | m_pEffectSpr[58] | Effect type 150 |
| 5 | Critical Attack Shining | **effect5.pak** | m_pEffectSpr[26] | Effect type 1 |

---

## 🔧 How to Verify

Use the **pak-viewer.html** tool to visually inspect these PAK files:

1. Start a local server:
   ```bash
   python -m http.server 8000
   ```

2. Open: `http://localhost:8000/pak-viewer.html`

3. Select PAK files to view:
   - `effect.pak` - Check index 8 for hit effects
   - `effect5.pak` - Check index 26 (shown as index 1-2 in viewer due to loading offset)
   - `effect8.pak` - Check index 58 (shown as index 1-2 in viewer)

---

## 📚 Additional Effect Files

Other effect PAK files in the game:

- `effect2.pak` - Additional combat effects (indices 10-12)
- `effect3.pak` - Magic effects (indices 13-18)
- `effect4.pak` - Status effects (indices 19-23)
- `effect6.pak` - Area effects (indices 40-44)
- `effect7.pak` - Weather effects (indices 45-56)
- `effect9.pak` - Large area magic (indices 66-86)
- `effect10.pak` - Hero item effects (indices 87-88)
- `effect11.pak` - Special magic effects (indices 89-103)
- `CruEffect1.pak` - Crusade war effects (indices 31-39)
- `yseffect2.pak` - Abaddon death effect (indices 140-147)
- `yseffect3.pak` - Soul effects (indices 152-167)
- `yseffect4.pak` - Abaddon map thunder (indices 133-139)

---

## 🎮 Integration Notes

### For Web Client Implementation:

1. **Weapon Glow**: Apply color filters/tints to weapon sprites in WebGL/Canvas
2. **Character Shadow**: Render character sprite with darkening filter below character
3. **Hit Effects**: Load effect.pak sprite index 8, play on damage
4. **Magic Circle**: Load effect8.pak sprite index 58, play on cast start
5. **Critical Attack**: Load effect5.pak sprite index 26, play on critical hit

### Rendering Order:
1. Shadows (all characters)
2. Character bodies (all characters)
3. Effects (hit, magic circle, critical)
4. UI overlays

---

**Research Date:** 2025-01-03  
**Source Code:** hb382/Sources/Client/Game.cpp, Sprite.cpp  
**Tool Created:** V2/Client/pak-viewer.html

