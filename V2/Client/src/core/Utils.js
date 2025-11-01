/**
 * Utility Functions for Helbreath Web Client
 * Ported from Misc.cpp
 */

class HBUtils {
    /**
     * Read a 32-bit unsigned integer from DataView (little-endian)
     */
    static readUInt32LE(dataView, offset) {
        return dataView.getUint32(offset, true);
    }
    
    /**
     * Read a 16-bit unsigned integer from DataView (little-endian)
     */
    static readUInt16LE(dataView, offset) {
        return dataView.getUint16(offset, true);
    }
    
    /**
     * Read a 32-bit signed integer from DataView (little-endian)
     */
    static readInt32LE(dataView, offset) {
        return dataView.getInt32(offset, true);
    }
    
    /**
     * Read a 16-bit signed integer from DataView (little-endian)
     */
    static readInt16LE(dataView, offset) {
        return dataView.getInt16(offset, true);
    }
    
    /**
     * Calculate distance between two points
     */
    static distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * Calculate direction from one point to another (in degrees)
     */
    static getDirection(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.atan2(dy, dx) * 180 / Math.PI;
    }
    
    /**
     * Clamp a value between min and max
     */
    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }
    
    /**
     * Linear interpolation
     */
    static lerp(a, b, t) {
        return a + (b - a) * t;
    }
    
    /**
     * Parse string token (similar to StrTok)
     */
    static parseToken(str, delimiter = ' ') {
        return str.trim().split(delimiter).filter(s => s.length > 0);
    }
    
    /**
     * RGB565 to RGB888 conversion
     */
    static rgb565ToRgb888(rgb565) {
        const r = ((rgb565 >> 11) & 0x1F) << 3;
        const g = ((rgb565 >> 5) & 0x3F) << 2;
        const b = (rgb565 & 0x1F) << 3;
        return { r, g, b };
    }
    
    /**
     * RGB888 to RGB565 conversion
     */
    static rgb888ToRgb565(r, g, b) {
        return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
    }
    
    /**
     * Create a color string from RGB values
     */
    static rgbToColor(r, g, b, a = 255) {
        return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
    }
    
    /**
     * Load a file as ArrayBuffer (case-insensitive)
     * Automatically tries different case variations if file not found
     */
    static async loadFile(url) {
        // Try multiple case variations
        const variations = this._generateUrlCaseVariations(url);
        
        let lastError = null;
        
        for (const tryUrl of variations) {
            try {
                const response = await fetch(tryUrl);
                if (response.ok) {
                    // Log if we used a different case
                    if (tryUrl !== url) {
                        console.log(`[Case-insensitive] Loaded "${tryUrl}" (requested: "${url}")`);
                    }
                    return await response.arrayBuffer();
                }
            } catch (error) {
                lastError = error;
                continue;
            }
        }
        
        // All variations failed
        throw new Error(`Failed to load file with any case variation: ${url}`);
    }
    
    /**
     * Generate URL case variations for case-insensitive file loading
     * @param {string} url 
     * @returns {string[]}
     */
    static _generateUrlCaseVariations(url) {
        const variations = [url]; // Original first
        
        // Extract path and filename
        const lastSlash = url.lastIndexOf('/');
        if (lastSlash === -1) return variations;
        
        const path = url.substring(0, lastSlash + 1);
        const filename = url.substring(lastSlash + 1);
        
        // Generate variations of just the filename (keep path as-is)
        variations.push(path + filename.toLowerCase());           // all lowercase
        variations.push(path + filename.toUpperCase());           // all UPPERCASE
        
        // Capitalize first letter
        if (filename.length > 0) {
            variations.push(path + filename.charAt(0).toUpperCase() + filename.slice(1).toLowerCase());
        }
        
        // Remove duplicates
        return [...new Set(variations)];
    }
    
    /**
     * Load an image
     */
    static async loadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            img.src = url;
        });
    }
    
    /**
     * Create a canvas from image data
     */
    static createCanvasFromImageData(imageData) {
        const canvas = document.createElement('canvas');
        canvas.width = imageData.width;
        canvas.height = imageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }
    
    /**
     * Get BMP info from ArrayBuffer
     */
    static parseBMP(arrayBuffer) {
        const view = new DataView(arrayBuffer);
        
        // Check BMP signature
        const signature = String.fromCharCode(view.getUint8(0), view.getUint8(1));
        if (signature !== 'BM') {
            throw new Error('Invalid BMP file');
        }
        
        const fileSize = view.getUint32(2, true);
        const dataOffset = view.getUint32(10, true);
        const headerSize = view.getUint32(14, true);
        const width = view.getInt32(18, true);
        const height = view.getInt32(22, true);
        const bpp = view.getUint16(28, true);
        
        // Read palette info (for 8-bit and lower BMPs)
        // biClrUsed at offset 46 tells us how many colors are in the palette
        // If 0, use default (2^bpp colors)
        const colorsUsed = view.getUint32(46, true);
        
        return {
            width,
            height,
            bpp,
            dataOffset,
            fileSize,
            headerSize,
            colorsUsed
        };
    }
    
    /**
     * Convert BMP ArrayBuffer to ImageData
     */
    static bmpToImageData(arrayBuffer) {
        const info = this.parseBMP(arrayBuffer);
        
        const view = new DataView(arrayBuffer);
        const { width, height, bpp, dataOffset, headerSize } = info;
        
        // Validate dimensions
        if (width <= 0 || height === 0 || width > 10000 || Math.abs(height) > 10000) {
            throw new Error(`Invalid BMP dimensions: ${width}x${height}`);
        }
        
        // Create ImageData
        const imageData = new ImageData(width, Math.abs(height));
        const data = imageData.data;
        
        // BMP is stored bottom-up, need to flip
        const isBottomUp = height > 0;
        const absHeight = Math.abs(height);
        
        // Processing BMP
        
        if (bpp === 1) {
            // 1-bit monochrome BMP
            // Palette at offset 14 + headerSize (2 colors: typically black and white)
            const paletteOffset = 14 + headerSize;
            const palette = [
                {
                    r: view.getUint8(paletteOffset + 2),
                    g: view.getUint8(paletteOffset + 1),
                    b: view.getUint8(paletteOffset),
                    a: 255
                },
                {
                    r: view.getUint8(paletteOffset + 6),
                    g: view.getUint8(paletteOffset + 5),
                    b: view.getUint8(paletteOffset + 4),
                    a: 255
                }
            ];
            
            // Each row is padded to 4-byte boundary
            const rowSize = Math.floor((width + 31) / 32) * 4;
            
            for (let y = 0; y < absHeight; y++) {
                const rowOffset = dataOffset + y * rowSize;
                const targetY = isBottomUp ? (absHeight - 1 - y) : y;
                
                for (let x = 0; x < width; x++) {
                    const byteOffset = rowOffset + Math.floor(x / 8);
                    const bitOffset = 7 - (x % 8);
                    const bit = (view.getUint8(byteOffset) >> bitOffset) & 1;
                    const color = palette[bit];
                    
                    const idx = (targetY * width + x) * 4;
                    data[idx + 0] = color.r;
                    data[idx + 1] = color.g;
                    data[idx + 2] = color.b;
                    data[idx + 3] = color.a;
                }
            }
        } else if (bpp === 4) {
            // 4-bit palettized BMP (16 colors)
            const paletteOffset = 14 + headerSize;
            const numColors = 16;
            
            // Read color palette (4 bytes per color: BGRA)
            const palette = new Array(numColors);
            for (let i = 0; i < numColors; i++) {
                const offset = paletteOffset + i * 4;
                palette[i] = {
                    b: view.getUint8(offset),
                    g: view.getUint8(offset + 1),
                    r: view.getUint8(offset + 2),
                    a: 255
                };
            }
            
            // Each row is padded to 4-byte boundary
            // 2 pixels per byte (4 bits each)
            const rowSize = Math.floor((width + 7) / 8) * 4;
            
            for (let y = 0; y < absHeight; y++) {
                const rowOffset = dataOffset + y * rowSize;
                const targetY = isBottomUp ? (absHeight - 1 - y) : y;
                
                for (let x = 0; x < width; x++) {
                    const byteOffset = rowOffset + Math.floor(x / 2);
                    const byte = view.getUint8(byteOffset);
                    // High nibble for even pixels, low nibble for odd pixels
                    const paletteIndex = (x % 2 === 0) ? (byte >> 4) : (byte & 0x0F);
                    const color = palette[paletteIndex];
                    
                    const idx = (targetY * width + x) * 4;
                    data[idx + 0] = color.r;
                    data[idx + 1] = color.g;
                    data[idx + 2] = color.b;
                    data[idx + 3] = color.a;
                }
            }
        } else if (bpp === 8) {
            // 8-bit palettized BMP
            // Palette starts after header (typically at offset 14 + headerSize)
            const paletteOffset = 14 + headerSize;
            
            // Calculate actual number of colors from dataOffset
            // Palette size = (dataOffset - paletteOffset) / 4 bytes per color
            const actualPaletteSize = dataOffset - paletteOffset;
            const numColors = Math.min(actualPaletteSize / 4, 256);
            
            // Reading palette
            
            // Read color palette (4 bytes per color: BGRA)
            const palette = new Array(256); // Keep array size at 256 for indexing
            for (let i = 0; i < numColors; i++) {
                const offset = paletteOffset + i * 4;
                palette[i] = {
                    b: view.getUint8(offset),
                    g: view.getUint8(offset + 1),
                    r: view.getUint8(offset + 2),
                    a: 255 // Alpha is usually ignored in 8-bit BMPs
                };
            }
            
            // Fill remaining palette entries with black (for safety)
            for (let i = numColors; i < 256; i++) {
                palette[i] = { r: 0, g: 0, b: 0, a: 0 };
            }
            
            // Read pixel data (1 byte per pixel = palette index)
            // Rows are padded to 4-byte boundaries
            const rowSize = Math.floor((width + 3) / 4) * 4;
            
            for (let y = 0; y < absHeight; y++) {
                const rowOffset = dataOffset + y * rowSize;
                const targetY = isBottomUp ? (absHeight - 1 - y) : y;
                
                for (let x = 0; x < width; x++) {
                    const pixelOffset = rowOffset + x;
                    const paletteIndex = view.getUint8(pixelOffset);
                    const color = palette[paletteIndex];
                    
                    const idx = (targetY * width + x) * 4;
                    data[idx + 0] = color.r;
                    data[idx + 1] = color.g;
                    data[idx + 2] = color.b;
                    data[idx + 3] = color.a;
                }
            }
        } else if (bpp === 24) {
            const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
            for (let y = 0; y < absHeight; y++) {
                const rowOffset = dataOffset + y * rowSize;
                const targetY = isBottomUp ? (absHeight - 1 - y) : y;
                for (let x = 0; x < width; x++) {
                    const pixelOffset = rowOffset + x * 3;
                    const idx = (targetY * width + x) * 4;
                    data[idx + 2] = view.getUint8(pixelOffset);     // B
                    data[idx + 1] = view.getUint8(pixelOffset + 1); // G
                    data[idx + 0] = view.getUint8(pixelOffset + 2); // R
                    data[idx + 3] = 255; // A
                }
            }
        } else if (bpp === 32) {
            for (let y = 0; y < absHeight; y++) {
                const rowOffset = dataOffset + y * width * 4;
                const targetY = isBottomUp ? (absHeight - 1 - y) : y;
                for (let x = 0; x < width; x++) {
                    const pixelOffset = rowOffset + x * 4;
                    const idx = (targetY * width + x) * 4;
                    data[idx + 2] = view.getUint8(pixelOffset);     // B
                    data[idx + 1] = view.getUint8(pixelOffset + 1); // G
                    data[idx + 0] = view.getUint8(pixelOffset + 2); // R
                    data[idx + 3] = view.getUint8(pixelOffset + 3); // A
                }
            }
        } else {
            throw new Error(`Unsupported BMP bit depth: ${bpp}`);
        }
        
        return imageData;
    }
    
    /**
     * Log with timestamp
     */
    static log(message, type = 'info') {
        const timestamp = new Date().toISOString();
        const prefix = `[${timestamp}] [${type.toUpperCase()}]`;
        console.log(`${prefix} ${message}`);
    }
    
    /**
     * Get current time in milliseconds
     */
    static getTime() {
        return performance.now();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HBUtils;
}

