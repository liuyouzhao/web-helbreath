# 🌑 Shadow Implementation Guide for V2 Client

## 🎯 Quick Reference

**How to implement character/entity shadows in JavaScript/Canvas**

---

## 📋 **Algorithm Overview**

Shadows in Helbreath are rendered in **real-time** using this algorithm:

1. Take the character's body sprite (same frame being rendered)
2. Sample every 3rd row (performance optimization)
3. For each pixel:
   - Skip transparent pixels
   - Calculate shadow position (diagonal skew)
   - Darken the pixel at that position
4. Render shadow **before** the character sprite

---

## 💻 **JavaScript Implementation**

### **Basic Shadow Rendering Function**

```javascript
class SpriteRenderer {
    /**
     * Renders a shadow for a sprite
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {ImageData} spriteData - Source sprite image data
     * @param {number} x - Screen X position
     * @param {number} y - Screen Y position
     * @param {number} colorKey - Transparent color (RGB565 format)
     */
    renderShadow(ctx, spriteData, x, y, colorKey) {
        const width = spriteData.width;
        const height = spriteData.height;
        const data = spriteData.data;
        
        // Create temporary canvas for shadow
        const shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = width + height / 3;  // Account for skew
        shadowCanvas.height = height * 2 / 3;     // Account for compression
        const shadowCtx = shadowCanvas.getContext('2d');
        const shadowData = shadowCtx.createImageData(shadowCanvas.width, shadowCanvas.height);
        
        // Process sprite pixels (sample every 3rd row)
        for (let iy = 0; iy < height; iy += 3) {
            for (let ix = 0; ix < width; ix++) {
                const srcIdx = (iy * width + ix) * 4;
                
                // Skip transparent pixels
                if (data[srcIdx + 3] === 0) continue;
                
                // Calculate shadow position with diagonal projection
                const shadowX = ix + Math.floor((iy - height) / 3);
                const shadowY = Math.floor((iy + height + height) / 3);
                
                if (shadowX < 0 || shadowX >= shadowCanvas.width) continue;
                if (shadowY < 0 || shadowY >= shadowCanvas.height) continue;
                
                const dstIdx = (shadowY * shadowCanvas.width + shadowX) * 4;
                
                // Darken pixel (divide RGB by 4, keep alpha)
                shadowData.data[dstIdx + 0] = data[srcIdx + 0] >> 2;  // R / 4
                shadowData.data[dstIdx + 1] = data[srcIdx + 1] >> 2;  // G / 4
                shadowData.data[dstIdx + 2] = data[srcIdx + 2] >> 2;  // B / 4
                shadowData.data[dstIdx + 3] = 128;  // Semi-transparent shadow
            }
        }
        
        // Put shadow data to temporary canvas
        shadowCtx.putImageData(shadowData, 0, 0);
        
        // Draw shadow to main canvas
        ctx.drawImage(shadowCanvas, x, y);
    }
    
    /**
     * Complete character rendering with shadow
     */
    renderCharacterWithShadow(ctx, sprite, x, y, frame, detailLevel) {
        // Skip shadow in low detail mode
        if (detailLevel === 0) {
            this.renderSprite(ctx, sprite, x, y, frame);
            return;
        }
        
        // 1. Render shadow FIRST
        const spriteData = this.getSpriteFrame(sprite, frame);
        this.renderShadow(ctx, spriteData, x, y);
        
        // 2. Render character on top
        this.renderSprite(ctx, sprite, x, y, frame);
    }
}
```

---

## 🎨 **Advanced Implementation with Blending**

```javascript
/**
 * More accurate shadow using multiply blend mode
 */
renderShadowBlended(ctx, spriteData, x, y) {
    const width = spriteData.width;
    const height = spriteData.height;
    
    ctx.save();
    
    // Set up shadow properties
    ctx.globalAlpha = 0.5;  // 50% transparency
    ctx.globalCompositeOperation = 'multiply';  // Darken blend mode
    
    // Apply shadow transformation
    ctx.transform(
        1,      // Horizontal scale
        0,      // Horizontal skew
        -1/3,   // Vertical skew (diagonal projection)
        1/3,    // Vertical scale (compression)
        x,      // X translation
        y       // Y translation
    );
    
    // Draw darkened sprite
    ctx.filter = 'brightness(0.25)';  // 25% brightness (divide by 4)
    ctx.drawImage(spriteData, 0, 0);
    
    ctx.restore();
}
```

