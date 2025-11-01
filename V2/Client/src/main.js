/**
 * Main entry point for Helbreath Web Client
 */

// Global game instance
let game = null;

/**
 * Initialize and start the game
 */
async function initializeGame() {
    try {
        // Get canvas element
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) {
            throw new Error('Canvas element not found');
        }
        
        // Create game instance
        game = new Game();
        
        // Initialize game
        const success = await game.initialize(canvas);
        
        if (success) {
            // Hide loading screen
            const loadingElement = document.getElementById('loading');
            if (loadingElement) {
                loadingElement.classList.add('hidden');
            }
            
            // Start game loop
            game.start();
            
            HBUtils.log('Helbreath Web Client started successfully');
        } else {
            showError('Failed to initialize game');
        }
        
    } catch (error) {
        showError(`Initialization error: ${error.message}`);
        console.error(error);
    }
}

/**
 * Show error message
 * @param {string} message 
 */
function showError(message) {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        loadingElement.innerHTML = `
            <div style="color: #FF0000;">ERROR</div>
            <div style="font-size: 14px; margin-top: 20px;">${message}</div>
        `;
    }
    HBUtils.log(message, 'error');
}

/**
 * Handle page visibility change
 */
document.addEventListener('visibilitychange', () => {
    if (game) {
        if (document.hidden) {
            game.isPaused = true;
            game.audioManager.pauseMusic();
            HBUtils.log('Game paused');
        } else {
            game.isPaused = false;
            game.audioManager.resumeMusic();
            game.audioManager.resume();
            HBUtils.log('Game resumed');
        }
    }
});

/**
 * Handle before unload
 */
window.addEventListener('beforeunload', (e) => {
    if (game && game.socket && game.socket.isConnected) {
        // Warn user about disconnection
        e.preventDefault();
        e.returnValue = '';
    }
});

/**
 * Start the game when page loads
 */
window.addEventListener('load', () => {
    HBUtils.log('Page loaded, initializing game...');
    initializeGame();
});

/**
 * Global error handler
 */
window.addEventListener('error', (event) => {
    HBUtils.log(`Global error: ${event.message}`, 'error');
    console.error(event.error);
});

/**
 * Unhandled promise rejection handler
 */
window.addEventListener('unhandledrejection', (event) => {
    HBUtils.log(`Unhandled promise rejection: ${event.reason}`, 'error');
    console.error(event.reason);
});

