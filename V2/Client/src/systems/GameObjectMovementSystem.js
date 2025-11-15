/**
 * GameObjectMovementSystem
 * 处理所有类型游戏对象的运动更新
 * 包括角色对象(CharacterObject)、特效对象(EffectObject)等的平滑移动
 */
class GameObjectMovementSystem {
    constructor(options = {}) {
        this.options = options;
        this.gridWidth = options.gridWidth || 32;
        this.gridHeight = options.gridHeight || 32;
    }

    /**
     * 更新角色对象的运动
     * @param {CharacterObject} obj - 角色对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateCharacterMovement(obj, frameTime) {
        if (!obj) return;

        // 平滑处理
        if (obj.oldX == obj.x && obj.oldY == obj.y && obj.speed > 0) {
            // 位置没变，继续平滑移动
            this._updateOfflinePosition(obj, frameTime);
        } else {
            // 位置改变了，平滑过渡到新的 grid center
            const gridCenterX = (obj.x + 0.5) * this.gridWidth;
            const gridCenterY = (obj.y + 0.5) * this.gridHeight;
            
            // 如果 offlineX/offlineY 还没有初始化，直接设置
            if (typeof obj.offlineX !== 'number' || typeof obj.offlineY !== 'number') {
                obj.offlineX = gridCenterX;
                obj.offlineY = gridCenterY;
            } else {
                // 平滑过渡到新位置，避免跳跃
                // 使用距离平方避免 Math.sqrt 计算
                const dx = gridCenterX - obj.offlineX;
                const dy = gridCenterY - obj.offlineY;
                const distanceSq = dx * dx + dy * dy;
                
                // 如果距离很小（使用平方比较），直接设置（避免无限接近）
                if (distanceSq < 0.25) { // 0.5^2 = 0.25
                    obj.offlineX = gridCenterX;
                    obj.offlineY = gridCenterY;
                } else {
                    // 使用固定插值速度，避免复杂计算
                    const alpha = Math.min(1.0, 0.3 * (frameTime / 16.67)); // 固定插值速度，归一化到60fps
                    
                    obj.offlineX += dx * alpha;
                    obj.offlineY += dy * alpha;
                }
            }
            
            obj.oldX = obj.x;
            obj.oldY = obj.y;
        }
    }

    /**
     * 更新离线位置（当位置不变但速度>0时继续移动）
     * @param {CharacterObject} obj - 角色对象
     * @param {number} frameTime - 帧时间（毫秒）
     * @private
     */
    _updateOfflinePosition(obj, frameTime) {
        if (!obj || typeof obj.speed !== 'number' || obj.speed <= 0) {
            return;
        }

        // Speed is in grids per second, multiply by grid size to get pixels per second
        // frameTime is in milliseconds, convert to seconds: frameTime / 1000
        const pixelsPerSecond = obj.speed * this.gridWidth;
        const pixelsPerMS = pixelsPerSecond / 1000;
        const distance = pixelsPerMS * frameTime;

        // For diagonal movements, use sqrt(2) multiplier
        const diagDistance = distance * 1; // Approximately distance * 1.414

        let dx = 0;
        let dy = 0;

        // Direction mapping (0-7):
        // 0: UP, 1: UP-RIGHT, 2: RIGHT, 3: DOWN-RIGHT
        // 4: DOWN, 5: DOWN-LEFT, 6: LEFT, 7: UP-LEFT
        const dir = (obj.direction | 0) & 7;

        switch (dir) {
            case 0: // UP
                dy = -distance;
                break;
            case 1: // UP-RIGHT
                dx = diagDistance;
                dy = -diagDistance;
                break;
            case 2: // RIGHT
                dx = distance;
                break;
            case 3: // DOWN-RIGHT
                dx = diagDistance;
                dy = diagDistance;
                break;
            case 4: // DOWN
                dy = distance;
                break;
            case 5: // DOWN-LEFT
                dx = -diagDistance;
                dy = diagDistance;
                break;
            case 6: // LEFT
                dx = -distance;
                break;
            case 7: // UP-LEFT
                dx = -diagDistance;
                dy = -diagDistance;
                break;
        }

        obj.offlineX += dx;
        obj.offlineY += dy;
    }

    /**
     * 更新特效对象的运动（预留）
     * @param {EffectObject} obj - 特效对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateEffectMovement(obj, frameTime) {
        // Reserved for future effect object movement
    }

    /**
     * 更新静态对象的运动（预留）
     * @param {StaticObject} obj - 静态对象
     * @param {number} frameTime - 帧时间（毫秒）
     */
    updateStaticMovement(obj, frameTime) {
        // Reserved for future static object movement
    }
}

if (typeof window !== 'undefined') {
    window.GameObjectMovementSystem = GameObjectMovementSystem;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameObjectMovementSystem;
}

