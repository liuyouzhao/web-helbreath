# 🌑 Shadow Rendering System - Complete Analysis

## 🔑 Key Discovery

**Shadows are NOT pre-made sprites!** They are **rendered in real-time** using the character/entity's body sprite with special rendering algorithms.

---

## 📋 **Shadow Rendering Overview**

### **Method:** Real-time algorithmic rendering

1. Takes the character's **body sprite** (same frame being rendered)
2. **Darkens** the pixels (divides color by 4)
3. **Skews** the sprite diagonally to project it on the ground
4. **Samples** every 3rd row for performance optimization
5. Renders **before** the actual character sprite

---

## 💻 **Shadow Functions**

### **Two Shadow Rendering Functions**

| Function | Purpose | When Used |
|----------|---------|-----------|
| `PutShadowSprite()` | Normal shadow rendering | When character is not near screen edge (`sX >= 50`) |
| `PutShadowSpriteClip()` | Clipped shadow rendering | When character is near left edge (`sX < 50`) |

---

## 🔬 **PutShadowSprite Algorithm** (`Sprite.cpp:636-704`)

### **Step 1: Extract Sprite Data**
```cpp
sx  = m_stBrush[sFrame].sx;   // Source X in sprite sheet
sy  = m_stBrush[sFrame].sy;   // Source Y in sprite sheet
szx = m_stBrush[sFrame].szx;  // Width
szy = m_stBrush[sFrame].szy;  // Height
pvx = m_stBrush[sFrame].pvx;  // Pivot X offset
pvy = m_stBrush[sFrame].pvy;  // Pivot Y offset
```

### **Step 2: Loop Through Sprite Pixels** (Performance Optimization)
```cpp
for (iy=0; iy < szy; iy += 3)  // Sample every 3rd row (performance)
{
    for (ix=0; ix < szx; ix++)  // All columns
    {
```

**Why `iy += 3`?**
- Sampling every 3rd row reduces rendering cost by 66%
- Shadow doesn't need high fidelity
- Creates a "stretched" shadow effect

### **Step 3: Calculate Shadow Position** (Diagonal Projection)
```cpp
iSangX = sX + pvx + ix + (iy - szy) / 3;
//       ↑    ↑    ↑    ↑
//       |    |    |    Diagonal skew (makes shadow project diagonally)
//       |    |    Current pixel X
//       |    Pivot offset
//       Screen position

iSangY = sY + pvy + (iy + szy + szy) / 3;
//       ↑    ↑    ↑
//       |    |    Ground projection (shifts shadow down and compresses it)
//       |    Pivot offset
//       Screen position
```

**Key Formula:**
- **X-axis skew:** `(iy - szy) / 3` - Shifts pixels left as you go down (diagonal projection)
- **Y-axis projection:** `(iy + szy + szy) / 3` - Compresses and shifts shadow down to ground

### **Step 4: Darken Pixel** (Shadow Effect)
```cpp
if (pSrc[ix] != m_wColorKey)  // Skip transparent pixels
{
    if (iSangX >= 0 && iSangX < 640 && iSangY >= 0 && iSangY < 427)  // Bounds check
    {
        // Pixel Format 1 (RGB565)
        pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] = 
            ((pDst[iSangY*m_pDDraw->m_sBackB4Pitch+iSangX] & 0xE79C) >> 2);
        //                                                    ↑        ↑
        //                                            Mask bits  Divide by 4
    }
}
```

**Darkening Algorithm:**
- **`& 0xE79C`** - Masks specific bits to prevent color bleeding
- **`>> 2`** - Right shift by 2 = divide by 4 = 25% brightness

**RGB565 Bit Manipulation:**
```
Original: RRRRR GGGGGG BBBBB (16-bit color)
Mask:     11100 011100 11100  (0xE79C - keeps upper bits, clears lower)
Shift>>2: Divides each channel by 4
Result:   Dark shadow of original color
```

**Pixel Format 2 (Alternative):**
```cpp
pDst[...] = ((pDst[...] & 0x739C) >> 2);  // Different mask for different color format
```

---

## 🎯 **PutShadowSpriteClip Algorithm** (`Sprite.cpp:707-802`)

**Purpose:** Handles shadows for entities near the left edge of the screen

**Key Differences:**
1. **Clipping Logic** (lines 728-764): Clips sprite to screen bounds
2. **Reverse Rendering** (lines 777-799): Renders from bottom to top
3. **Different Positioning:** Uses clipped coordinates

**Rendering Loop:**
```cpp
pSrc = (WORD *)m_pSurfaceAddr + sx + ((sy+szy-1)*m_sPitch);  // Start from BOTTOM
pDst = (WORD *)m_pDDraw->m_pBackB4Addr + dX + ((dY+szy-1)*m_pDDraw->m_sBackB4Pitch);

for (iy = 0; iy < szy; iy += 3) {
    for (ix = 0; ix < szx; ix++) {
        if (pSrc[ix] != m_wColorKey)
            if ( (dX - (iy/3) + ix) > 0 )  // Additional edge check
                pDst[ix] = (pDst[ix] & 0xE79C) >> 2;
    }
    pSrc -= m_sPitch + m_sPitch + m_sPitch;  // Move UP (negative)
    pDst -= m_pDDraw->m_sBackB4Pitch + 1;    // Move UP and LEFT (diagonal)
}
```

