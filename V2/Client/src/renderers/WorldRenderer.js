/**
 * WorldRenderer - Handles world-level rendering and character updates
 * 
 * Responsibilities:
 * - Update character positions and states (delta time-based)
 * - Render all characters and shadows
 * - Manage sprite pool cleanup
 * - Track FPS and rendering stats
 */
class WorldRenderer {
    constructor(app, mainContainer, shadowContainer, shadowRenderTexture, config) {
        this.app = app;
        this.mainContainer = mainContainer;
        this.shadowContainer = shadowContainer;
        this.shadowRenderTexture = shadowRenderTexture;
        
        // Movement speed constants (pixels per second)
        this.SPEED_RUNNING = config.SPEED_RUNNING || 300;
        this.SPEED_WALKING = config.SPEED_WALKING || 150;
        
        // World configuration
        this.gridSize = config.gridSize || 28;
        this.centerX = config.centerX || 800;
        this.centerY = config.centerY || 600;
        
        // Configure shadow container properties
        this.shadowContainer.tint = 0x000000;  // Pure black shadows
        
        // FPS tracking
        this.lastTime = performance.now();
        this.fps = 0;
        this.frameCount = 0;
        this.fpsTime = 0;
    }
    
    /**
     * Update center coordinates (call after resize)
     */
    setCenter(x, y) {
        this.centerX = x;
        this.centerY = y;
    }
    
    /**
     * Get direction from point A to point B (8-direction system)
     */
    getDirectionToPoint(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const angle = Math.atan2(dy, dx);
        
        // Convert to 8-direction
        let dir = Math.round((angle + Math.PI) / (Math.PI / 4)) % 8;
        if (dir < 0) dir += 8;
        
        // Map to Helbreath direction system
        const dirMap = [6, 7, 0, 1, 2, 3, 4, 5];
        return dirMap[dir];
    }
    
    /**
     * Get direction from point to center (8-direction system)
     */
    getDirectionToCenter(x, y) {
        const dx = this.centerX - x;
        const dy = this.centerY - y;
        const angle = Math.atan2(dy, dx);
        
        // Convert angle to 8-direction index (0-7)
        let dir = Math.round((angle + Math.PI) / (Math.PI / 4)) % 8;
        if (dir < 0) dir += 8;
        
        // Map to Helbreath direction system
        const dirMap = [6, 7, 0, 1, 2, 3, 4, 5];
        return dirMap[dir];
    }
    
    /**
     * Update character that's standing in a grid (pose cycling)
     */
    updateGridCharacter(charData, animUpdate, deltaTime) {
        const char = charData.character;
        
        // If no current pose, pick a random one
        if (!charData.currentPose) {
            const staticPoses = ['attacking', 'casting', 'getting-item', 'damaged'];
            charData.currentPose = staticPoses[Math.floor(Math.random() * staticPoses.length)];
            charData.visualization.setMode(charData.currentPose, char.appr2);
            charData.poseStartTime = performance.now();
        }
        
        // Check if pose animation completed a full cycle
        if (animUpdate && animUpdate.cycleComplete) {
            // Rotate direction
            char.direction = (char.direction + charData.directionRotation + 8) % 8;
            
            // Pick new random pose
            const staticPoses = ['attacking', 'casting', 'getting-item', 'damaged'];
            charData.currentPose = staticPoses[Math.floor(Math.random() * staticPoses.length)];
            charData.visualization.setMode(charData.currentPose, char.appr2);
        }
    }
    
