/**
 * EffectDrawer
 * Renders individual effect sprites
 */
class EffectDrawer {
    constructor() {
        this.spriteManager = window.EFFECTS_SPRITE_MANAGER;
    }
    render(container, spriteIndex, x, y, frame = 0, options = {}) {
        const {
            alpha = 1.0,
            scale = 1.0,
            rotation = 0,
            tint = 0xFFFFFF,
            blendMode = 'normal',
            zIndex = 0
        } = options;
        
        // Get sprite object to access frame textures
        const spriteObj = this.spriteManager.getSprite(spriteIndex);
        let texture;
        
        if (spriteObj && spriteObj.pixiFrameTextures && spriteObj.pixiFrameTextures.length > 0) {
            // Use frame-specific texture if available
            const spriteFrame = frame % spriteObj.pixiFrameTextures.length;
            texture = spriteObj.pixiFrameTextures[spriteFrame];
        } else {
            // Fallback to getTexture (for backward compatibility)
            texture = this.spriteManager.getTexture(spriteIndex);
        }
        
        if (!texture) return;
        const sprite = window.PIXI_SPRITE_POOL.get();
        if (!sprite) return;
        sprite.texture = texture;
        sprite.x = x;
        sprite.y = y;
        sprite.alpha = alpha;
        sprite.scale.set(scale, scale);
        sprite.rotation = rotation;
        sprite.tint = tint;
        sprite.blendMode = blendMode;
        sprite.zIndex = zIndex;
        sprite.visible = true;
        sprite.anchor.set(0.5, 0.5);
        container.addChild(sprite);
    }
    renderParticle(container, particle) {
        if (!particle.active) return;
        
        // Get sprite to determine frame count
        const spriteObj = this.spriteManager.getSprite(particle.spriteIndex);
        let frame = particle.frame;
        
        // If using custom frame sequence, frame is already set correctly (frameFrom to frameTo)
        // Otherwise, use modulo to cycle through all frames
        if (!particle.useCustomFrames && spriteObj && spriteObj.brushes && spriteObj.brushes.length > 0) {
            frame = particle.frame % spriteObj.brushes.length;
        }
        
        // Validate frame is within sprite's brush range
        if (spriteObj && spriteObj.brushes && frame >= spriteObj.brushes.length) {
            frame = spriteObj.brushes.length - 1;
        }
        
        this.render(
            container,
            particle.spriteIndex,
            particle.x,
            particle.y,
            frame,
            { alpha: particle.alpha, scale: particle.scale, rotation: particle.rotation, blendMode: 'add' }
        );
    }
}
if (typeof window !== 'undefined') {
    window.EffectDrawer = EffectDrawer;
    window.EffectRenderer = EffectDrawer;
    if (!window.EFFECT_DRAWER) {
        window.EFFECT_DRAWER = new EffectDrawer();
    }
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EffectDrawer;
    module.exports.EffectDrawer = EffectDrawer;
    module.exports.EffectRenderer = EffectDrawer;
}


