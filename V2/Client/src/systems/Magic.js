/**
 * Magic system for Helbreath Web Client
 * Ported from Magic.cpp
 */

class Magic {
    constructor(id, name, type, data) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.manaCost = data.manaCost || 0;
        this.level = data.level || 1;
        this.mastery = data.mastery || 0;
        this.damage = data.damage || 0;
        this.range = data.range || 1;
        this.areaOfEffect = data.areaOfEffect || 0;
        this.castTime = data.castTime || 1000;
        this.cooldown = data.cooldown || 0;
        this.effects = data.effects || [];
        this.lastCastTime = 0;
    }
    
    /**
     * Check if magic can be cast
     * @param {number} currentMana 
     * @param {number} currentTime 
     */
    canCast(currentMana, currentTime) {
        if (currentMana < this.manaCost) {
            return { canCast: false, reason: 'Insufficient mana' };
        }
        
        if (currentTime - this.lastCastTime < this.cooldown) {
            return { canCast: false, reason: 'On cooldown' };
        }
        
        return { canCast: true };
    }
    
    /**
     * Cast the magic
     * @param {Object} caster 
     * @param {number} targetX 
     * @param {number} targetY 
     * @param {Object} target 
     */
    cast(caster, targetX, targetY, target = null) {
        const currentTime = HBUtils.getTime();
        const check = this.canCast(caster.mp, currentTime);
        
        if (!check.canCast) {
            return { success: false, reason: check.reason };
        }
        
        // Deduct mana
        caster.mp -= this.manaCost;
        this.lastCastTime = currentTime;
        
        // Apply effects based on magic type
        const result = {
            success: true,
            type: this.type,
            damage: this.calculateDamage(caster),
            effects: []
        };
        
        // Add visual effects
        result.effects.push({
            type: this.type,
            x: targetX,
            y: targetY
        });
        
        return result;
    }
    
    /**
     * Calculate magic damage
     * @param {Object} caster 
     */
    calculateDamage(caster) {
        const baseDamage = this.damage;
        const magicBonus = caster.mag ? caster.mag * 0.5 : 0;
        const masteryBonus = this.mastery * 0.1;
        
        return Math.floor(baseDamage * (1 + masteryBonus) + magicBonus);
    }
    
    /**
     * Increase mastery
     * @param {number} amount 
     */
    increaseMastery(amount) {
        this.mastery = Math.min(100, this.mastery + amount);
    }
}

/**
 * Magic Manager
 */
class MagicManager {
    constructor() {
        this.magicList = new Map();
        this.learnedMagic = new Map();
    }
    
    /**
     * Load magic configuration
     * @param {string} url 
     */
    async loadMagicConfig(url) {
        HBUtils.log(`Loading magic config: ${url}`);
        
        try {
            const response = await fetch(url);
            const text = await response.text();
            this.parseMagicConfig(text);
            
            HBUtils.log(`Loaded ${this.magicList.size} magic spells`);
        } catch (error) {
            HBUtils.log(`Failed to load magic config: ${error.message}`, 'error');
            // Use default magic list
            this.loadDefaultMagic();
        }
    }
    
    /**
     * Parse magic configuration (from MAGICCFG.TXT format)
     * Format: magic = ID  Name  ManaCost  ReqInt  Cost  OnMenu
     * @param {string} data 
     */
    parseMagicConfig(data) {
        const lines = data.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        
        for (const line of lines) {
            if (line.startsWith('//') || !line.includes('magic')) continue;
            
            // Parse format: magic = 0  Magic-Missile  8  18  100  4 5 6  1
            const parts = line.split(/\s+/);
            if (parts.length < 5 || parts[0] !== 'magic') continue;
            
            const id = parseInt(parts[2]);
            const name = parts[3];
            const manaCost = parseInt(parts[4]) || 0;
            const reqInt = parseInt(parts[5]) || 0;
            const cost = parseInt(parts[6]) || 0;
            
            const magicData = {
                manaCost: manaCost,
                level: 1,
                requiredInt: reqInt,
                cost: cost,
                damage: manaCost * 2, // Estimate damage from mana cost
                range: 5,
                areaOfEffect: 0,
                castTime: 1000,
                cooldown: manaCost * 100
            };
            
            const magic = new Magic(id, name, 'spell', magicData);
            this.magicList.set(id, magic);
        }
        
        HBUtils.log(`Parsed ${this.magicList.size} magic spells from config`);
    }
    
    /**
     * Load default magic spells
     */
    loadDefaultMagic() {
        const defaultMagic = [
            { id: 1, name: 'Magic Missile', type: 'offensive', manaCost: 5, damage: 10, range: 5 },
            { id: 2, name: 'Fireball', type: 'offensive', manaCost: 15, damage: 30, range: 6, areaOfEffect: 2 },
            { id: 3, name: 'Heal', type: 'healing', manaCost: 10, damage: 20, range: 1 },
            { id: 4, name: 'Lightning Bolt', type: 'offensive', manaCost: 20, damage: 40, range: 8 },
            { id: 5, name: 'Shield', type: 'defensive', manaCost: 8, range: 0 },
            { id: 6, name: 'Teleport', type: 'utility', manaCost: 25, range: 10 }
        ];
        
        for (const data of defaultMagic) {
            const magic = new Magic(data.id, data.name, data.type, data);
            this.magicList.set(data.id, magic);
        }
    }
    
    /**
     * Learn a magic spell
     * @param {number} magicId 
     */
    learnMagic(magicId) {
        const magic = this.magicList.get(magicId);
        if (magic) {
            this.learnedMagic.set(magicId, magic);
            HBUtils.log(`Learned magic: ${magic.name}`);
            return true;
        }
        return false;
    }
    
    /**
     * Get magic by ID
     * @param {number} magicId 
     */
    getMagic(magicId) {
        return this.magicList.get(magicId);
    }
    
    /**
     * Get learned magic
     */
    getLearnedMagic() {
        return Array.from(this.learnedMagic.values());
    }
    
    /**
     * Cast magic
     * @param {number} magicId 
     * @param {Object} caster 
     * @param {number} targetX 
     * @param {number} targetY 
     * @param {Object} target 
     */
    castMagic(magicId, caster, targetX, targetY, target = null) {
        const magic = this.learnedMagic.get(magicId);
        if (!magic) {
            return { success: false, reason: 'Magic not learned' };
        }
        
        return magic.cast(caster, targetX, targetY, target);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Magic, MagicManager };
}

