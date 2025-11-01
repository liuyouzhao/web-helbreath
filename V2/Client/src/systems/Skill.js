/**
 * Skill system for Helbreath Web Client
 * Ported from Skill.cpp
 */

class Skill {
    constructor(id, name, type, data) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.level = data.level || 1;
        this.mastery = data.mastery || 0;
        this.maxMastery = data.maxMastery || 100;
        this.staminaCost = data.staminaCost || 0;
        this.cooldown = data.cooldown || 0;
        this.lastUseTime = 0;
    }
    
    /**
     * Check if skill can be used
     * @param {number} currentStamina 
     * @param {number} currentTime 
     */
    canUse(currentStamina, currentTime) {
        if (currentStamina < this.staminaCost) {
            return { canUse: false, reason: 'Insufficient stamina' };
        }
        
        if (currentTime - this.lastUseTime < this.cooldown) {
            return { canUse: false, reason: 'On cooldown' };
        }
        
        return { canUse: true };
    }
    
    /**
     * Use the skill
     * @param {Object} user 
     */
    use(user) {
        const currentTime = HBUtils.getTime();
        const check = this.canUse(user.sp, currentTime);
        
        if (!check.canUse) {
            return { success: false, reason: check.reason };
        }
        
        // Deduct stamina
        user.sp -= this.staminaCost;
        this.lastUseTime = currentTime;
        
        return {
            success: true,
            type: this.type,
            level: this.level,
            mastery: this.mastery
        };
    }
    
    /**
     * Increase mastery
     * @param {number} amount 
     */
    increaseMastery(amount) {
        const oldMastery = this.mastery;
        this.mastery = Math.min(this.maxMastery, this.mastery + amount);
        
        // Check for level up
        if (Math.floor(this.mastery / 20) > Math.floor(oldMastery / 20)) {
            this.level = Math.min(5, this.level + 1);
            return true; // Leveled up
        }
        
        return false;
    }
}

/**
 * Skill Manager
 */
class SkillManager {
    constructor() {
        this.skillList = new Map();
        this.learnedSkills = new Map();
    }
    
    /**
     * Load skill configuration
     * @param {string} url 
     */
    async loadSkillConfig(url) {
        HBUtils.log(`Loading skill config: ${url}`);
        
        try {
            const response = await fetch(url);
            const text = await response.text();
            this.parseSkillConfig(text);
            
            HBUtils.log(`Loaded ${this.skillList.size} skills`);
        } catch (error) {
            HBUtils.log(`Failed to load skill config: ${error.message}`, 'error');
            // Use default skills
            this.loadDefaultSkills();
        }
    }
    
    /**
     * Parse skill configuration (from SKILLCFG.TXT format)
     * Format: skill = ID  Name  Cost  Visible
     * @param {string} data 
     */
    parseSkillConfig(data) {
        const lines = data.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        
        for (const line of lines) {
            if (line.startsWith('//') || !line.includes('skill')) continue;
            
            // Parse format: skill = 0  Mining  0 1
            const parts = line.split(/\s+/);
            if (parts.length < 4 || parts[0] !== 'skill') continue;
            
            const id = parseInt(parts[2]);
            const name = parts[3];
            const cost = parseInt(parts[4]) || 0;
            const visible = parseInt(parts[5]) || 0;
            
            const skillData = {
                staminaCost: cost,
                cooldown: cost * 1000,
                maxMastery: 100,
                visible: visible
            };
            
            const skill = new Skill(id, name, 'general', skillData);
            this.skillList.set(id, skill);
        }
        
        HBUtils.log(`Parsed ${this.skillList.size} skills from config`);
    }
    
    /**
     * Load default skills
     */
    loadDefaultSkills() {
        const defaultSkills = [
            { id: 1, name: 'Sword Mastery', type: 'weapon', staminaCost: 0, maxMastery: 100 },
            { id: 2, name: 'Axe Mastery', type: 'weapon', staminaCost: 0, maxMastery: 100 },
            { id: 3, name: 'Bow Mastery', type: 'weapon', staminaCost: 0, maxMastery: 100 },
            { id: 4, name: 'Fencing', type: 'combat', staminaCost: 5, cooldown: 2000 },
            { id: 5, name: 'Power Strike', type: 'combat', staminaCost: 10, cooldown: 3000 },
            { id: 6, name: 'Meditation', type: 'utility', staminaCost: 0, cooldown: 60000 },
            { id: 7, name: 'Repair', type: 'utility', staminaCost: 10, cooldown: 5000 },
            { id: 8, name: 'Cooking', type: 'crafting', staminaCost: 5, cooldown: 1000 }
        ];
        
        for (const data of defaultSkills) {
            const skill = new Skill(data.id, data.name, data.type, data);
            this.skillList.set(data.id, skill);
        }
    }
    
    /**
     * Learn a skill
     * @param {number} skillId 
     */
    learnSkill(skillId) {
        const skill = this.skillList.get(skillId);
        if (skill) {
            this.learnedSkills.set(skillId, skill);
            HBUtils.log(`Learned skill: ${skill.name}`);
            return true;
        }
        return false;
    }
    
    /**
     * Get skill by ID
     * @param {number} skillId 
     */
    getSkill(skillId) {
        return this.skillList.get(skillId);
    }
    
    /**
     * Get learned skills
     */
    getLearnedSkills() {
        return Array.from(this.learnedSkills.values());
    }
    
    /**
     * Use skill
     * @param {number} skillId 
     * @param {Object} user 
     */
    useSkill(skillId, user) {
        const skill = this.learnedSkills.get(skillId);
        if (!skill) {
            return { success: false, reason: 'Skill not learned' };
        }
        
        return skill.use(user);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Skill, SkillManager };
}

