// Global singleton instances
const BODY_DRAWER = new BodyDrawer();
const EQUIPMENTS_DRAWER = new EquipmentsDrawer();

// Draw order tables (from Game.cpp)
const WEAPON_DRAW_ORDER = Object.freeze([0, 1, 0, 0, 0, 0, 0, 1, 1]);
const SHIELD_DRAW_ORDER = Object.freeze([0, 1, 0, 0, 0, 0, 0, 1, 1]);
const MANTLE_DRAW_ORDER = Object.freeze([0, 0, 0, 1, 1, 1, 0, 0]);

/**
 * CharacterDrawer for Helbreath Web Client
 */
class CharacterDrawer {
    constructor() {

        this.bodyRenderer = BODY_DRAWER;
        this.equipmentsRenderer = EQUIPMENTS_DRAWER;
        
        this.weaponDrawOrder = WEAPON_DRAW_ORDER;
        this.shieldDrawOrder = SHIELD_DRAW_ORDER;
        this.mantleDrawOrder = MANTLE_DRAW_ORDER;
    }
    
    update(deltaTime) {
        const bodyUpdate = this.bodyAnimation.update(deltaTime);
        const equipUpdate = this.equipmentsAnimation.update(deltaTime);
        
        return {
            currentFrame: this.bodyAnimation.getCurrentFrame(),
            cycleComplete: bodyUpdate.cycleComplete && equipUpdate.cycleComplete
        };
    }
    
    setMode(mode, appr2) {
        this.bodyAnimation.setMode(mode, appr2);
        this.equipmentsAnimation.setMode(mode, appr2);
    }
    
    render(mainContainer, shadowContainer, x, y, dynamicEntry, scale = 1.0, zIndex = 0) {
        const character = this._buildCharacterDescriptor(dynamicEntry);
        if (!character) {
            return false;
        }
        const bodyAnimation = dynamicEntry.boundAnimations && dynamicEntry.boundAnimations[0] || dynamicEntry.bodyAnimation;
        const equipmentsAnimation = dynamicEntry.boundAnimations && dynamicEntry.boundAnimations[1] || dynamicEntry.equipmentsAnimation;
        const pose = equipmentsAnimation && typeof equipmentsAnimation.currentPose === 'number'
            ? equipmentsAnimation.currentPose
            : 0;
        
        const zIdx = zIndex;
        
        if (this.mantleDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'mantle', equipmentsAnimation, zIdx);
        }
        if (this.weaponDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderWeaponAfterImage(mainContainer, x, y, character, equipmentsAnimation, zIdx);
            this.equipmentsRenderer.renderWeapon(mainContainer, x, y, character, equipmentsAnimation, zIdx);
        }
        if (this.shieldDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderShield(mainContainer, x, y, character, equipmentsAnimation, zIdx);
        }
        this.bodyRenderer.render(mainContainer, x, y, character, bodyAnimation, scale, zIdx);
        this.equipmentsRenderer.renderUnderwear(mainContainer, x, y, character, equipmentsAnimation, zIdx);
        this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'legs', equipmentsAnimation, zIdx);
        this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'shirt', equipmentsAnimation, zIdx);
        this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'boots', equipmentsAnimation, zIdx);
        this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'body', equipmentsAnimation, zIdx);
        if (this.weaponDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderWeaponAfterImage(mainContainer, x, y, character, equipmentsAnimation, zIdx);
            this.equipmentsRenderer.renderWeapon(mainContainer, x, y, character, equipmentsAnimation, zIdx);
        }
        if (this.shieldDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderShield(mainContainer, x, y, character, equipmentsAnimation, zIdx);
        }
        this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'helmet', equipmentsAnimation, zIdx);
        if (this.mantleDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderArmor(mainContainer, x, y, character, pose, 'mantle', equipmentsAnimation, zIdx);
        }
        
        return true;
    }
    
    _buildCharacterDescriptor(entry) {
        if (!entry) return null;
        const direction = Math.max(0, Math.min(
            entry.dir ?? entry.direction ?? 4,
            7
        ));
        return {
            gender: entry.gender === 'f' ? 'female' : entry.gender === 'm' ? 'male' : 'male',
            skin: entry.skin === 'w' ? 'white' : entry.skin === 'b' ? 'black' : entry.skin === 'y' ? 'yellow' : 'white',
            direction,
            appr1: entry.appr1 ?? 0,
            appr2: entry.appr2 ?? 0,
            appr3: entry.appr3 ?? 0,
            appr4: entry.appr4 ?? 0,
            apprColor: entry.apprColor ?? 0
        };
    }
}

if (typeof window !== 'undefined') {
    window.CharacterDrawer = CharacterDrawer;
    window.CharacterRenderer = CharacterDrawer;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterDrawer;
    module.exports.CharacterDrawer = CharacterDrawer;
    module.exports.CharacterRenderer = CharacterDrawer;
}
