# PAK Ground Truth Mapping - Body Only Mode

## ✅ EQUIPMENT RENDERING DISABLED

All equipment rendering is **temporarily disabled** to verify body animations are correct.

Only the naked body sprite is being rendered for all animations.

---

## Correct Pose Mapping (from Ym.pak analysis)

**Total sprites in Ym.pak: 96**

### Body Animation Structure:

| PAK Indices | Pose # | Animation | Weapon Status | Frames |
|-------------|--------|-----------|---------------|--------|
| **0-7** | 0 | Idle peaceful | No weapon | 8 (1 per direction) |
| **8-15** | 1 | Idle violent/combat | With weapon | 8 (1 per direction) |
| **16-23** | 2 | Walk peaceful | No weapon | 8 (1 per direction) |
| **24-31** | 3 | Walk violent | With weapon | 8 (1 per direction) |
| **32-39** | 4 | Run | Any | 8 (1 per direction) |
| **40-47** | 5 | Attack peaceful | No weapon | 8 (1 per direction) |
| **48-55** | 6 | Attack violent | Melee weapon | 8 (1 per direction) |
| **56-63** | 7 | Bow shooting | Bow weapon | 8 (1 per direction) |
| **64-71** | 8 | Casting magic | Any | 8 (1 per direction) |
| **72-79** | 9 | Getting items | Any | 8 (1 per direction) |
| **80-87** | 10 | Being damaged | Any | 8 (1 per direction) |
| **88-95** | 11 | Dying | Any | 8 (1 per direction) |

---

## Key Corrections Made

### 1. **IDLE was ATTACK** ❌→✅
- **Was**: Poses 5/6/7 labeled as "Idle/Stance"
- **Now**: Poses 0/1 correctly used for Idle
- PAK 0-7 (peaceful idle) or 8-15 (combat idle)

### 2. **ATTACK was WALKING** ❌→✅
- **Was**: Using poses 2/3 (walking poses) for attack
- **Now**: Poses 5/6/7 correctly used for Attack
- PAK 40-47 (peaceful attack), 48-55 (violent attack), 56-63 (bow)

### 3. **All animations simplified to single poses**
- No more mid-animation pose switching
- Each animation = 1 pose = 8 frames (1 per direction)
- Exception: "Dead" uses frame 7 of Dying pose (static)

---

## Animation Frame Structure

### Each Pose Contains:
- **8 sprites** total (one for each direction)
- **Direction mapping**: 0=N, 1=NE, 2=E, 3=SE, 4=S, 5=SW, 6=W, 7=NW
- **Frame index within pose**: Always 0 (static pose per direction)

### Character Animation:
When character animates, we:
1. Stay in same pose (e.g., Pose 5 for peaceful attack)
2. Show different directions as character rotates (sprites 40-47)
3. Frame animation comes from sprite's internal frames (if any)

---

## Current Implementation

### `Character.js` - Pose Selection:
```javascript
case 'idle':
    this.currentPose = hasWeapon ? 1 : 0;  // Poses 0-1
    
case 'attacking':
    if (!hasWeapon) this.currentPose = 5;   // Pose 5
    else if (isBow) this.currentPose = 7;   // Pose 7
    else this.currentPose = 6;              // Pose 6
    
case 'walking':
    this.currentPose = hasWeapon ? 3 : 2;   // Poses 2-3
    
case 'running':
    this.currentPose = 4;                   // Pose 4
    
case 'casting':
    this.currentPose = 8;                   // Pose 8
    
case 'getitem':
    this.currentPose = 9;                   // Pose 9
    
case 'damaged':
    this.currentPose = 10;                  // Pose 10
    
case 'dying':
    this.currentPose = 11;                  // Pose 11
```

### `CharacterRenderer.js` - Body Only Rendering:
```javascript
async renderEquipmentLayers(...) {
    // ========== BODY ONLY MODE ==========
    bodySprite.draw(ctx, x, y, _tmp_cFrame, { r: 0, g: 0, b: 0 }, scale);
    return true;
    // All equipment code commented out
}
```

---

## Testing Checklist (Body Only)

### ✅ Verify Each Animation:
- [ ] **Idle peaceful** (Pose 0): All 8 directions, smooth rotation
- [ ] **Idle violent** (Pose 1): All 8 directions, smooth rotation
- [ ] **Walk peaceful** (Pose 2): All 8 directions, smooth rotation
- [ ] **Walk violent** (Pose 3): All 8 directions, smooth rotation
- [ ] **Run** (Pose 4): All 8 directions, smooth rotation
- [ ] **Attack peaceful** (Pose 5): All 8 directions, smooth rotation
- [ ] **Attack violent** (Pose 6): All 8 directions, smooth rotation
- [ ] **Bow shooting** (Pose 7): All 8 directions, smooth rotation
- [ ] **Casting magic** (Pose 8): All 8 directions, smooth rotation
- [ ] **Getting items** (Pose 9): All 8 directions, NO black pixels
- [ ] **Being damaged** (Pose 10): All 8 directions, smooth rotation
- [ ] **Dying** (Pose 11): All 8 directions, smooth rotation

### Known Issues to Check:
- [ ] Getting items: User reported "some frames have black pixels for all the body"
- [ ] All animations: Verify no missing frames, no rendering artifacts
- [ ] All animations: Body should be fully visible, no transparency issues

---

## Next Steps

Once body animations are verified as 100% correct:

1. **Get equipment sprite IDs and offsets from user**
   - Weapon offsets for each animation
   - Shield offsets for each animation
   - Armor/equipment offsets for each animation
   - Equipment frame calculation formulas

2. **Re-enable equipment rendering** with correct mappings

3. **Test full character rendering** with all equipment layers

---

## Files Modified

1. **`V2/Client/src/entities/Character.js`**
   - Complete pose mapping rewrite based on PAK data
   - Removed "relaxed" mode
   - Removed pose-switching logic for dying
   - All animations now use single poses

2. **`V2/Client/src/entities/CharacterRenderer.js`**
   - Equipment rendering completely disabled
   - Body-only rendering mode active
   - All equipment code commented out

3. **`V2/Client/test-load-character.html`**
   - Updated animation dropdown with correct pose labels
   - Removed "relaxed" option
   - Updated pose numbers in UI labels
   - Removed pose pre-loading logic

---

**Status**: 🔧 BODY ONLY MODE - Ready for animation verification