---

## 🎮 **How Shadows Are Used in Game** (`Game.cpp`)

### **Rendering Order** (Critical!)

```cpp
// 1. FIRST: Render Shadow
if (m_cDetailLevel != 0)
{
    if (sX < 50)
         m_pSprite[iBodyIndex + (_tmp_cDir - 1)]->PutShadowSpriteClip(sX, sY, _tmp_cFrame, dwTime);
    else m_pSprite[iBodyIndex + (_tmp_cDir - 1)]->PutShadowSprite(sX, sY, _tmp_cFrame, dwTime);
}

// 2. THEN: Render Character
m_pSprite[iBodyIndex + (_tmp_cDir - 1)]->PutSpriteFast(sX, sY, _tmp_cFrame, dwTime);
```

**Why This Order?**
- Shadow must be **under** the character
- Drawn **before** character sprite so character overlays it

### **Shadow Source Sprite**

```cpp
m_pSprite[iBodyIndex + (_tmp_cDir - 1)]
//        ↑                ↑
//        Body sprite      Direction offset (0-7 for 8 directions)
```

**Body Sprite Indices:**
- Uses the **SAME sprite** as the character body
- `iBodyIndex` varies by character type (Bm, Bw, Wm, Ym, etc.)
- Direction offset: `(_tmp_cDir - 1)` gives directional sprite

**Example:**
- Character facing North (Dir 1): uses sprite `iBodyIndex + 0`
- Character facing South (Dir 5): uses sprite `iBodyIndex + 4`

### **Entities WITHOUT Shadows**

```cpp
switch (_tmp_sOwnerType) {
case 35: // Energy Sphere
case 91: // Gate
case 95: // Willowisp
case 96: // Air Elemental
case 97: // Fire Elemental
case 98: // Earth Elemental
case 99: // Ice Elemental
    break;  // NO shadow rendered
default:
    // Render shadow for all other entities
}
```

**Why No Shadow?**
- Floating/ethereal entities
- Gates/structures (not ground-based)
- Magic effects

### **Detail Level Check**

```cpp
if (m_cDetailLevel != 0)
{
    // Render shadow
}
```

**When Shadows Are NOT Rendered:**
- `m_cDetailLevel == 0` (Low detail graphics setting)
- Performance optimization for slower systems

---

## 📊 **Shadow Projection Math**

### **Visual Representation**

```
Original Sprite (upright):     Shadow Projection (on ground):
     
     👤                              🌑
    /|\                           ........
    / \                         ..........
                              ...........
                            ............
                          .............
                        ..............

Every 3rd row sampled       Skewed diagonally
                           Darkened (25% brightness)
                           Projected down
```

### **Transformation Formulas**

**For each pixel at sprite position (ix, iy):**

```
Shadow X = ScreenX + PivotX + ix + (iy - Height) / 3
           ↑         ↑        ↑    ↑
           Screen    Sprite   Col  Diagonal skew (left as going down)
           position  offset   

Shadow Y = ScreenY + PivotY + (iy + Height + Height) / 3
           ↑         ↑        ↑
           Screen    Sprite   Ground projection (compress vertically)
           position  offset
```

**Effect:**
- **Diagonal skew:** Makes shadow project at 45° angle
- **Vertical compression:** Shadow appears to lie flat on ground
- **Darkening:** Shadow is 25% brightness of original

---

## 🔍 **Example Walkthrough**

### **Rendering Character Shadow**

**Given:**
- Character at screen position (320, 240)
- Body sprite: `Bm.pak` direction 5 (facing South)
- Frame: 0 (standing)
- Sprite size: 64x96 pixels

**Step 1: Shadow is rendered FIRST**
```cpp
m_pSprite[iBodyIndex + 4]->PutShadowSprite(320, 240, 0, dwTime);
//                     ↑                   ↑    ↑    ↑
//                Direction 5 (South)    X    Y    Frame
```

**Step 2: Algorithm processes sprite**
```
For row 0 (top of sprite):
  Shadow Y = 240 + (0 + 96 + 96) / 3 = 240 + 64 = 304 (below character)
  Shadow X = 320 + (0 - 96) / 3 = 320 - 32 = 288 (to the left)
  
For row 90 (bottom of sprite):
  Shadow Y = 240 + (90 + 96 + 96) / 3 = 240 + 94 = 334 (further below)
  Shadow X = 320 + (90 - 96) / 3 = 320 - 2 = 318 (slightly left)
```

**Result:**
- Shadow appears **below and to the left** of character
- Creates **diagonal projection** effect
- Shadow is **darkened** (25% brightness)

