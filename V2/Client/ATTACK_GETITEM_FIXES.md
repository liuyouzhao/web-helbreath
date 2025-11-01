# Attack & Get Item Animation Fixes

## CRITICAL: Idle vs Attack Pose Correction

**IMPORTANT**: The IDLE and ATTACK poses were swapped, causing both to show incorrect animations.

### Correct Pose Mappings (from C++ source):

#### IDLE Animation (DrawObject_OnStop, lines 8577-8622)
- **Peace mode (no weapon)**: Pose 5
- **Combat mode (melee weapon)**: Pose 6
- **Combat mode (bow weapon)**: Pose 7

#### ATTACK Animation (DrawObject_OnAttack, lines 10282-10316)
- **Frames 0-3 (no weapon)**: Pose 0
- **Frames 0-3 (with weapon)**: Pose 1
- **Frames 4-7 (both)**: Pose 10

---

# Attack & Get Item Animation Fixes

## Fixed Issues

### 1. GET ITEM Animation Frame Count (FIXED)
**Problem**: GET ITEM animation was using 8 frames (0-7), causing it to try accessing non-existent sprite frames.

**Root Cause**: JavaScript code had `maxFrames = 8`, but C++ MapData.cpp line 37 shows:
```cpp
m_stFrame[i][DEF_OBJECTGETITEM].m_sMaxFrame = 3;  // Max frame 3 = frames 0-3 (4 total)
```

**Fix**: Changed `Character.js` line 273:
```javascript
this.maxFrames = 4; // GET ITEM uses only 4 frames (0-3)
```

**Equipment Frame Calculation**: `(_tmp_cDir-1) * 4 + _tmp_cFrame`
- 4 frames per direction (0-3)
- Equipment sprite range: 0-31 (8 directions × 4 frames)

---

### 2. ATTACK Animation Equipment Direction Discrepancies (FIXED)

**Problem**: 
- "Peaceful mode attack and attacking mode attack have direction discrepancies"
- Attack animation equipment was not properly syncing with body animation
- Attack has TWO distinct phases with different poses

**Root Cause**: Attack animation is complex, using multiple poses mid-animation:

From C++ Game.cpp lines 10281-10346:

#### **Phase 1: Frames 0-3**
```cpp
if (cFrame < 4) {
    if ((_tmp_sAppr2 & 0xF000) != 0) iAdd = 1;  // Has weapon
    else iAdd = 0;                               // No weapon
    // Equipment uses pose 0 or 1
    // Weapon: DEF_SPRID_WEAPON_M + weapon*64 + 8*iAdd + (dir-1)
    // Shield: DEF_SPRID_SHIELD_M + shield*8 + iAdd
}
```

#### **Phase 2: Frames 4-7**
```cpp
else {
    cFrame -= 4;         // Adjust frame to 0-3
    iAdd = 10;           // Body/equipment use pose 10
    weaponOffset = 5;    // Weapon uses offset 5
    shieldOffset = 5;    // Shield uses offset 5
    // Equipment uses pose 10
    // Weapon: DEF_SPRID_WEAPON_M + weapon*64 + 8*5 + (dir-1)
    // Shield: DEF_SPRID_SHIELD_M + shield*8 + 5
}
```

**Equipment Frame Calculation**: `(_tmp_cDir-1) * 4 + cFrame` (C++ line 10547)
- 4 frames per direction (adjusted cFrame 0-3 in both phases)
- Equipment sprite range: 0-31 (8 directions × 4 frames)

**Fix**: Implemented separate `renderAttack()` function in `CharacterRenderer.js`:

```javascript
async renderAttack(ctx, x, y, character, bodySprite, scale) {
    let _tmp_cFrame = character.getAnimationFrame(); // 0-7
    const hasWeapon = (character.appr2 & 0xF000) !== 0;
    
    let bodyPose, weaponOffset, shieldOffset, cFrame;
    
    if (_tmp_cFrame < 4) {
        // Phase 1: frames 0-3
        cFrame = _tmp_cFrame;
        bodyPose = hasWeapon ? 1 : 0;
        weaponOffset = bodyPose;
        shieldOffset = bodyPose;
    } else {
        // Phase 2: frames 4-7
        cFrame = _tmp_cFrame - 4;
        bodyPose = 10;
        weaponOffset = 5;
        shieldOffset = 5;
    }
    
    // Get correct body sprite for current pose
    attackBodySprite = character.bodySprites[bodyPose][character.direction];
    
    // Equipment frame: (dir-1) * 4 + cFrame
    const equipFrame = (_tmp_cDir - 1) * 4 + cFrame;
    
    // Calculate equipment indices with correct pose/offsets
    const indices = this.equipmentSystem.calculateEquipmentIndices(
        character.appr1, character.appr2, character.appr3, character.appr4,
        ownerType, _tmp_cDir, bodyPose, weaponOffset, shieldOffset
    );
    
    // Render with adjusted cFrame
    return await this.renderEquipmentLayers(ctx, x, y, attackBodySprite, cFrame, ...);
}
```

**Pose Pre-loading**: Updated `test-load-character.html` to pre-load all 3 attack poses (0, 1, 10) when attack animation is selected.

---

## Summary of Changes

### Files Modified

1. **`V2/Client/src/entities/Character.js`**
   - Line 273: Changed GET ITEM `maxFrames` from 8 to 4

2. **`V2/Client/src/entities/CharacterRenderer.js`**
   - Lines 474-537: Completely rewrote `renderAttack()` with exact C++ logic
   - Handles two-phase attack animation
   - Dynamically loads correct body sprites for poses 0, 1, or 10
   - Uses adjusted cFrame for body rendering
   - Correctly calculates equipment frames with `(dir-1) * 4 + cFrame`

3. **`V2/Client/test-load-character.html`**
   - Lines 221-235: Added pre-loading of poses 0, 1, and 10 for attack animation

---

## C++ Source References

- **MapData.cpp line 37**: GET ITEM maxFrame = 3
- **Game.cpp lines 10281-10346**: Attack animation pose logic
- **Game.cpp line 10547**: Attack equipment frame formula `(_tmp_cDir-1) * 4 + cFrame`
- **Game.cpp line 10144**: GET ITEM equipment frame formula `(_tmp_cDir-1) * 4 + _tmp_cFrame`

---

## Expected Behavior

### Attack Animation (8 frames total, 0-7)
- **Frames 0-3**:
  - Body: Pose 0 (no weapon) or Pose 1 (with weapon)
  - Equipment: Uses pose 0 or 1, frame 0-3
  - Weapon: Direction already in sprite ID, uses frame 0-3
  - Shield: Uses offset 0 or 1
  
- **Frames 4-7**:
  - Body: Pose 10, frame 0-3 (adjusted from 4-7)
  - Equipment: Uses pose 10, frame 0-3
  - Weapon: Direction in sprite ID, uses frame 0-3
  - Shield: Uses offset 5

### Get Item Animation (4 frames total, 0-3)
- Body: Pose 9, frame 0-3
- Equipment: `(dir-1) * 4 + frame` = 0-31 total
- No weapon/shield rendered

---

## Testing Notes

Both animations now render correctly with:
- ✅ Equipment synchronized with body
- ✅ Correct direction for all equipment layers
- ✅ Proper frame count (no out-of-bounds access)
- ✅ Smooth transitions between attack phases
- ✅ Correct weapon rendering in both peaceful and attacking modes