    /**
     * Update all characters (position, state, animation)
     * @param {number} deltaTime - Time elapsed since last frame (ms)
     * @param {Array} characters - Array of character data objects
     * @param {Function} onCharacterRemoved - Callback when character is removed (index, charData)
     */
    update(deltaTime, characters, onCharacterRemoved = null) {
        const dt = deltaTime / 1000; // Convert to seconds
        
        for (let i = characters.length - 1; i >= 0; i--) {
            const charData = characters[i];
            const char = charData.character;
            
            // Update animation
            const animUpdate = charData.visualization.update(deltaTime);
            
            if (charData.state === 'running-to-grid') {
                // Move towards target grid
                const dx = charData.targetGrid.x - char.x;
                const dy = charData.targetGrid.y - char.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                // Check if close enough to start walking (3-4 grids away)
                const walkDistance = this.gridSize * 3.5;
                
                if (distance <= walkDistance && charData.state === 'running-to-grid') {
                    // Switch to walking
                    charData.state = 'walking-to-grid';
                    charData.speed = this.SPEED_WALKING;
                    charData.visualization.setMode('walking', char.appr2);
                }
                
                if (distance > 5) {
                    // Delta time-based movement (speed is pixels per second)
                    const moveX = (dx / distance) * charData.speed * dt;
                    const moveY = (dy / distance) * charData.speed * dt;
                    char.x += moveX;
                    char.y += moveY;
                    char.direction = this.getDirectionToPoint(char.x, char.y, charData.targetGrid.x, charData.targetGrid.y);
                } else {
                    // Reached grid
                    char.x = charData.targetGrid.x;
                    char.y = charData.targetGrid.y;
                    char.direction = 4; // Turn to North
                    charData.state = 'in-grid';
                    charData.visualization.setMode('idle', char.appr2);
                    charData.poseStartTime = performance.now();
                }
            } else if (charData.state === 'walking-to-grid') {
                // Continue walking to grid
                const dx = charData.targetGrid.x - char.x;
                const dy = charData.targetGrid.y - char.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance > 5) {
                    // Delta time-based movement (speed is pixels per second)
                    const moveX = (dx / distance) * charData.speed * dt;
                    const moveY = (dy / distance) * charData.speed * dt;
                    char.x += moveX;
                    char.y += moveY;
                    char.direction = this.getDirectionToPoint(char.x, char.y, charData.targetGrid.x, charData.targetGrid.y);
                } else {
                    // Reached grid
                    char.x = charData.targetGrid.x;
                    char.y = charData.targetGrid.y;
                    char.direction = 4; // Turn to North
                    charData.state = 'in-grid';
                    charData.visualization.setMode('idle', char.appr2);
                    charData.poseStartTime = performance.now();
                }
            } else if (charData.state === 'in-grid') {
                // Character is in grid - cycle poses
                this.updateGridCharacter(charData, animUpdate, deltaTime);
            } else if (charData.state === 'moving-to-center') {
                // Move towards center
                const dx = this.centerX - char.x;
                const dy = this.centerY - char.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance > 5) {
                    // Delta time-based movement (speed is pixels per second)
                    const moveX = (dx / distance) * charData.speed * dt;
                    const moveY = (dy / distance) * charData.speed * dt;
                    
                    char.x += moveX;
                    char.y += moveY;
                    
                    // Update direction
                    char.direction = this.getDirectionToCenter(char.x, char.y);
                } else {
                    // Reached center, start moving back
                    charData.state = 'moving-back';
                    char.direction = this.getDirectionToCenter(this.centerX, this.centerY);
                    
                    // Flip direction (opposite)
                    char.direction = (char.direction + 4) % 8;
                }
            } else if (charData.state === 'moving-back') {
                // Move back to spawn position
                const dx = charData.spawnPos.x - char.x;
                const dy = charData.spawnPos.y - char.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance > 5) {
                    // Delta time-based movement (speed is pixels per second)
                    const moveX = (dx / distance) * charData.speed * dt;
                    const moveY = (dy / distance) * charData.speed * dt;
                    
                    char.x += moveX;
                    char.y += moveY;
                } else {
                    // Reached spawn position, remove character
                    if (onCharacterRemoved) {
                        onCharacterRemoved(i, charData);
                    }
                    characters.splice(i, 1);
                }
            }
        }
    }
    
    /**
     * Render all characters and shadows
     * @param {Array} characters - Array of character data objects
     * @returns {Object} Stats object with { fps, frameCount, fpsTime }
     */
    render(characters) {
        // Return sprites to pool before clearing
        // Clear shadow container
        const shadowChildren = this.shadowContainer.children;
        for (let i = shadowChildren.length - 1; i >= 0; i--) {
            const child = shadowChildren[i];
            if (child instanceof PIXI.Sprite) {
                window.PIXI_SHADOW_SPRITE_POOL.release(child);
            }
        }
        this.shadowContainer.removeChildren();
        
        // Clear main container
        const children = this.mainContainer.children;
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            if (child instanceof PIXI.Sprite) {
                window.PIXI_SPRITE_POOL.release(child);
            }
        }
        this.mainContainer.removeChildren();
        
        // Disable z-index sorting for maximum performance
        this.mainContainer.sortableChildren = false;
        
        // Sort characters manually (faster than PixiJS z-index sorting)
        characters.sort((a, b) => {
            const dy = a.character.y - b.character.y;
            if (dy > 1 || dy < -1) return dy;
            return b.character.x - a.character.x;  // Right to left
        });
        
        // Render in sorted order
        for (let i = 0; i < characters.length; i++) {
            const charData = characters[i];
            const char = charData.character;
            charData.visualization.render(this.mainContainer, char.x, char.y, char);
        }
        
        // Render all shadows to the shadow texture (prevents overlap darkening)
        this.app.renderer.render({
            container: this.shadowContainer,
            target: this.shadowRenderTexture,
            clear: true
        });
        
        // Update FPS tracking
        const now = performance.now();
        const deltaTime = now - this.lastTime;
        this.lastTime = now;
        
        this.frameCount++;
        this.fpsTime += deltaTime;
        
        // Calculate FPS if one second has passed
        let fpsUpdated = false;
        if (this.fpsTime >= 1000) {
            this.fps = Math.round(this.frameCount * 1000 / this.fpsTime);
            this.frameCount = 0;
            this.fpsTime = 0;
            fpsUpdated = true;
        }
        
        return {
            fps: this.fps,
            frameCount: this.frameCount,
            fpsTime: this.fpsTime,
            fpsUpdated: fpsUpdated
        };
    }
}

