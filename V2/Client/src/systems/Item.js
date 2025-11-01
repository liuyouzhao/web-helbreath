/**
 * Item system for Helbreath Web Client
 * Ported from Item.cpp
 */

class Item {
    constructor(id, name, type, data = {}) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.count = data.count || 1;
        this.maxCount = data.maxCount || 1;
        this.weight = data.weight || 1;
        this.price = data.price || 0;
        this.sprite = data.sprite || null;
        this.spriteFrame = data.spriteFrame || 0;
        
        // Item attributes
        this.attributes = {
            attack: data.attack || 0,
            defense: data.defense || 0,
            magic: data.magic || 0,
            hitRate: data.hitRate || 0,
            durability: data.durability || 0,
            maxDurability: data.maxDurability || 0
        };
        
        // Item state
        this.isEquipped = false;
        this.isIdentified = data.isIdentified || true;
        this.isDroppable = data.isDroppable !== false;
        this.isTradeable = data.isTradeable !== false;
        this.slot = data.slot || -1;
    }
    
    /**
     * Can the item be stacked?
     */
    isStackable() {
        return this.maxCount > 1;
    }
    
    /**
     * Add to stack
     * @param {number} amount 
     */
    addToStack(amount) {
        if (!this.isStackable()) return 0;
        
        const canAdd = Math.min(amount, this.maxCount - this.count);
        this.count += canAdd;
        return canAdd;
    }
    
    /**
     * Remove from stack
     * @param {number} amount 
     */
    removeFromStack(amount) {
        const canRemove = Math.min(amount, this.count);
        this.count -= canRemove;
        return canRemove;
    }
    
    /**
     * Is the item depleted?
     */
    isDepleted() {
        return this.count <= 0 || this.attributes.durability <= 0;
    }
    
    /**
     * Get item description
     */
    getDescription() {
        let desc = `${this.name}\n`;
        desc += `Type: ${this.type}\n`;
        desc += `Weight: ${this.weight}\n`;
        
        if (this.attributes.attack > 0) desc += `Attack: +${this.attributes.attack}\n`;
        if (this.attributes.defense > 0) desc += `Defense: +${this.attributes.defense}\n`;
        if (this.attributes.magic > 0) desc += `Magic: +${this.attributes.magic}\n`;
        if (this.attributes.maxDurability > 0) {
            desc += `Durability: ${this.attributes.durability}/${this.attributes.maxDurability}\n`;
        }
        
        return desc;
    }
}

/**
 * Inventory Manager
 */
class InventoryManager {
    constructor(maxSlots = HB_CONSTANTS.MAX.ITEMS) {
        this.maxSlots = maxSlots;
        this.items = new Array(maxSlots).fill(null);
        this.gold = 0;
    }
    
    /**
     * Add item to inventory
     * @param {Item} item 
     */
    addItem(item) {
        // Try to stack with existing item
        if (item.isStackable()) {
            for (let i = 0; i < this.maxSlots; i++) {
                const existing = this.items[i];
                if (existing && existing.id === item.id && existing.count < existing.maxCount) {
                    const added = existing.addToStack(item.count);
                    item.count -= added;
                    if (item.count <= 0) {
                        return { success: true, slot: i };
                    }
                }
            }
        }
        
        // Find empty slot
        for (let i = 0; i < this.maxSlots; i++) {
            if (!this.items[i]) {
                this.items[i] = item;
                item.slot = i;
                return { success: true, slot: i };
            }
        }
        
        return { success: false, reason: 'Inventory full' };
    }
    
    /**
     * Remove item from inventory
     * @param {number} slot 
     * @param {number} count 
     */
    removeItem(slot, count = 1) {
        if (slot < 0 || slot >= this.maxSlots) {
            return { success: false, reason: 'Invalid slot' };
        }
        
        const item = this.items[slot];
        if (!item) {
            return { success: false, reason: 'Empty slot' };
        }
        
        if (item.isStackable()) {
            const removed = item.removeFromStack(count);
            if (item.count <= 0) {
                this.items[slot] = null;
            }
            return { success: true, removed, item };
        } else {
            this.items[slot] = null;
            return { success: true, removed: 1, item };
        }
    }
    
    /**
     * Get item at slot
     * @param {number} slot 
     */
    getItem(slot) {
        if (slot >= 0 && slot < this.maxSlots) {
            return this.items[slot];
        }
        return null;
    }
    
    /**
     * Move item from one slot to another
     * @param {number} fromSlot 
     * @param {number} toSlot 
     */
    moveItem(fromSlot, toSlot) {
        if (fromSlot < 0 || fromSlot >= this.maxSlots || 
            toSlot < 0 || toSlot >= this.maxSlots) {
            return { success: false, reason: 'Invalid slot' };
        }
        
        const fromItem = this.items[fromSlot];
        const toItem = this.items[toSlot];
        
        if (!fromItem) {
            return { success: false, reason: 'Source slot empty' };
        }
        
        // Try to stack
        if (toItem && toItem.id === fromItem.id && toItem.isStackable()) {
            const added = toItem.addToStack(fromItem.count);
            fromItem.count -= added;
            if (fromItem.count <= 0) {
                this.items[fromSlot] = null;
            }
        } else {
            // Swap items
            this.items[toSlot] = fromItem;
            this.items[fromSlot] = toItem;
            
            if (fromItem) fromItem.slot = toSlot;
            if (toItem) toItem.slot = fromSlot;
        }
        
        return { success: true };
    }
    
    /**
     * Get total weight
     */
    getTotalWeight() {
        let weight = 0;
        for (const item of this.items) {
            if (item) {
                weight += item.weight * item.count;
            }
        }
        return weight;
    }
    
    /**
     * Count items of type
     * @param {number} itemId 
     */
    countItem(itemId) {
        let count = 0;
        for (const item of this.items) {
            if (item && item.id === itemId) {
                count += item.count;
            }
        }
        return count;
    }
    
    /**
     * Clear inventory
     */
    clear() {
        this.items.fill(null);
        this.gold = 0;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Item, InventoryManager };
}

