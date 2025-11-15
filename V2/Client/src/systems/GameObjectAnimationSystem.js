/**
 * GameObjectAnimationSystem
 * 处理所有类型游戏对象的动画帧更新
 * 包括角色对象(CharacterObject)、特效对象(EffectObject)等的动画更新
 */
class GameObjectAnimationSystem {
    constructor() {
    }

    /**
     * 更新角色对象的动画
     * @param {CharacterObject} obj - 角色对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateCharacterAnimation(obj, frameTime) {
        if (!obj || !Array.isArray(obj.boundAnimations)) return;
        
        for (let idx = 0; idx < obj.boundAnimations.length; idx++) {
            const anim = obj.boundAnimations[idx];
            if (anim && typeof anim.update === 'function') {
                anim.update(frameTime);
            }
        }
    }

    /**
     * 更新特效对象的动画（预留）
     * @param {EffectObject} obj - 特效对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateEffectAnimation(obj, frameTime) {
        // Reserved for future effect object animation
    }

    /**
     * 更新静态对象的动画（预留）
     * @param {StaticObject} obj - 静态对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateStaticAnimation(obj, frameTime) {
        // Reserved for future static object animation
    }
}

if (typeof window !== 'undefined') {
    window.GameObjectAnimationSystem = GameObjectAnimationSystem;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameObjectAnimationSystem;
}

