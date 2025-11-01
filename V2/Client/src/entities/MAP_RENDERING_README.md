# Map Rendering System

## Overview
This document explains the Map rendering system implementation which follows the exact logic from the C++ source code (`Game.cpp` and `Game.h`).

## C++ Source Reference
The rendering logic is based on:
- **File**: `Sources/Client/Game.cpp`
- **Background Rendering**: `DrawBackground()` (line 15307)
- **Object Rendering**: `DrawObjects()` (line 1955)

## Key Implementation Details

### 1. Extended Rendering Range for Objects
Unlike background tiles which are rendered only in the visible viewport, objects (buildings, trees, decorations) require an **extended rendering range** to prevent clipping of large sprites.

**From C++ code (line 1981-1983):**
```cpp
indexY = sDivY + sPivotY - 7;
for (iy = -sModY-224; iy <= 427+352; iy += 32) {
    for (ix = -sModX-128 ; ix <= 640 + 128; ix += 32) {
```

**Translation:**
- Start rendering **7 tiles above** the visible area (224 pixels = 7 * 32)
- Start rendering **4 tiles left** of the visible area (128 pixels = 4 * 32)
- Extend rendering **11 tiles below** (352 pixels = 11 * 32)
- Extend rendering **4 tiles right** (128 pixels)

This ensures that large buildings whose base tile is off-screen but whose graphics extend into the viewport are still rendered.

### 2. Sprite Positioning Offset
All sprites (both tiles and objects) are rendered with a **-16 pixel offset** from their tile position.

**From C++ code (line 15325 for tiles, line 2231 for objects):**
```cpp
// Tiles
PutSpriteFastNoColorKeyDst(m_DDraw.m_lpPDBGS, ix - 16 +sModX, iy - 16 +sModY, sSprFrame, m_dwCurTime);

// Objects
m_pTileSpr[sObjSpr]->PutSpriteFast(ix - 16, iy - 16, sObjSprFrame, dwTime);
```

The -16 offset centers the sprite on the tile (32x32 tiles, sprite pivot at 16,16).

### 3. Rendering Order
1. **Background tiles** are rendered first (layer 0)
2. **Object sprites** are rendered second (layer 1)
3. **Dynamic objects** and effects would be layer 2+ (not implemented in this viewer)

### 4. Camera System
The camera position is split into:
- **Division** (`sDivX`, `sDivY`): Which tile the camera is centered on
- **Modulo** (`sModX`, `sModY`): Pixel offset within that tile

**From C++:**
```cpp
sDivX = m_sViewPointX / 32
sModX = m_sViewPointX % 32
```

This allows for smooth pixel-perfect scrolling.

## Issues Fixed

### Issue #1: Unified Sprite Array (CRITICAL BUG - FIXED)

**C++ uses ONE array `m_pTileSpr[]` for ALL sprites - tiles, objects, trees, buildings!**

From `Sources/Client/Game.cpp` lines 3097-3155, all sprites are loaded into `m_pTileSpr[]`:
```cpp
MakeTileSpr( "maptiles1", 0, 32, TRUE);      // m_pTileSpr[0-31]
MakeTileSpr( "structures1", 50, 20, TRUE);   // m_pTileSpr[50-69]
MakeTileSpr( "Trees1", 100, 46, TRUE);       // m_pTileSpr[100-145]
MakeTileSpr( "objects1", 200, 10, TRUE);     // m_pTileSpr[200-209]
```

**Original bug:** JavaScript code used separate `tileSprites` and `objectSprites` caches.
**Fix:** Use single unified `tileSprites` cache matching C++ `m_pTileSpr[]`.

### Issue #2: Camera Synchronization (CRITICAL BUG - FIXED)

**Both DrawBackground() and DrawObjects() MUST use the SAME sDivX, sModX, sDivY, sModY values!**

From `Sources/Client/Game.cpp` lines 32224-32239:
```cpp
sPivotX = m_pMapData->m_sPivotX;
sPivotY = m_pMapData->m_sPivotY;
sVal = m_sViewPointX - (sPivotX*32);
sDivX = sVal / 32;
sModX = sVal % 32;
sVal = m_sViewPointY - (sPivotY*32);
sDivY = sVal / 32;
sModY = sVal % 32;
if (iUpdateRet != 0)
    DrawBackground(sDivX, sModX, sDivY, sModY);
if (iUpdateRet != 0)
    DrawObjects(sPivotX, sPivotY, sDivX, sDivY, sModX, sModY, msX, msY);
```

**Original bug:** JavaScript calculated sDivX/sModX separately in each function, causing desynchronization.
**Fix:** Calculate once in `render()` method and pass to both functions.

### Issue #3: Array Indexing Order (CRITICAL BUG - FIXED)

**The C++ code uses `m_tile[x][y]` indexing (X first, Y second), NOT `m_tile[y][x]`!**

From `Sources/Client/MapData.h` line 65:
```cpp
class CTileSpr m_tile[752][752];  // First dimension is X, second is Y!
```

From `Sources/Client/MapData.cpp` lines 1054-1076:
```cpp
for (int y=0 ; y<m_sMapSizeY ; y++ )
{
    for(int x=0 ; x<m_sMapSizeX ; x++ )
    {
        m_tile[x][y].m_sTileSprite = *sp;  // NOTE: [x][y] not [y][x]!
```

**This was causing all tiles to be read from wrong positions**, which is why buildings appeared with missing parts.

### Issue #2: Extended Rendering Range

The original implementation only rendered sprites for tiles within the visible viewport. Since buildings can be very tall (10+ tiles) and wide, their **base tile** (where `objectSprite` is stored) might be off-screen, causing the entire building to not render even though most of its visual should be visible.

**Example:**
```
Screen edge
|
v
+---+---+---+
|   |   | B |  <- Building base tile (off-screen)
+---+---+---+
|   | 🏠|   |  <- Building visual (should be visible)
+---+---+---+
|   | 🏠|   |  <- Building visual (should be visible)
+---+---+---+
```

By extending the rendering range 7 tiles up and 4 tiles left, we ensure the building's base tile is included in the render loop.

## Files Changed

### New Files
- `V2/Client/src/entities/Map.js` - WorldMap entity with C++-accurate rendering

### Modified Files
- `V2/Client/world-map-viewer.html` - Updated to use WorldMap entity system

## Usage

```javascript
// Create map instance (named WorldMap to avoid conflict with JS built-in Map)
const map = new WorldMap(amdData, tileSpriteFn, objectSpriteFn);

// Set camera position
map.setCamera(x, y);

// Render
await map.render(ctx, canvasWidth, canvasHeight, {
    showObjects: true
});
```

## Testing

Load any city map (Aresden or Elvine) and verify:
1. ✅ Buildings are fully visible (no missing parts)
2. ✅ Large structures render correctly when scrolling
3. ✅ No clipping at screen edges
4. ✅ Smooth camera movement

## Future Enhancements

To fully match the C++ client:
- Add tree transparency when player walks behind them (lines 2294-2301)
- Add shadow rendering for specific sprites (lines 2211-2226)
- Add dynamic object support (fires, effects, etc.) (lines 2318+)
- Add weather effects

