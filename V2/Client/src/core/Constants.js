/**
 * Global Constants for Helbreath Web Client
 * Ported from GlobalDef.h
 */

const HB_CONSTANTS = {
    // Version info
    VERSION: {
        UPPER: 4,
        LOWER: 0,
        SERVER_IP: '192.168.1.101',
        SERVER_PORT: 2848
    },
    
    // Canvas resolution (original game was 640x480)
    SCREEN: {
        WIDTH: 640,
        HEIGHT: 480,
        SCALE: 1
    },
    
    // Maximum limits
    MAX: {
        SPRITES: 25000,
        TILES: 1000,
        EFFECT_SPRITES: 300,
        SOUND_EFFECTS: 200,
        CHAT_MSGS: 500,
        EFFECTS: 300,
        ITEMS: 50,
        BANK_ITEMS: 121,
        MAGIC_TYPES: 100,
        SKILL_TYPES: 60,
        BUILD_ITEMS: 100,
        ITEM_NAMES: 1000
    },
    
    // Game modes
    GAME_MODE: {
        NULL: -2,
        ON_QUIT: -1,
        ON_MAINMENU: 0,
        ON_CONNECTING: 1,
        ON_LOADING: 2,
        ON_WAITING_INIT_DATA: 3,
        ON_MAINGAME: 4,
        ON_CONNECTION_LOST: 5,
        ON_MSG: 6,
        ON_CREATE_NEW_ACCOUNT: 7,
        ON_LOGIN: 8,
        ON_QUERY_FORCE_LOGIN: 9,
        ON_SELECT_CHARACTER: 10,
        ON_CREATE_NEW_CHARACTER: 11,
        ON_WAITING_RESPONSE: 12,
        ON_QUERY_DELETE_CHARACTER: 13,
        ON_LOG_RES_MSG: 14,
        ON_CHANGE_PASSWORD: 15,
        ON_VERSION_NOT_MATCH: 17,
        ON_INTRODUCTION: 18,
        ON_AGREEMENT: 19,
        ON_SELECT_SERVER: 20,
        ON_INPUT_KEYCODE: 21
    },
    
    // File formats
    PAK: {
        HEADER_OFFSET: 20,
        DIRECTORY_OFFSET: 24,
        ENTRY_SIZE: 8,
        FRAME_COUNT_OFFSET: 100,
        BRUSH_DATA_SIZE: 12
    },
    
    // Network
    SOCKET: {
        BLOCK_LIMIT: 300
    },
    
    // Timing
    TIMING: {
        FPS_TARGET: 60,
        FRAME_TIME: 1000 / 60
    }
};

// Action IDs
const ACTION_ID = {
    STOP: 0,
    MOVE: 1,
    RUN: 2,
    ATTACK: 3,
    DAMAGE: 4,
    DYING: 5,
    DEAD: 6,
    MAGIC: 7,
    GET_ITEM: 8,
    DAMAGE_MOVE: 9,
    ATTACK_MOVE: 10
};

// Sprite IDs (partial - to be expanded)
const SPRITE_ID = {
    INTERFACE_SPRITE_START: 0,
    CHARACTER_SPRITE_START: 100,
    NPC_SPRITE_START: 500,
    ITEM_SPRITE_START: 1000,
    EFFECT_SPRITE_START: 2000
};

// Dynamic Object IDs (partial)
const DYNAMIC_OBJECT_ID = {
    PLAYER: 1,
    NPC: 2,
    ITEM: 3,
    EFFECT: 4
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { HB_CONSTANTS, ACTION_ID, SPRITE_ID, DYNAMIC_OBJECT_ID };
}

