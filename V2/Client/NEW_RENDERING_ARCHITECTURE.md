# NEW CHARACTER RENDERING ARCHITECTURE

## 🎯 **DESIGN PRINCIPLE:**

**Each animation has its OWN rendering function matching the exact C++ DrawObject_On* function!**

NO REUSE of logic between animations - each is case-by-case implementation.

---

## 📁 **FILE STRUCTURE:**

### **CharacterRenderer.js**

```javascript
class CharacterRenderer {
    // Main render - delegates to specific animation
    async render(ctx, x, y, character, options) {
        switch(character.mode) {
            case 'idle': return await this.renderIdle(...);
            case 'attacking': return await this.renderAttack(...);
            case 'walking': return await this.renderWalk(...);
            case 'running': return await this.renderRun(...);
            case 'casting': return await this.renderMagic(...);
            case 'getitem': return await this.renderGetItem(...);
            case 'dying': return await this.renderDying(...);
            case 'dead': return await this.renderDead(...);
        }
    }
    
    // Each animation has ITS OWN renderer!
    async renderIdle() { /* C++ DrawObject_OnStop */ }
    async renderAttack() { /* C++ DrawObject_OnAttack */ }
    async renderWalk() { /* C++ DrawObject_OnMove */ }
    async renderRun() { /* C++ DrawObject_OnRun */ }
    async renderMagic() { /* C++ DrawObject_OnMagic */ }
    async renderGetItem() { /* C++ DrawObject_OnGetItem */ }
    async renderDying() { /* C++ DrawObject_OnDying */ }
    async renderDead() { /* C++ DrawObject_OnDead */ }
    
    // Shared layer rendering (after calculations are done)
    async renderEquipmentLayers() { /* C++ lines 8804-8888 */ }
}
```

---

## ✅ **IMPLEMENTED SO FAR:**

### **1. renderIdle() - C++ DrawObject_OnStop**
- Equipment frame: `(_tmp_cDir-1) * 8 + _tmp_cFrame`
- Weapon offset: 4
- Shield offset: 4
- Body pose: 5/6/7

### **2. renderMagic() - C++ DrawObject_OnMagic**
- Equipment frame: `(_tmp_cDir-1) * 16 + _tmp_cFrame` ← **16 frames/dir!**
- Weapon offset: -1 (none)
- Shield offset: -1 (none)
- Body pose: 8

### **3. renderGetItem() - C++ DrawObject_OnGetItem**
- Equipment frame: `(_tmp_cDir-1) * 4 + _tmp_cFrame` ← **4 frames/dir!**
- Weapon offset: -1 (none)
- Shield offset: -1 (none)
- Body pose: 9

### **4. renderWalk/Run/Attack/Dying/Dead**
- Currently use `renderGeneric()` as temporary fallback
- **TODO**: Implement each with exact C++ logic

---

## 🔑 **KEY FIXES APPLIED:**

### **Direction Conversion:**
```javascript
// In animation renderers:
const _tmp_cDir = character.direction + 1;  // 0-7 → 1-8

// In EquipmentSystem:
const cDir = dir;  // Already in C++ format (1-8)
```

### **Weapon Sprite ID Range:**
```javascript
// OLD: if (spriteId >= 3000 && spriteId < 3200)
// NEW: if (spriteId >= 3000 && spriteId < 3000 + 64*44)
```

### **Weapon vs Equipment Rendering:**
```javascript
// Weapons (direction in sprite ID):
weaponFrame = _tmp_cFrame;  // Just 0-7

// Equipment (direction in frame):
equipFrame = (_tmp_cDir-1) * framesPerDir + _tmp_cFrame;
```

---

## 📋 **TODO - Implement Remaining Animations:**

1. ❌ `renderAttack()` - Match C++ DrawObject_OnAttack (lines 10260-10800)
   - Equipment: 4 frames/dir
   - Weapon offset: varies (0/1 for frames 0-3, 5 for frames 4+)
   
2. ❌ `renderWalk()` - Match C++ DrawObject_OnMove (lines 11846-12025)
   - Equipment: 8 frames/dir
   - Weapon offset: 3
   
3. ❌ `renderRun()` - Match C++ DrawObject_OnRun (lines 16434-16850)
   - Equipment: 8 frames/dir
   - Weapon offset: 6
   
4. ❌ `renderDying()` - Match C++ DrawObject_OnDying (lines 11169-11550)
   - Equipment: 8 frames/dir
   - No weapon/shield
   - Pose switch at frame 6 (0 → 11)
   
5. ❌ `renderDead()` - Match C++ DrawObject_OnDead (lines 11554-11840)
   - Equipment: 8 frames/dir
   - No weapon/shield
   - Static at frame 7

---

**Each animation will be implemented separately based on its exact C++ code!** 🎯