**Step 3: Character sprite rendered on top**
```cpp
m_pSprite[iBodyIndex + 4]->PutSpriteFast(320, 240, 0, dwTime);
```

---

## ⚡ **Performance Optimizations**

### **1. Row Sampling** (`iy += 3`)
```cpp
for (iy=0; iy < szy; iy += 3)  // Only process every 3rd row
```
- **Speedup:** 66% fewer pixels processed
- **Trade-off:** Slightly less detailed shadow
- **Result:** Shadow still looks good but renders 3x faster

### **2. Conditional Rendering**
```cpp
if (m_cDetailLevel != 0)  // Skip in low detail mode
```
- **Low detail mode:** No shadows at all
- **Medium/High detail:** Full shadow rendering

### **3. Clipping Check**
```cpp
if (sX < 50)
     PutShadowSpriteClip(...)  // Use clipped version
else PutShadowSprite(...)      // Use faster unclipped version
```
- **Near edge:** Use clipped version (more checks)
- **Center screen:** Use faster version (no bounds checking)

---

## 📁 **Source Sprites for Shadows**

### **Character Body Sprites**

| Character Type | PAK File | Description |
|----------------|----------|-------------|
| Male Fighter (Black) | Bm.pak | Black male body |
| Male Fighter (White) | Wm.pak | White male body |
| Male Wizard (Yellow) | Ym.pak | Yellow (Asian) male body |
| Female Fighter (Black) | Bw.pak | Black female body |
| Female Wizard (White) | Ww.pak | White female body |
| Female (Yellow) | Yw.pak | Yellow (Asian) female body |

### **NPC/Monster Sprites**

Shadows use the same sprite index as the entity body:
- Monsters: Their respective body sprites (slimes, skeletons, etc.)
- NPCs: Their character sprites
- All use `iBodyIndex + (_tmp_cDir - 1)` formula

---

## 🎨 **Color Format Details**

### **RGB565 Format** (16-bit color)

```
Bit layout: RRRRR GGGGGG BBBBB
            15-11 10-5   4-0

Mask 0xE79C:
Binary:  1110 0111 1001 1100
Effect:  Keeps 3 MSB of R, 3 MSB of G, 3 MSB of B
         Clears lower bits to prevent color bleeding
```

### **Darkening Process**

```cpp
Original pixel: 0xF800 (pure red, RGB565)
Step 1: & 0xE79C = 0xE000 (mask lower bits)
Step 2: >> 2     = 0x3800 (divide by 4)
Result: Dark red shadow
```

---

## 💡 **Key Insights**

### **Why This Approach?**

**Advantages:**
1. **Memory Efficient:** No need to store separate shadow sprites
2. **Always Accurate:** Shadow automatically matches character pose/frame
3. **Performance:** Simple bit operations are fast
4. **Flexibility:** Works for any sprite size/type

**Disadvantages:**
1. **CPU Cost:** Must process pixels every frame
2. **Simplified:** Shadow is just darkened sprite, not true 3D projection
3. **Fixed Angle:** Shadow always projects at same diagonal angle

---

## 🔗 **Related Code Locations**

| Component | File | Lines | Purpose |
|-----------|------|-------|---------|
| PutShadowSprite | Sprite.cpp | 636-704 | Main shadow rendering |
| PutShadowSpriteClip | Sprite.cpp | 707-802 | Clipped shadow rendering |
| Character shadow call | Game.cpp | 8775-8778 | Where shadows are rendered |
| Entity exclusion list | Game.cpp | 8767-8773 | Entities without shadows |
| Detail level check | Game.cpp | 8775 | Performance control |

---

## ✅ **Summary**

### **Shadow System Architecture**

```
┌─────────────────────────────────────────────────┐
│              SHADOW RENDERING                    │
├─────────────────────────────────────────────────┤
│                                                  │
│  1. Take character's body sprite (current frame)│
│              ↓                                   │
│  2. Sample every 3rd row (performance)          │
│              ↓                                   │
│  3. For each pixel:                             │
│     a) Skip if transparent                      │
│     b) Calculate shadow position (skew)         │
│     c) Darken existing pixel at that position   │
│              ↓                                   │
│  4. Result: Diagonal projected shadow           │
│                                                  │
└─────────────────────────────────────────────────┘
```

### **Key Facts**

| Aspect | Detail |
|--------|--------|
| **Method** | Real-time algorithmic rendering |
| **Source** | Same sprite as character body |
| **Darkening** | Divide pixel color by 4 (25% brightness) |
| **Projection** | Diagonal skew via mathematical transformation |
| **Performance** | Sample every 3rd row (66% reduction) |
| **Detail Level** | Only in medium/high detail (not in low) |
| **Position** | Rendered BEFORE character sprite |

---

**Date:** 2025-11-04  
**Source:** Sprite.cpp:636-802, Game.cpp:8775-8778  
**Analyzed:** Complete shadow rendering pipeline

