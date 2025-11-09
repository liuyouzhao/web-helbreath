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
        const texture = this.spriteManager.getTexture(spriteIndex);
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
        this.render(
            container,
            particle.spriteIndex,
            particle.x,
            particle.y,
            particle.frame,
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