---

## ⚡ **Performance-Optimized Version**

```javascript
/**
 * Cached shadow rendering for better performance
 */
class CachedShadowRenderer {
    constructor() {
        this.shadowCache = new Map();
    }
    
    /**
     * Get or create cached shadow
     */
    getShadow(spriteId, frame) {
        const key = `${spriteId}_${frame}`;
        
        if (!this.shadowCache.has(key)) {
            const sprite = this.loadSprite(spriteId, frame);
            const shadow = this.createShadow(sprite);
            this.shadowCache.set(key, shadow);
        }
        
        return this.shadowCache.get(key);
    }
    
    /**
     * Pre-generate shadow for a sprite
     */
    createShadow(spriteData) {
        const canvas = document.createElement('canvas');
        const width = spriteData.width;
        const height = spriteData.height;
        
        // Shadow dimensions accounting for skew
        canvas.width = width + Math.floor(height / 3);
        canvas.height = Math.floor(height * 2 / 3);
        
        const ctx = canvas.getContext('2d');
        const shadowData = ctx.createImageData(canvas.width, canvas.height);
        
        // Process pixels (sample every 3rd row)
        for (let iy = 0; iy < height; iy += 3) {
            for (let ix = 0; ix < width; ix++) {
                const srcIdx = (iy * width + ix) * 4;
                
                if (spriteData.data[srcIdx + 3] === 0) continue;
                
                const shadowX = ix + Math.floor((iy - height) / 3);
                const shadowY = Math.floor((iy + height + height) / 3);
                
                if (shadowX >= 0 && shadowX < canvas.width && 
                    shadowY >= 0 && shadowY < canvas.height) {
                    
                    const dstIdx = (shadowY * canvas.width + shadowX) * 4;
                    
                    shadowData.data[dstIdx + 0] = spriteData.data[srcIdx + 0] >> 2;
                    shadowData.data[dstIdx + 1] = spriteData.data[srcIdx + 1] >> 2;
                    shadowData.data[dstIdx + 2] = spriteData.data[srcIdx + 2] >> 2;
                    shadowData.data[dstIdx + 3] = 128;
                }
            }
        }
        
        ctx.putImageData(shadowData, 0, 0);
        return canvas;
    }
    
    /**
     * Render cached shadow
     */
    render(ctx, spriteId, frame, x, y) {
        const shadow = this.getShadow(spriteId, frame);
        ctx.drawImage(shadow, x, y);
    }
    
    /**
     * Clear cache to free memory
     */
    clearCache() {
        this.shadowCache.clear();
    }
}
```

---

## 🎯 **Usage Example**

```javascript
// In your character rendering code

class CharacterRenderer {
    constructor() {
        this.shadowRenderer = new CachedShadowRenderer();
        this.detailLevel = 2; // 0=low, 1=medium, 2=high
    }
    
    render(ctx, character) {
        const { x, y, bodySprite, direction, frame } = character;
        
        // Skip shadows for certain entity types
        if (this.shouldSkipShadow(character.type)) {
            this.renderBody(ctx, bodySprite, direction, frame, x, y);
            return;
        }
        
        // Render shadow only in medium/high detail
        if (this.detailLevel > 0) {
            const spriteId = `${bodySprite}_${direction}`;
            this.shadowRenderer.render(ctx, spriteId, frame, x, y);
        }
        
        // Render character body on top
        this.renderBody(ctx, bodySprite, direction, frame, x, y);
    }
    
    shouldSkipShadow(entityType) {
        const noShadowTypes = [
            35,  // Energy Sphere
            91,  // Gate
            95,  // Willowisp
            96,  // Air Elemental
            97,  // Fire Elemental
            98,  // Earth Elemental
            99,  // Ice Elemental
        ];
        
        return noShadowTypes.includes(entityType);
    }
    
    renderBody(ctx, bodySprite, direction, frame, x, y) {
        // Your existing sprite rendering code
        const sprite = this.getSpriteFrame(bodySprite, direction, frame);
        ctx.drawImage(sprite, x, y);
    }
}
```

---

## 📊 **Shadow Transformation Math**

### **Position Calculation**

