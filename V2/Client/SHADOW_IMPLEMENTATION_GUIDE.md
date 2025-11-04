# 🌑 Shadow Implementation Guide for V2 Client

## 🎯 Quick Reference

**How to implement character/entity shadows in PixiJS**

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

## 💻 **PixiJS Implementation**

### **Method 1: Filter-Based Shadow (Easiest)**

```javascript
import * as PIXI from 'pixi.js';

/**
 * Simple shadow using PixiJS filters and transforms
 * Best for quick implementation, good performance
 */
class SimpleShadowRenderer {
    /**
     * Creates a shadow sprite from a character sprite
     * @param {PIXI.Sprite} characterSprite - Source sprite
     * @returns {PIXI.Sprite} Shadow sprite
     */
    createShadow(characterSprite) {
        // Clone the sprite texture
        const shadowSprite = new PIXI.Sprite(characterSprite.texture);
        
        // Apply shadow transform (diagonal skew + compression)
        const matrix = new PIXI.Matrix();
        matrix.a = 1;           // Horizontal scale
        matrix.b = 0;           // Horizontal skew
        matrix.c = -1/3;        // Vertical skew (diagonal projection)
        matrix.d = 1/3;         // Vertical scale (compression)
        shadowSprite.transform.setFromMatrix(matrix);
        
        // Make shadow pure BLACK (not colored) - tint does this automatically
        shadowSprite.tint = 0x000000;  // Pure black (removes all color)
        
        // Make shadow semi-transparent (so you can see ground through it)
        shadowSprite.alpha = 0.5;
        
        // Position below character
        shadowSprite.position.set(0, 0);
        
        return shadowSprite;
    }
}
```

---

## 🎨 **Method 2: Pixel-Based Shadow (Most Accurate)**

```javascript
/**
 * Accurate shadow using pixel manipulation
 * Matches original C++ algorithm exactly
 */
class PixelPerfectShadowRenderer {
    constructor(app) {
        this.app = app;
    }
    
    /**
     * Creates shadow texture from sprite
     * @param {PIXI.Texture} texture - Source sprite texture
     * @returns {PIXI.Texture} Shadow texture
     */
    createShadowTexture(texture) {
        // Extract pixels from source texture
        const sprite = new PIXI.Sprite(texture);
        const renderTexture = PIXI.RenderTexture.create({
            width: texture.width,
            height: texture.height
        });
        this.app.renderer.render(sprite, { renderTexture });
        
        // Get pixel data
        const canvas = this.app.renderer.extract.canvas(renderTexture);
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Create shadow canvas with proper dimensions
        const width = imageData.width;
        const height = imageData.height;
        const shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = width + Math.floor(height / 3);
        shadowCanvas.height = Math.floor(height * 2 / 3);
        const shadowCtx = shadowCanvas.getContext('2d');
        const shadowData = shadowCtx.createImageData(shadowCanvas.width, shadowCanvas.height);
        
        // Process pixels (sample every 3rd row like C++ code)
        for (let iy = 0; iy < height; iy += 3) {
            for (let ix = 0; ix < width; ix++) {
                const srcIdx = (iy * width + ix) * 4;
                
                // Skip transparent pixels
                if (imageData.data[srcIdx + 3] === 0) continue;
                
                // Calculate shadow position (same as C++ algorithm)
                const shadowX = ix + Math.floor((iy - height) / 3);
                const shadowY = Math.floor((iy + height + height) / 3);
                
                if (shadowX < 0 || shadowX >= shadowCanvas.width) continue;
                if (shadowY < 0 || shadowY >= shadowCanvas.height) continue;
                
                const dstIdx = (shadowY * shadowCanvas.width + shadowX) * 4;
                
                // Make shadow BLACK (not colored) - use alpha for intensity
                shadowData.data[dstIdx + 0] = 0;    // R = 0 (black)
                shadowData.data[dstIdx + 1] = 0;    // G = 0 (black)
                shadowData.data[dstIdx + 2] = 0;    // B = 0 (black)
                shadowData.data[dstIdx + 3] = 128;  // Semi-transparent (50% alpha)
            }
        }
        
        // Put shadow data to canvas
        shadowCtx.putImageData(shadowData, 0, 0);
        
        // Convert canvas to PixiJS texture
        return PIXI.Texture.from(shadowCanvas);
    }
    
    /**
     * Creates a shadow sprite
     */
    createShadow(characterSprite) {
        const shadowTexture = this.createShadowTexture(characterSprite.texture);
        const shadowSprite = new PIXI.Sprite(shadowTexture);
        return shadowSprite;
    }
}
```

---

## ⚡ **Method 3: Cached Shadow System (Best Performance)**

