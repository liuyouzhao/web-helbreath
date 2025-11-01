/**
 * PAK File Loader for Helbreath Web Client
 * Ported from Sprite.cpp PAK reading logic and Python pak_extract.py
 */

class PakLoader {
    constructor() {
        this.pakCache = new Map();
    }
    
    /**
     * Load a PAK file from URL (case-insensitive via HBUtils.loadFile)
     * @param {string} url - URL to the PAK file
     * @returns {Promise<PakFile>}
     */
    async loadPakFile(url) {
        // Check cache (normalize to lowercase for cache key)
        const cacheKey = url.toLowerCase();
        if (this.pakCache.has(cacheKey)) {
            return this.pakCache.get(cacheKey);
        }
        
        HBUtils.log(`Loading PAK file: ${url}`);
        
        try {
            // HBUtils.loadFile automatically handles case-insensitivity
            const arrayBuffer = await HBUtils.loadFile(url);
            const pakFile = this.parsePakFile(arrayBuffer, url);
            this.pakCache.set(cacheKey, pakFile);
            return pakFile;
        } catch (error) {
            HBUtils.log(`Failed to load PAK file: ${url} - ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Parse a PAK file from ArrayBuffer
     * @param {ArrayBuffer} arrayBuffer 
     * @param {string} filename 
     * @returns {PakFile}
     */
    parsePakFile(arrayBuffer, filename) {
        const view = new DataView(arrayBuffer);
        
        // Read total image count at offset 20
        const totalImages = HBUtils.readUInt32LE(view, HB_CONSTANTS.PAK.HEADER_OFFSET);
        
        HBUtils.log(`PAK file ${filename} contains ${totalImages} images`);
        
        // Read directory starting at offset 24
        const directory = [];
        let dirOffset = HB_CONSTANTS.PAK.DIRECTORY_OFFSET;
        
        for (let i = 0; i < totalImages; i++) {
            const blockStart = HBUtils.readUInt32LE(view, dirOffset);
            const aux = HBUtils.readUInt32LE(view, dirOffset + 4);
            directory.push({ index: i, blockStart, aux });
            dirOffset += HB_CONSTANTS.PAK.ENTRY_SIZE;
        }
        
        return new PakFile(arrayBuffer, filename, totalImages, directory);
    }
}

/**
 * Represents a PAK file
 */
class PakFile {
    constructor(arrayBuffer, filename, totalImages, directory) {
        this.arrayBuffer = arrayBuffer;
        this.filename = filename;
        this.totalImages = totalImages;
        this.directory = directory;
        this.imageCache = new Map();
    }
    
    /**
     * Get information about an image in the PAK file
     * @param {number} index 
     * @returns {Object}
     */
    getImageInfo(index) {
        if (index < 0 || index >= this.totalImages) {
            throw new Error(`Image index ${index} out of range (0-${this.totalImages - 1})`);
        }
        
        const dirEntry = this.directory[index];
        
        // Removed excessive logging
        
        // Skip entries with blockStart = 0 (empty slots)
        if (dirEntry.blockStart === 0) {
            throw new Error(`Image ${index} is an empty slot (blockStart = 0)`);
        }
        
        const view = new DataView(this.arrayBuffer);
        
        // Validate blockStart is within file bounds
        const frameCountOffset = dirEntry.blockStart + HB_CONSTANTS.PAK.FRAME_COUNT_OFFSET;
        // Bounds check
        
        if (frameCountOffset + 4 > this.arrayBuffer.byteLength) {
            throw new Error(`blockStart ${dirEntry.blockStart} is invalid - frame count offset ${frameCountOffset} exceeds file size ${this.arrayBuffer.byteLength}`);
        }
        
        // Read frame count at blockStart + 100
        const frameCount = HBUtils.readUInt32LE(view, frameCountOffset);
        
        // Validate frame count (sanity check)
        if (frameCount <= 0 || frameCount > 500) {
            console.warn(`Suspicious frame count ${frameCount} for ${this.filename}[${index}] at blockStart ${dirEntry.blockStart}`);
            // Don't throw, but let it proceed - might be valid
        }
        
        // Brush data starts at blockStart + 104
        const brushDataOffset = dirEntry.blockStart + 104;
        
        // Bitmap data starts after brush data (C++ code: blockStart + 108 + (12 * frameCount))
        const bitmapDataOffset = dirEntry.blockStart + 108 + (HB_CONSTANTS.PAK.BRUSH_DATA_SIZE * frameCount);
        
        const result = {
            index,
            blockStart: dirEntry.blockStart,
            frameCount,
            brushDataOffset,
            bitmapDataOffset
        };
        
        // Info calculated
        
        return result;
    }
    
    /**
     * Read brush (frame) data for an image
     * @param {number} index 
     * @returns {Array<Object>}
     */
    readBrushData(index) {
        const info = this.getImageInfo(index);
        const view = new DataView(this.arrayBuffer);
        const brushes = [];
        
        for (let i = 0; i < info.frameCount; i++) {
            const offset = info.brushDataOffset + i * HB_CONSTANTS.PAK.BRUSH_DATA_SIZE;
            
            const brush = {
                sx: HBUtils.readInt16LE(view, offset),      // Source X
                sy: HBUtils.readInt16LE(view, offset + 2),  // Source Y
                szx: HBUtils.readInt16LE(view, offset + 4), // Size X
                szy: HBUtils.readInt16LE(view, offset + 6), // Size Y
                pvx: HBUtils.readInt16LE(view, offset + 8), // Pivot X
                pvy: HBUtils.readInt16LE(view, offset + 10) // Pivot Y
            };
            
            brushes.push(brush);
        }
        
        return brushes;
    }
    
    /**
     * Extract BMP image data from PAK file
     * @param {number} index 
     * @returns {ArrayBuffer}
     */
    extractBitmap(index) {
        const info = this.getImageInfo(index);
        const view = new DataView(this.arrayBuffer);
        
        // Extracting bitmap
        
        // Search for BMP signature 'BM' within 1MB from bitmap data offset
        const searchRange = Math.min(1024 * 1024, this.arrayBuffer.byteLength - info.bitmapDataOffset);
        let bmpOffset = -1;
        
        for (let i = 0; i < searchRange; i++) {
            if (info.bitmapDataOffset + i + 1 >= this.arrayBuffer.byteLength) break;
            
            const byte1 = view.getUint8(info.bitmapDataOffset + i);
            const byte2 = view.getUint8(info.bitmapDataOffset + i + 1);
            
            if (byte1 === 0x42 && byte2 === 0x4D) { // 'BM'
                bmpOffset = info.bitmapDataOffset + i;
                break;
            }
        }
        
        if (bmpOffset === -1) {
            throw new Error(`BMP signature not found for image ${index} (searched ${searchRange} bytes)`);
        }
        
        // BMP signature found
        
        // Verify we have enough bytes for BMP header
        if (bmpOffset + 14 > this.arrayBuffer.byteLength) {
            throw new Error(`Not enough data for BMP header at offset ${bmpOffset}`);
        }
        
        // Read BMP file size
        const bmpSize = HBUtils.readUInt32LE(view, bmpOffset + 2);
        
        // Validate BMP size
        if (bmpSize <= 0 || bmpSize > 10 * 1024 * 1024) {
            throw new Error(`Invalid BMP size: ${bmpSize} bytes`);
        }
        
        // Checking bounds
        
        if (bmpOffset + bmpSize > this.arrayBuffer.byteLength) {
            throw new Error(`BMP size ${bmpSize} exceeds file bounds (offset ${bmpOffset} + size ${bmpSize} = ${bmpOffset + bmpSize} > fileSize ${this.arrayBuffer.byteLength})`);
        }
        
        // Extract BMP data
        const bmpData = this.arrayBuffer.slice(bmpOffset, bmpOffset + bmpSize);
        
        return bmpData;
    }
    
    /**
     * Load an image as ImageData
     * @param {number} index 
     * @returns {Promise<Object>}
     */
    async loadImage(index) {
        // Check cache
        if (this.imageCache.has(index)) {
            return this.imageCache.get(index);
        }
        
        try {
            const info = this.getImageInfo(index);
            
            // Validate frame count
            if (info.frameCount <= 0 || info.frameCount > 1000) {
                throw new Error(`Invalid frame count: ${info.frameCount}`);
            }
            
            const bmpData = this.extractBitmap(index);
            const imageData = HBUtils.bmpToImageData(bmpData);
            const brushes = this.readBrushData(index);
            
            // Validate brushes
            if (brushes.length !== info.frameCount) {
                console.warn(`Brush count mismatch: expected ${info.frameCount}, got ${brushes.length}`);
            }
            
            const result = {
                index,
                imageData,
                brushes,
                width: imageData.width,
                height: imageData.height
            };
            
            this.imageCache.set(index, result);
            return result;
            
        } catch (error) {
            // Don't log every error as it clutters console
            // Just throw it and let caller decide what to do
            throw new Error(`Image ${index} in ${this.filename}: ${error.message}`);
        }
    }
    
    /**
     * Preload multiple images
     * @param {number[]} indices 
     * @returns {Promise<void>}
     */
    async preloadImages(indices) {
        const promises = indices.map(index => this.loadImage(index));
        await Promise.all(promises);
        HBUtils.log(`Preloaded ${indices.length} images from ${this.filename}`);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PakLoader, PakFile };
}

