# PixiJS Persistent Sprite Optimization

## Overview
Refactored the rendering system to use **persistent PixiJS sprites** instead of creating/destroying sprites every frame. This is the standard PixiJS pattern for high-performance rendering.

## Architecture

### Before (Anti-Pattern ❌)
```javascript
// Every frame:
removeChildren()          // Remove ALL sprites
for (char of characters) {
    sprite = pool.get()   // Get sprite from pool
    container.addChild()  // Re-add to container
}
pool.release(sprites)     // Return to pool
```

**Problems:**
- Container constantly modified (scene graph thrashing)
- Sprite pool helps, but still inefficient
- Not how PixiJS is designed to work

### After (Persistent Sprites ✅)
```javascript
// First render:
sprite = new PIXI.Sprite()
container.addChild(sprite)  // Add ONCE

// Every frame:
sprite.x = newX             // Just update properties
sprite.y = newY
sprite.texture.frame = newFrame
sprite.tint = newColor
```

**Benefits:**
- Sprites stay in scene graph (no add/remove overhead)
- Only property updates (extremely fast)
- Proper PixiJS architecture
- Better memory efficiency

## Implementation Details

### 1. Sprite.js Changes

**Persistent Sprite Storage:**
```javascript
class Sprite {
    constructor() {
        this.pixiSprite = null;    // ONE sprite for all frames
        this.pixiTexture = null;   // ONE texture (entire sprite sheet)
        this.pixiFrameRects = [];  // Cached rectangles per frame
    }
}
```

**Draw Method:**
```javascript
drawPixi(container, x, y, frame, options) {
    // First render: Create sprite ONCE
    if (!this.pixiSprite) {
        this.pixiTexture = PIXI.Texture.from(this.bitmap);
        this.pixiSprite = new PIXI.Sprite(this.pixiTexture);
        container.addChild(this.pixiSprite);  // Add once!
    }
    
    // Every frame: Just update properties
    this.pixiSprite.texture.frame = this.pixiFrameRects[frame];
    this.pixiSprite.x = x;
    this.pixiSprite.y = y;
    this.pixiSprite.tint = tintColor;
}
```

### 2. Resource Sharing

**What's Shared (Heavy):**
- ✅ `PIXI.Texture` - Shared across all sprites using same sprite sheet
- ✅ `ImageBitmap` - GPU-backed image data
- ✅ `PIXI.Rectangle` - Cached per frame per sprite

**What's Not Shared (Lightweight):**
- ❌ `PIXI.Sprite` - One per visible layer per character
- Each sprite needs unique: position, tint, frame, visibility

**Example:**
- 100 characters × 8 layers = 800 `PIXI.Sprite` objects (tiny, ~100 bytes each)
- ~50 unique `PIXI.Texture` objects (shared, GPU memory)

### 3. Test Page Changes

**Removed:**
- ❌ `window.PIXI_SPRITE_POOL` (no longer needed)
- ❌ `removeChildren()` every frame
- ❌ `addChild()` every frame
- ❌ Sprite recreation overhead

**Added:**
- ✅ Persistent grid graphics (updated only when grids change)
- ✅ Z-index based draw order (`container.sortableChildren = true`)
- ✅ Character z-index: `y * 10000 - x` (back-to-front, right-to-left)

**Render Loop:**
```javascript
render() {
    // Update grid graphics (only draws when grids change)
    this.updateGridGraphics();
    
    // Update character properties (sprites stay in container!)
    for (const charData of this.characters) {
        const zIndex = char.y * 10000 - char.x;
        charData.zIndex = zIndex;
        charData.visualization.render(container, x, y, char);
        
        // Set z-index on sprites for draw order
        bodySprite.zIndex = zIndex;
        equipmentSprites.forEach(s => s.zIndex = zIndex);
    }
}
```

## Draw Order (Depth Sorting)

**PixiJS `sortableChildren`:**
- Set `container.sortableChildren = true` once
- Assign `sprite.zIndex` for each sprite
- PixiJS automatically sorts children by zIndex

**Z-Index Formula:**
```javascript
zIndex = y * 10000 - x
```
- Higher Y = higher zIndex (back to front)
- Higher X = lower zIndex (right to left on same row)

## Performance Impact

**Expected Improvements:**
1. **No GC pressure** - No sprite creation/destruction
2. **No scene graph thrashing** - Sprites stay in container
3. **GPU-accelerated sorting** - PixiJS handles z-index sorting efficiently
4. **Reduced CPU overhead** - Only property updates

**Before:**
- 500 characters → 13 FPS (sprite pool + recreation)

**After:**
- Target: 60 FPS for 500+ characters (persistent sprites)

## Memory Usage

**Per Character:**
- Body sprite: 1 `PIXI.Sprite` (~100 bytes)
- Equipment sprites: ~7 `PIXI.Sprite` (~700 bytes)
- Total: ~800 bytes per character (negligible)

**For 1000 Characters:**
- 8,000 `PIXI.Sprite` objects = ~800 KB (tiny!)
- Textures are shared (no duplication)

## Cleanup

**When character despawns:**
```javascript
// Call destroy on visualization's sprites
visualization.destroy();

// In Sprite.js:
destroyPixiSprite() {
    if (this.pixiSprite) {
        this.pixiSprite.destroy();
        this.pixiSprite = null;
    }
}
```

## Summary

This refactor implements the **standard PixiJS persistent sprite pattern**:
- ✅ Create sprites once
- ✅ Update properties every frame
- ✅ Destroy only when no longer needed
- ✅ Share textures across sprites
- ✅ Use z-index for draw order

**Result:** Proper PixiJS architecture with minimal overhead and maximum performance! 🚀