```javascript
/**
 * High-performance cached shadow system
 * Pre-generates shadows and reuses them
 */
class CachedShadowRenderer {
    constructor(app) {
        this.app = app;
        this.shadowCache = new Map();
        this.pixelRenderer = new PixelPerfectShadowRenderer(app);
    }
    
    /**
     * Get or create cached shadow texture
     * @param {string} spriteId - Unique sprite identifier
     * @param {PIXI.Texture} texture - Source texture
     * @returns {PIXI.Texture} Cached shadow texture
     */
    getShadowTexture(spriteId, texture) {
        if (!this.shadowCache.has(spriteId)) {
            const shadowTexture = this.pixelRenderer.createShadowTexture(texture);
            this.shadowCache.set(spriteId, shadowTexture);
        }
        return this.shadowCache.get(spriteId);
    }
    
    /**
     * Creates a shadow sprite using cache
     */
    createShadow(spriteId, characterSprite) {
        const shadowTexture = this.getShadowTexture(spriteId, characterSprite.texture);
        return new PIXI.Sprite(shadowTexture);
    }
    
    /**
     * Clear cache to free memory
     */
    clearCache() {
        for (const texture of this.shadowCache.values()) {
            texture.destroy(true);
        }
        this.shadowCache.clear();
    }
    
    /**
     * Pre-load shadows for all frames
     */
    preloadShadows(spriteSheet, frameIds) {
        for (const frameId of frameIds) {
            const texture = spriteSheet.textures[frameId];
            if (texture) {
                this.getShadowTexture(frameId, texture);
            }
        }
    }
}
```

---

## 🎯 **Usage Example with PixiJS**

```javascript
import * as PIXI from 'pixi.js';

/**
 * Character renderer with shadow support
 */
class CharacterRenderer {
    constructor(app, detailLevel = 2) {
        this.app = app;
        this.shadowRenderer = new CachedShadowRenderer(app);
        this.detailLevel = detailLevel; // 0=low, 1=medium, 2=high
    }
    
    /**
     * Creates a character container with shadow
     * @param {object} character - Character data
     * @returns {PIXI.Container} Container with shadow and character sprites
     */
    createCharacter(character) {
        const { bodySprite, direction, frame, type } = character;
        
        // Create container to hold both shadow and character
        const container = new PIXI.Container();
        
        // Skip shadows for certain entity types or low detail
        if (this.detailLevel > 0 && !this.shouldSkipShadow(type)) {
            // Create shadow sprite
            const spriteId = `${bodySprite}_${direction}_${frame}`;
            const characterSprite = this.getCharacterSprite(bodySprite, direction, frame);
            const shadowSprite = this.shadowRenderer.createShadow(spriteId, characterSprite);
            
            // Add shadow to container FIRST (so it renders below character)
            container.addChild(shadowSprite);
        }
        
        // Add character sprite on top
        const characterSprite = this.getCharacterSprite(bodySprite, direction, frame);
        container.addChild(characterSprite);
        
        return container;
    }
    
    /**
     * Update character sprite (e.g., animation frame change)
     */
    updateCharacter(container, character) {
        // Remove old sprites
        container.removeChildren();
        
        // Re-create with new frame
        const newContainer = this.createCharacter(character);
        container.addChild(...newContainer.children);
    }
    
    /**
     * Check if entity should have no shadow
     */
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
    
    /**
     * Get character sprite from spritesheet
     */
    getCharacterSprite(bodySprite, direction, frame) {
        const texture = this.app.loader.resources[bodySprite]
            .textures[`${direction}_${frame}`];
        return new PIXI.Sprite(texture);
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

## 🎮 **Integration with PixiJS Game Loop**

```javascript
import * as PIXI from 'pixi.js';

/**
 * Game class with shadow-enabled entity rendering
 */
class Game {
    constructor() {
        this.app = new PIXI.Application({
            width: 800,
            height: 600,
            backgroundColor: 0x000000
        });
        
        this.characterRenderer = new CharacterRenderer(this.app, 2);
        this.entities = new Map();
        this.stage = new PIXI.Container();
        this.app.stage.addChild(this.stage);
    }
    
    /**
     * Add entity to game
     */
    addEntity(id, entityData) {
        const container = this.characterRenderer.createCharacter(entityData);
        container.position.set(entityData.x, entityData.y);
        container.zIndex = entityData.y; // Sort by Y position
        
        this.entities.set(id, container);
        this.stage.addChild(container);
    }
    
