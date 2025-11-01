/**
 * Character Info class for Helbreath Web Client
 * Ported from CharInfo.cpp
 */

class CharInfo {
    constructor(name) {
        this.name = name;
        this.mapName = '';
        this.x = 0;
        this.y = 0;
        this.dir = 0;
        
        // Stats
        this.level = 1;
        this.exp = 0;
        this.str = 10;
        this.vit = 10;
        this.dex = 10;
        this.int = 10;
        this.mag = 10;
        this.chr = 10;
        
        // Resources
        this.hp = 100;
        this.maxHP = 100;
        this.mp = 50;
        this.maxMP = 50;
        this.sp = 100;
        this.maxSP = 100;
        
        // Combat stats
        this.ac = 0;      // Armor Class
        this.thac0 = 0;   // To Hit Armor Class 0
        
        // Character appearance
        this.gender = 1;      // 1: Male, 2: Female
        this.skinColor = 0;
        this.hairStyle = 0;
        this.hairColor = 0;
        this.underwearColor = 0;
        
        // Equipment appearance
        this.appr1 = 0;
        this.appr2 = 0;
        this.appr3 = 0;
        this.appr4 = 0;
        
        // Status
        this.status = 0;
        this.action = ACTION_ID.STOP;
        this.isPoisoned = false;
        this.isParalyzed = false;
        
        // Guild
        this.guildName = '';
        this.guildRank = 0;
        
        // Misc
        this.gold = 0;
        this.contribution = 0;
        this.pkCount = 0;
        this.enemyKillCount = 0;
        this.charisma = 0;
    }
    
    /**
     * Update character position
     * @param {number} x 
     * @param {number} y 
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }
    
    /**
     * Set character direction
     * @param {number} dir 
     */
    setDirection(dir) {
        this.dir = dir;
    }
    
    /**
     * Set character action
     * @param {number} action 
     */
    setAction(action) {
        this.action = action;
    }
    
    /**
     * Add experience
     * @param {number} amount 
     */
    addExp(amount) {
        this.exp += amount;
        
        // Check for level up
        const requiredExp = this.getRequiredExp();
        if (this.exp >= requiredExp) {
            this.levelUp();
        }
    }
    
    /**
     * Get required experience for next level
     */
    getRequiredExp() {
        // Simple formula - can be adjusted
        return Math.floor(100 * Math.pow(1.1, this.level - 1));
    }
    
    /**
     * Level up
     */
    levelUp() {
        this.level++;
        this.exp = 0;
        
        // Increase stats
        this.maxHP += 10;
        this.maxMP += 5;
        this.maxSP += 5;
        
        // Restore HP/MP/SP
        this.hp = this.maxHP;
        this.mp = this.maxMP;
        this.sp = this.maxSP;
        
        HBUtils.log(`Level up! Now level ${this.level}`);
    }
    
    /**
     * Take damage
     * @param {number} amount 
     */
    takeDamage(amount) {
        this.hp = Math.max(0, this.hp - amount);
        
        if (this.hp <= 0) {
            this.action = ACTION_ID.DYING;
        }
    }
    
    /**
     * Heal
     * @param {number} amount 
     */
    heal(amount) {
        this.hp = Math.min(this.maxHP, this.hp + amount);
    }
    
    /**
     * Restore mana
     * @param {number} amount 
     */
    restoreMana(amount) {
        this.mp = Math.min(this.maxMP, this.mp + amount);
    }
    
    /**
     * Restore stamina
     * @param {number} amount 
     */
    restoreStamina(amount) {
        this.sp = Math.min(this.maxSP, this.sp + amount);
    }
    
    /**
     * Is character alive?
     */
    isAlive() {
        return this.hp > 0;
    }
    
    /**
     * Is character dead?
     */
    isDead() {
        return this.hp <= 0;
    }
    
    /**
     * Get character info as string
     */
    toString() {
        return `${this.name} Lv.${this.level} HP:${this.hp}/${this.maxHP} MP:${this.mp}/${this.maxMP}`;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharInfo;
}

