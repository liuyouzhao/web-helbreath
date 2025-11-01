/**
 * CharacterRenderer for Helbreath Web Client
 * Handles complete character rendering including body and equipment
 * Direct port from Sources/Client/Game.cpp lines 8550-8887
 */

class CharacterRenderer {
    constructor() {
        this.pakLoader = new PakLoader();
        this.equipmentRenderer = new EquipmentRenderer();
    }
    
    /**
     * Load all body sprites for a character (8 directions)
     * C++ code: m_pSprite[iBodyIndex + (dir-1)] for dir=1-8
     * @param {Character} character
     * @returns {Promise<void>}
     */
    async loadBodySprites(character) {
        const spriteId = character.getBodySpriteId();
        const pakInfo = SPRITE_MAPPING.getCharacterPakInfo(spriteId);
        
        if (!pakInfo) {
            throw new Error(`No PAK mapping for sprite ID ${spriteId}`);
        }
        
        const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
        const pak = await this.pakLoader.loadPakFile(pakPath);
        
        console.log(`Loading body sprites from ${pakInfo.pakName} starting at index ${pakInfo.pakIndex}`);
        
        // Load all 8 direction sprites
        // C++: m_pSprite[iBodyIndex + (dir-1)] for dir=1-8
        // JS: bodySprites[dir] for dir=0-7
        for (let dir = 0; dir < 8; dir++) {
            const spriteIndex = pakInfo.pakIndex + dir;
            
            try {
                if (spriteIndex >= pak.directory.length) {
                    console.error(`Direction ${dir}: spriteIndex ${spriteIndex} >= directory length`);
                    continue;
                }
                
                const dirEntry = pak.directory[spriteIndex];
                if (!dirEntry || dirEntry.blockStart === 0) {
                    console.error(`Direction ${dir}: Invalid entry at index ${spriteIndex}`);
                    continue;
                }
                
                const imageData = await pak.loadImage(spriteIndex);
                character.bodySprites[dir] = new Sprite(imageData, pakInfo.pakName);
                
            } catch (error) {
                console.error(`Failed to load direction ${dir}:`, error.message);
            }
        }
        
        const loadedCount = character.bodySprites.filter(s => s !== null).length;
        console.log(`✅ Body sprites loaded: ${loadedCount}/8 directions`);
    }
    
    /**
     * Load all equipment sprites for a character
     * @param {Character} character
     * @returns {Promise<void>}
     */
    async loadEquipmentSprites(character) {
        character.equipmentSprites = await this.equipmentRenderer.loadEquipmentSprites(character);
    }
    
    /**
     * Render complete character with equipment
     * Based on C++ rendering code (lines 8804-8887)
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x - Screen X position
     * @param {number} y - Screen Y position
     * @param {Character} character
     * @param {Object} options - Rendering options
     */
    render(ctx, x, y, character, options = {}) {
        const { scale = 1.0 } = options;
        
        // Get current body sprite for direction
        const bodySprite = character.getCurrentBodySprite();
        if (!bodySprite) {
            console.warn(`No body sprite for direction ${character.direction}`);
            return false;
        }
        
        const frame = character.getAnimationFrame();
        
        // 1. Draw body
        // C++ line 8804: m_pSprite[iBodyIndex + (dir-1)]->PutSpriteFast(sX, sY, frame, ...)
        const result = bodySprite.draw(ctx, x, y, frame, { scale });
        
        if (!result) {
            return false;
        }
        
        // 2. Draw equipment layers
        if (character.equipmentSprites) {
            this.equipmentRenderer.renderEquipmentLayers(
                ctx, x, y, character, character.equipmentSprites, { scale }
            );
        }
        
        return true;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterRenderer;
}

