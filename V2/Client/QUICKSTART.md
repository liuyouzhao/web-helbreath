# Helbreath Web Client - Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: Start a Local Server

Choose one of these methods:

**Python (recommended):**
```bash
cd V2/Client
python -m http.server 8000
```

**Node.js:**
```bash
npx http-server -p 8000
```

**PHP:**
```bash
php -S localhost:8000
```

### Step 2: Open in Browser

Navigate to:
```
http://localhost:8000
```

You should see the game loading screen!

### Step 3: Run Tests

Open the test suite:
```
http://localhost:8000/tests/test-framework.html
```

Click **"Run All Tests"** to verify everything works.

## 🎮 Basic Controls

### Main Menu
- **ENTER** - Start game / Enter

### In-Game
- **ESC** - Return to main menu
- **Mouse** - Click to interact
- **Arrow Keys** - Move character (when implemented)

## 📂 Project Files Overview

### Essential Files

| File | Purpose |
|------|---------|
| `index.html` | Main game page |
| `src/Game.js` | Main game controller |
| `src/main.js` | Entry point |
| `src/core/Constants.js` | Game settings |
| `README.md` | Full documentation |

### Module Categories

| Category | Files | Description |
|----------|-------|-------------|
| **Core** | `Constants.js`, `Utils.js` | Foundation utilities |
| **Graphics** | `Sprite.js`, `Renderer.js`, `Effect.js` | Rendering system |
| **Systems** | `Magic.js`, `Skill.js`, `Item.js`, etc. | Game mechanics |
| **Network** | `XSocket.js`, `MessageHandler.js` | Communication |
| **Resources** | `PakLoader.js`, `ResourceManager.js` | Asset loading |

## 🧪 Testing

### Run All Tests
1. Open `tests/test-framework.html`
2. Click "Run All Tests"
3. Check results (green = pass, red = fail)

### Visual Tests
Click "Run Visual Tests" to see:
- Sprite rendering
- Effect animations
- Visual output on canvas

### Individual Tests

Tests are organized by system:
- **Utils** - Core utility functions
- **PAK Loader** - File parsing
- **Sprite** - Rendering and collision
- **Magic** - Spell system
- **Skill** - Skill mechanics
- **Item** - Inventory system
- **Network** - Communication

## 🔧 Configuration

### Change Screen Size

Edit `src/core/Constants.js`:
```javascript
SCREEN: {
    WIDTH: 640,   // Change to desired width
    HEIGHT: 480,  // Change to desired height
    SCALE: 1
}
```

### Adjust FPS

In `Game.js`:
```javascript
this.showFPS = true;  // Show/hide FPS counter
```

### Enable Debug Logging

All modules use `HBUtils.log()`. Messages appear in browser console (F12).

## 📦 Adding Resources

### Add a PAK File

```javascript
// In Game.js or main.js
const pakFile = await resourceManager.loadPakFile(
    'my-sprites', 
    'path/to/sprites.pak'
);
```

### Load Sprites from PAK

```javascript
// Load single sprite
await resourceManager.loadSprite('my-sprites', 0, 'sprite-name');

// Load range of sprites
await resourceManager.loadSpriteRange('my-sprites', 0, 10, 'sprite-prefix');
```

### Add Audio

```javascript
// Load sound effect
await audioManager.loadSound('sword-hit', 'sounds/sword.wav');

// Load music
await audioManager.loadMusic('town-theme', 'music/town.mp3');

// Play
audioManager.playSound('sword-hit');
audioManager.playMusic('town-theme');
```

## 🎨 Creating Custom Content

### Add a New Magic Spell

Edit `src/systems/Magic.js`:

```javascript
const customMagic = [
    { 
        id: 100, 
        name: 'Custom Spell', 
        type: 'offensive', 
        manaCost: 30,
        damage: 100,
        range: 8
    }
];
```

### Add a New Item

```javascript
const item = new Item(1001, 'Custom Sword', 'weapon', {
    attack: 50,
    durability: 100,
    maxDurability: 100,
    weight: 5,
    price: 1000
});
```

### Create Custom Effects

```javascript
effectManager.createEffect(Effect.TYPE_ONCE, x, y, {
    startFrame: 0,
    maxFrame: 10,
    lifetime: 1000,
    scale: 2.0,
    color: { r: 255, g: 0, b: 0 }
});
```

## 🐛 Troubleshooting

### Game Won't Load

**Problem:** Blank screen or loading stuck

**Solutions:**
1. Check browser console (F12) for errors
2. Ensure local server is running
3. Try a different browser
4. Clear browser cache (Ctrl+F5)

### Resources Not Loading

**Problem:** Missing sprites or sounds

**Solutions:**
1. Verify file paths are correct
2. Check server is serving files (try opening files directly)
3. Look for CORS errors in console
4. Ensure files exist in correct location

### Tests Failing

**Problem:** Red errors in test suite

**Solutions:**
1. Check which tests are failing
2. Read error messages in test results
3. Verify all source files are loaded
4. Check browser console for JS errors

### Audio Not Playing

**Problem:** No sound

**Solutions:**
1. Click on page first (browsers require user interaction)
2. Check audio is enabled in AudioManager
3. Verify audio files are accessible
4. Check browser audio isn't muted

## 📱 Mobile Support

The client includes touch support:
- Touch = mouse click
- Drag = mouse move
- Works on tablets and phones

**Note:** Performance may vary on mobile devices.

## 🔌 Network Integration

### Connecting to Real Server

Replace mock socket in `src/network/XSocket.js`:

```javascript
// Replace mock connection with WebSocket
this.webSocket = new WebSocket(`ws://${address}:${port}`);

this.webSocket.onopen = () => {
    this.isConnected = true;
    if (this.onConnect) this.onConnect();
};

this.webSocket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    this.receiveMessage(message);
};
```

## 📚 Next Steps

1. **Read full README.md** - Complete documentation
2. **Explore source code** - Well-commented modules
3. **Run tests** - Understand each system
4. **Modify and experiment** - Learn by doing
5. **Add custom content** - Create your own features

## 💡 Tips

- Use browser DevTools (F12) for debugging
- Check console.log output for game events
- Modify `Constants.js` for easy config changes
- Test changes with unit tests
- Start small, test often

## 🆘 Getting Help

1. Check `README.md` for detailed docs
2. Read source code comments
3. Run relevant unit tests
4. Check browser console for errors
5. Review original C++ code in `Sources/Client/`

## 🎯 Common Tasks

### Change Game Resolution
```javascript
// In Constants.js
SCREEN: { WIDTH: 800, HEIGHT: 600 }
```

### Add Custom Character
```javascript
const char = new CharInfo('MyCharacter');
char.level = 50;
char.hp = 1000;
```

### Create Test Spell
```javascript
const spell = new Magic(999, 'Test', 'offensive', {
    manaCost: 10,
    damage: 999
});
```

---

**Happy coding! 🎮✨**

For detailed information, see `README.md`