    /**
     * Update entity position/frame
     */
    updateEntity(id, entityData) {
        const container = this.entities.get(id);
        if (!container) return;
        
        // Update position
        container.position.set(entityData.x, entityData.y);
        container.zIndex = entityData.y;
        
        // Update sprite/shadow if frame changed
        this.characterRenderer.updateCharacter(container, entityData);
    }
    
    /**
     * Remove entity
     */
    removeEntity(id) {
        const container = this.entities.get(id);
        if (container) {
            this.stage.removeChild(container);
            container.destroy({ children: true });
            this.entities.delete(id);
        }
    }
    
    /**
     * Game loop
     */
    update(delta) {
        // Sort entities by Y position for proper layering
        this.stage.sortChildren();
        
        // Update entities
        for (const [id, container] of this.entities) {
            // Entity update logic here
        }
    }
}
```

---

## ⚠️ **Important Notes**

### **Rendering Order in PixiJS Container**

```javascript
// CORRECT ORDER (add to container in this order):
const container = new PIXI.Container();

// 1. Shadow (renders first, appears behind)
container.addChild(shadowSprite);

// 2. Character body
container.addChild(characterSprite);

// 3. Equipment (if any)
container.addChild(equipmentSprite);

// 4. Effects (if any)
container.addChild(effectSprite);

// PixiJS renders children in order they're added
```

### **Performance Tips for PixiJS**

1. **Use Texture Cache:** Pre-generate all shadow textures on load
   ```javascript
   // On game start
   shadowRenderer.preloadShadows(spriteSheet, allFrameIds);
   ```

2. **Use Sprite Pools:** Reuse shadow sprites instead of creating new ones
   ```javascript
   const shadowPool = [];
   function getShadowSprite() {
       return shadowPool.pop() || new PIXI.Sprite();
   }
   ```

3. **Skip in Low Detail:** Don't create shadows when `detailLevel === 0`
   ```javascript
   if (this.detailLevel === 0) {
       return characterSprite; // No container, no shadow
   }
   ```

4. **Use RenderTexture for Static Shadows:** For non-animated entities
   ```javascript
   const staticShadow = PIXI.RenderTexture.create({ width, height });
   app.renderer.render(shadowSprite, { renderTexture: staticShadow });
   ```

### **Edge Cases in PixiJS**

```javascript
// Clipping for entities near screen edge
if (x < 50) {
    const mask = new PIXI.Graphics();
    mask.beginFill(0xffffff);
    mask.drawRect(0, 0, width, height);
    mask.endFill();
    shadowSprite.mask = mask;
}

// Floating entities - skip shadow
if (entity.isFloating || entity.type === EntityType.GATE) {
    return characterSprite; // Return sprite without container/shadow
}

// Destroy shadows properly
container.destroy({
    children: true,  // Destroy all children
    texture: false,  // Keep texture (in cache)
    baseTexture: false
});
```

---

## 🔗 **Related Documentation**

- **SHADOW_RENDERING_SYSTEM.md** - Complete C++ algorithm analysis
- **CharacterVisualization.js** - Current V2 character rendering
- **Sprite.cpp:636-802** - Original C++ implementation
- [PixiJS Documentation](https://pixijs.com/docs) - Official PixiJS docs
- [PixiJS Filters](https://pixijs.com/guides/components/filters) - For filter-based shadow method

---

## ✅ **Quick Checklist for PixiJS**

- [ ] Shadow sprite added to container **before** character sprite
- [ ] Shadow uses **same texture frame** as character
- [ ] Shadow is **darkened** (25% brightness or divide by 4)
- [ ] Shadow is **projected diagonally** (skewed via matrix or pixel manipulation)
- [ ] Shadow **samples every 3rd row** for performance (pixel method)
- [ ] Shadow **skipped** for floating entities
- [ ] Shadow **disabled** in low detail mode
- [ ] Shadow **cached** using texture cache for performance
- [ ] Shadow textures **properly destroyed** when no longer needed

---

## 🎨 **Three Implementation Options Summary**

| Method | Performance | Accuracy | Complexity | When to Use |
|--------|-------------|----------|------------|-------------|
| **Filter-Based** | ⭐⭐⭐ Fast | ⭐⭐ Good | ⭐ Easy | Quick prototyping, good enough quality |
| **Pixel-Based** | ⭐⭐ Medium | ⭐⭐⭐ Perfect | ⭐⭐⭐ Complex | Exact match to original, best quality |
| **Cached** | ⭐⭐⭐ Fastest | ⭐⭐⭐ Perfect | ⭐⭐ Medium | Production use, many entities |

**Recommended:** Start with **Filter-Based** for prototyping, then upgrade to **Cached Pixel-Based** for production.

---

**Date:** 2025-11-04  
**Engine:** PixiJS  
**For:** V2 Client PixiJS Implementation

