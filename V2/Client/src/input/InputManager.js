/**
 * Input Manager for Helbreath Web Client
 * Handles keyboard and mouse input
 */

class InputManager {
    constructor(canvas) {
        this.canvas = canvas;
        
        // Keyboard state
        this.keys = new Map();
        this.keyPressed = new Map();
        
        // Mouse state
        this.mouse = {
            x: 0,
            y: 0,
            worldX: 0,
            worldY: 0,
            leftButton: false,
            rightButton: false,
            middleButton: false,
            leftButtonPressed: false,
            rightButtonPressed: false
        };
        
        // Event handlers
        this.onKeyDown = null;
        this.onKeyUp = null;
        this.onMouseDown = null;
        this.onMouseUp = null;
        this.onMouseMove = null;
        
        // Bind event listeners
        this.bindEvents();
    }
    
    /**
     * Bind event listeners
     */
    bindEvents() {
        // Keyboard events
        window.addEventListener('keydown', this.handleKeyDown.bind(this));
        window.addEventListener('keyup', this.handleKeyUp.bind(this));
        
        // Mouse events
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Touch events for mobile support
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this));
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this));
    }
    
    /**
     * Handle key down event
     * @param {KeyboardEvent} e 
     */
    handleKeyDown(e) {
        const key = e.key.toLowerCase();
        
        if (!this.keys.get(key)) {
            this.keyPressed.set(key, true);
        }
        
        this.keys.set(key, true);
        
        if (this.onKeyDown) {
            this.onKeyDown(e.key, e.code, e);
        }
    }
    
    /**
     * Handle key up event
     * @param {KeyboardEvent} e 
     */
    handleKeyUp(e) {
        const key = e.key.toLowerCase();
        this.keys.set(key, false);
        
        if (this.onKeyUp) {
            this.onKeyUp(e.key, e.code, e);
        }
    }
    
    /**
     * Handle mouse down event
     * @param {MouseEvent} e 
     */
    handleMouseDown(e) {
        this.updateMousePosition(e);
        
        if (e.button === 0) {
            this.mouse.leftButton = true;
            this.mouse.leftButtonPressed = true;
        } else if (e.button === 2) {
            this.mouse.rightButton = true;
            this.mouse.rightButtonPressed = true;
        } else if (e.button === 1) {
            this.mouse.middleButton = true;
        }
        
        if (this.onMouseDown) {
            this.onMouseDown(this.mouse.x, this.mouse.y, e.button, e);
        }
    }
    
    /**
     * Handle mouse up event
     * @param {MouseEvent} e 
     */
    handleMouseUp(e) {
        this.updateMousePosition(e);
        
        if (e.button === 0) {
            this.mouse.leftButton = false;
        } else if (e.button === 2) {
            this.mouse.rightButton = false;
        } else if (e.button === 1) {
            this.mouse.middleButton = false;
        }
        
        if (this.onMouseUp) {
            this.onMouseUp(this.mouse.x, this.mouse.y, e.button, e);
        }
    }
    
    /**
     * Handle mouse move event
     * @param {MouseEvent} e 
     */
    handleMouseMove(e) {
        this.updateMousePosition(e);
        
        if (this.onMouseMove) {
            this.onMouseMove(this.mouse.x, this.mouse.y, e);
        }
    }
    
    /**
     * Handle touch start event
     * @param {TouchEvent} e 
     */
    handleTouchStart(e) {
        e.preventDefault();
        const touch = e.touches[0];
        this.updateMousePosition(touch);
        this.mouse.leftButton = true;
        this.mouse.leftButtonPressed = true;
        
        if (this.onMouseDown) {
            this.onMouseDown(this.mouse.x, this.mouse.y, 0, e);
        }
    }
    
    /**
     * Handle touch end event
     * @param {TouchEvent} e 
     */
    handleTouchEnd(e) {
        e.preventDefault();
        this.mouse.leftButton = false;
        
        if (this.onMouseUp) {
            this.onMouseUp(this.mouse.x, this.mouse.y, 0, e);
        }
    }
    
    /**
     * Handle touch move event
     * @param {TouchEvent} e 
     */
    handleTouchMove(e) {
        e.preventDefault();
        const touch = e.touches[0];
        this.updateMousePosition(touch);
        
        if (this.onMouseMove) {
            this.onMouseMove(this.mouse.x, this.mouse.y, e);
        }
    }
    
    /**
     * Update mouse position
     * @param {MouseEvent|Touch} e 
     */
    updateMousePosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        this.mouse.x = (e.clientX - rect.left) * scaleX;
        this.mouse.y = (e.clientY - rect.top) * scaleY;
    }
    
    /**
     * Update mouse world position (requires camera)
     * @param {number} cameraX 
     * @param {number} cameraY 
     */
    updateWorldPosition(cameraX, cameraY) {
        this.mouse.worldX = this.mouse.x + cameraX;
        this.mouse.worldY = this.mouse.y + cameraY;
    }
    
    /**
     * Check if key is currently pressed
     * @param {string} key 
     */
    isKeyDown(key) {
        return this.keys.get(key.toLowerCase()) === true;
    }
    
    /**
     * Check if key was just pressed this frame
     * @param {string} key 
     */
    isKeyPressed(key) {
        return this.keyPressed.get(key.toLowerCase()) === true;
    }
    
    /**
     * Reset pressed keys (call at end of frame)
     */
    update() {
        this.keyPressed.clear();
        this.mouse.leftButtonPressed = false;
        this.mouse.rightButtonPressed = false;
    }
    
    /**
     * Get mouse position
     */
    getMousePosition() {
        return { x: this.mouse.x, y: this.mouse.y };
    }
    
    /**
     * Get mouse world position
     */
    getMouseWorldPosition() {
        return { x: this.mouse.worldX, y: this.mouse.worldY };
    }
}

// Key codes
const KeyCode = {
    ENTER: 'Enter',
    ESCAPE: 'Escape',
    SPACE: ' ',
    ARROW_LEFT: 'ArrowLeft',
    ARROW_RIGHT: 'ArrowRight',
    ARROW_UP: 'ArrowUp',
    ARROW_DOWN: 'ArrowDown',
    SHIFT: 'Shift',
    CTRL: 'Control',
    ALT: 'Alt',
    TAB: 'Tab'
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { InputManager, KeyCode };
}

