/**
 * Sprite system tests
 */

async function testSprite() {
    addTestInfo('Testing Sprite System...');
    const results = [];
    
    // Test Sprite creation
    try {
        const imageData = {
            imageData: new ImageData(32, 32),
            brushes: [
                { sx: 0, sy: 0, szx: 32, szy: 32, pvx: 0, pvy: 0 }
            ],
            width: 32,
            height: 32
        };
        
        const sprite = new Sprite(imageData, 'test-sprite');
        
        assertNotNull(sprite, 'Sprite should be created');
        assertEqual(sprite.name, 'test-sprite', 'Sprite name');
        assertEqual(sprite.width, 32, 'Sprite width');
        assertEqual(sprite.height, 32, 'Sprite height');
        assertEqual(sprite.totalFrames, 1, 'Sprite frames');
        
        addTestResult('Sprite creation', true);
        results.push({ name: 'Sprite creation', passed: true });
    } catch (error) {
        addTestResult('Sprite creation', false, error.message);
        results.push({ name: 'Sprite creation', passed: false });
    }
    
    // Test Sprite collision
    try {
        const imageData = {
            imageData: new ImageData(32, 32),
            brushes: [
                { sx: 0, sy: 0, szx: 32, szy: 32, pvx: 0, pvy: 0 }
            ],
            width: 32,
            height: 32
        };
        
        const sprite = new Sprite(imageData, 'test-sprite');
        
        // Test collision
        const collision = sprite.checkCollision(0, 0, 0, 16, 16);
        assertTrue(collision, 'Should detect collision');
        
        const noCollision = sprite.checkCollision(0, 0, 0, 100, 100);
        assertFalse(noCollision, 'Should not detect collision');
        
        addTestResult('Sprite collision detection', true);
        results.push({ name: 'Sprite collision', passed: true });
    } catch (error) {
        addTestResult('Sprite collision detection', false, error.message);
        results.push({ name: 'Sprite collision', passed: false });
    }
    
    return results;
}

async function testSpriteRendering(canvas) {
    const ctx = canvas.getContext('2d');
    
    try {
        // Create a test sprite
        const imgData = ctx.createImageData(64, 64);
        for (let i = 0; i < imgData.data.length; i += 4) {
            imgData.data[i] = 255;     // R
            imgData.data[i + 1] = 0;   // G
            imgData.data[i + 2] = 0;   // B
            imgData.data[i + 3] = 255; // A
        }
        
        const imageData = {
            imageData: imgData,
            brushes: [
                { sx: 0, sy: 0, szx: 64, szy: 64, pvx: 0, pvy: 0 }
            ],
            width: 64,
            height: 64
        };
        
        const sprite = new Sprite(imageData, 'visual-test');
        
        // Draw sprite
        sprite.draw(ctx, 50, 50, 0);
        
        // Draw with alpha
        sprite.draw(ctx, 150, 50, 0, { alpha: 0.5 });
        
        // Draw with scale
        sprite.draw(ctx, 250, 50, 0, { scale: 2.0 });
        
        // Add label
        ctx.fillStyle = '#00ff00';
        ctx.font = '12px monospace';
        ctx.fillText('Normal', 50, 125);
        ctx.fillText('Alpha 0.5', 150, 125);
        ctx.fillText('Scale 2x', 250, 125);
        
        addTestResult('Visual Sprite Rendering', true, 'Check canvas for rendered sprites');
    } catch (error) {
        addTestResult('Visual Sprite Rendering', false, error.message);
    }
}

async function testEffectRendering(canvas) {
    const ctx = canvas.getContext('2d');
    
    try {
        // Create effect manager
        const effectManager = new EffectManager();
        
        // Create some effects
        for (let i = 0; i < 5; i++) {
            effectManager.createEffect(Effect.TYPE_ONCE, 
                100 + i * 80, 200, {
                startFrame: 0,
                maxFrame: 10,
                lifetime: 1000
            });
        }
        
        // Draw effects (without sprites, just testing the system)
        ctx.fillStyle = '#00ff00';
        ctx.font = '12px monospace';
        ctx.fillText(`Effects: ${effectManager.getCount()}`, 100, 250);
        
        addTestResult('Visual Effect System', true, `Created ${effectManager.getCount()} effects`);
    } catch (error) {
        addTestResult('Visual Effect System', false, error.message);
    }
}

