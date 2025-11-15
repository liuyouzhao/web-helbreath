/**
 * FontPakMapping.js
 * Maps font characters to sprite frame indices
 * 
 * interface2.pak index:1 contains all game fonts (damage numbers, emotes, etc.)
 * 
 * Based on the font image analysis, there are 3 font styles, each containing
 * a complete ASCII character set arranged in 4 rows.
 */

/**
 * Font PAK file loading configuration
 */
const FONT_PAK_LOADING = [
    { pak: 'interface2', spriteIndex: 1, startFrame: 0 }  // interface2.pak[1] contains all fonts
];

/**
 * Character to frame mapping for font style
 * Font Style 1 (Blocky/Pixelated) - frames 0-95
 */
const FONT_CHAR_MAPPING = {
    // Font Style 1 (frames 0-95) - Blocky/Pixelated
    style1: {
        // Row 1: !"#$%&'()*+,-./0123456789
        // Fixed: Numbers were offset by 1 (0 showed /, 1 showed 0, etc.)
        // Corrected: Numbers start at frame 16, / is at frame 15
        // Symbols + and - were showing wrong characters, need to check mapping
        '!': 1, '"': 2, '#': 3, '$': 4, '%': 5, '&': 6, "'": 7, '(': 8, ')': 9, '*': 10,
        '+': 11, ',': 12, '-': 13, '.': 14, '/': 15,  // Fixed: Symbols need +1 offset (frame 10 shows *, frame 11 shows +, etc.)
        '0': 16, '1': 17, '2': 18, '3': 19, '4': 20, '5': 21, '6': 22, '7': 23, '8': 24, '9': 25,
        // Row 2: :;<=>?@ABCDEFGHIJKLMNOP
        ':': 26, ';': 27, '<': 28, '=': 29, '>': 30, '?': 31, '@': 32,
        'A': 33, 'B': 34, 'C': 35, 'D': 36, 'E': 37, 'F': 38, 'G': 39, 'H': 40,
        'I': 41, 'J': 42, 'K': 43, 'L': 44, 'M': 45, 'N': 46, 'O': 47, 'P': 48,
        // Row 3: QRSTUVWXYZ[\]^_`abcdefghijklmno
        'Q': 49, 'R': 50, 'S': 51, 'T': 52, 'U': 53, 'V': 54, 'W': 55, 'X': 56, 'Y': 57, 'Z': 58,
        '[': 59, '\\': 60, ']': 61, '^': 62, '_': 63, '`': 64,
        'a': 65, 'b': 66, 'c': 67, 'd': 68, 'e': 69, 'f': 70, 'g': 71, 'h': 72,
        'i': 73, 'j': 74, 'k': 75, 'l': 76, 'm': 77, 'n': 78, 'o': 79,
        // Row 4: pqrstuvwxyz{|}~
        'p': 80, 'q': 81, 'r': 82, 's': 83, 't': 84, 'u': 85, 'v': 86, 'w': 87, 'x': 88, 'y': 89, 'z': 90,
        '{': 91, '|': 92, '}': 93, '~': 94,
        // Space character (typically frame 95)
        ' ': 95
    }
};

/**
 * Default font style
 */
const DEFAULT_FONT_STYLE = 'style1';

/**
 * Get frame index for a character
 * @param {string} char - Character to get frame for
 * @param {string} style - Font style (only 'style1' is supported)
 * @returns {number|null} - Frame index or null if character not found
 */
function getCharFrame(char, style = DEFAULT_FONT_STYLE) {
    const mapping = FONT_CHAR_MAPPING[style];
    if (!mapping) {
        console.warn(`Unknown font style: ${style}, using default`);
        return FONT_CHAR_MAPPING[DEFAULT_FONT_STYLE][char] || null;
    }
    return mapping[char] || null;
}

/**
 * Get all frames for a string
 * @param {string} text - Text to convert to frames
 * @param {string} style - Font style
 * @returns {Array<number>} - Array of frame indices
 */
function getTextFrames(text, style = DEFAULT_FONT_STYLE) {
    const frames = [];
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const frame = getCharFrame(char, style);
        if (frame !== null) {
            frames.push(frame);
        } else {
            // Unknown character, use space
            frames.push(getCharFrame(' ', style));
        }
    }
    return frames;
}

// Export
if (typeof window !== 'undefined') {
    window.FONT_CHAR_MAPPING = FONT_CHAR_MAPPING;
    window.getCharFrame = getCharFrame;
    window.getTextFrames = getTextFrames;
    window.FONT_PAK_LOADING = FONT_PAK_LOADING;
}