```javascript
// For each pixel at (ix, iy) in the sprite:

// Shadow X coordinate (diagonal skew to the left)
shadowX = ix + Math.floor((iy - height) / 3);
//        ↑    ↑
//        |    Moves left as we go down (creates diagonal)
//        Original X position

// Shadow Y coordinate (ground projection)
shadowY = Math.floor((iy + height + height) / 3);
//        ↑
//        Compresses sprite vertically (2x height / 3 = 2/3 scale)
```

### **Visual Explanation**

```
Original sprite row 0 (top):
  shadowY = (0 + 96 + 96) / 3 = 64  (below character)
  shadowX = 0 + (0 - 96) / 3 = -32  (to the left)

Original sprite row 90 (bottom):
  shadowY = (90 + 96 + 96) / 3 = 94  (further below)
  shadowX = 90 + (90 - 96) / 3 = 88  (almost same X)

Result: Diagonal shadow projecting down and to the left
```

---

## 🔧 **Configuration Options**

```javascript
const SHADOW_CONFIG = {
    // Performance
    SAMPLE_RATE: 3,           // Sample every 3rd row
    USE_CACHE: true,          // Cache pre-rendered shadows
    
    // Appearance
    DARKNESS: 0.25,           // 25% brightness (divide by 4)
    ALPHA: 0.5,               // 50% transparency
    
    // Projection
    DIAGONAL_SKEW: 1/3,       // Horizontal skew factor
    VERTICAL_COMPRESSION: 1/3, // Vertical compression
    
    // Quality
    DETAIL_LEVELS: {
        LOW: 0,     // No shadows
        MEDIUM: 1,  // Shadows enabled
        HIGH: 2,    // Shadows enabled
    },
    
    // Entity exclusions
    NO_SHADOW_TYPES: [35, 91, 95, 96, 97, 98, 99],
};
```

---

## 🎮 **Integration with Game Loop**

```javascript
class Game {
    renderEntities(ctx) {
        // Sort entities by Y position for proper layering
        const sorted = this.entities.sort((a, b) => a.y - b.y);
        
        for (const entity of sorted) {
            // 1. Render shadow FIRST
            if (this.detailLevel > 0 && !this.isFloatingEntity(entity)) {
                this.shadowRenderer.render(
                    ctx,
                    entity.getSpriteId(),
                    entity.getFrame(),
                    entity.x,
                    entity.y
                );
            }
            
            // 2. Render entity
            entity.render(ctx);
            
            // 3. Render equipment/effects on top
            entity.renderEquipment(ctx);
        }
    }
}
```

---

## ⚠️ **Important Notes**

### **Rendering Order**
```javascript
// CORRECT ORDER:
1. Shadow (darkened, projected sprite)
2. Character body
3. Equipment
4. Effects

// WRONG ORDER:
// ❌ Don't render shadow after character
// ❌ Don't render shadow with equipment
```

### **Performance Tips**

1. **Cache Shadows:** Pre-generate shadows for all frames
2. **Sample Rows:** Use every 3rd row (66% speedup)
3. **Skip in Low Detail:** Don't render shadows when `detailLevel === 0`
4. **Clip Near Edges:** Use simpler rendering for centered entities

### **Edge Cases**

```javascript
// Near screen edge - use clipping
if (x < 50) {
    this.renderShadowWithClipping(ctx, sprite, x, y);
} else {
    this.renderShadow(ctx, sprite, x, y);
}

// Floating entities - skip shadow
if (entity.isFloating || entity.type === EntityType.GATE) {
    // No shadow
    return;
}
```

---

## 🔗 **Related Documentation**

- **SHADOW_RENDERING_SYSTEM.md** - Complete C++ algorithm analysis
- **CharacterVisualization.js** - Current V2 character rendering
- **Sprite.cpp:636-802** - Original C++ implementation

---

## ✅ **Quick Checklist**

- [ ] Shadow renders **before** character sprite
- [ ] Shadow uses **same sprite frame** as character
- [ ] Shadow is **darkened** (25% brightness or divide by 4)
- [ ] Shadow is **projected diagonally** (skewed)
- [ ] Shadow **samples every 3rd row** for performance
- [ ] Shadow **skipped** for floating entities
- [ ] Shadow **disabled** in low detail mode
- [ ] Shadow **cached** for performance (optional)

---

**Date:** 2025-11-04  
**For:** V2 Client JavaScript/Canvas Implementation

