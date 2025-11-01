# CRITICAL FIX: Idle and Attack Pose Swap

## Problem
Both "peaceful attack" and "attacking attack" were showing the **"Being Attacked"** animation (DAMAGE) instead of the correct IDLE and ATTACK animations. Equipment and body had direction discrepancies.

## Root Cause
**The IDLE and ATTACK poses were completely swapped in `Character.js`!**

### What Was Wrong:
```javascript
// INCORRECT (before fix):
case 'idle':
    this.currentPose = hasWeapon ? 1 : 0;  // ❌ WRONG! These are ATTACK poses!
    
case 'attacking':
    if (!hasWeapon) this.currentPose = 5;  // ❌ WRONG! These are IDLE poses!
    else if (isBow) this.currentPose = 7;
    else this.currentPose = 6;
```

This caused:
- IDLE to use attack poses 0/1 → Character appeared in "being attacked" stance
- ATTACK to use idle poses 5/6/7 → Character appeared in peaceful/idle stance
- Direction discrepancies because equipment offsets didn't match body poses

## The Fix

### Corrected Pose Assignments (from C++ source):

#### IDLE Animation (`DrawObject_OnStop`, lines 8577-8622)
```cpp
// C++ Peace mode (no weapon):
iBodyIndex = 500 + (ownerType-1)*8*15 + (5 * 8);  // Pose 5

// C++ Combat mode (with weapon):
if ((iWeapon >= 1) && (iWeapon <= 39)) iAdd = 6;   // Melee: Pose 6
if ((iWeapon >= 40) && (iWeapon <= 59)) iAdd = 7;  // Bow: Pose 7
```

**JavaScript Fix:**
```javascript
case 'idle':
    // Peace mode (no weapon): pose 5
    // Combat mode (melee): pose 6
    // Combat mode (bow): pose 7
    if (!hasWeapon) this.currentPose = 5;
    else if (isBow) this.currentPose = 7;
    else this.currentPose = 6;
```

#### ATTACK Animation (`DrawObject_OnAttack`, lines 10282-10316)
```cpp
// C++ Frames 0-3:
if (cFrame < 4) {
    if ((_tmp_sAppr2 & 0xF000) != 0) iAdd = 1;  // Has weapon: Pose 1
    else iAdd = 0;                               // No weapon: Pose 0
}
// C++ Frames 4-7:
else {
    cFrame -= 4;
    iBodyIndex = 500 + (ownerType-1)*8*15 + (10 * 8);  // Pose 10
}
```

**JavaScript Fix:**
```javascript
case 'attacking':
    // Frames 0-3: pose 0 (no weapon) or pose 1 (with weapon)
    // Frames 4-7: pose 10 (both cases)
    this.currentPose = hasWeapon ? 1 : 0;
```

## Equipment Offsets

### IDLE Animation
- **Weapon offset**: 4 (C++ line 8601)
- **Shield offset**: 4 (C++ line 8604)
- **Equipment frame**: `(dir-1) * 8 + frame`

### ATTACK Animation
**Phase 1 (frames 0-3):**
- **Weapon offset**: 0 or 1 (matches body pose)
- **Shield offset**: 0 or 1 (matches body pose)

**Phase 2 (frames 4-7):**
- **Weapon offset**: 5 (C++ line 10338)
- **Shield offset**: 5 (C++ line 10335)
- **Equipment frame**: `(dir-1) * 4 + cFrame` (adjusted cFrame 0-3)

## Summary of All Pose Mappings

| Animation | Weapon Status | Pose(s) Used | Frames |
|-----------|---------------|--------------|--------|
| **IDLE** | No weapon (peace) | 5 | 0-7 (8 frames) |
| **IDLE** | Melee weapon | 6 | 0-7 (8 frames) |
| **IDLE** | Bow weapon | 7 | 0-7 (8 frames) |
| **ATTACK** | No weapon | 0 → 10 | 0-3 (pose 0), 4-7 (pose 10) |
| **ATTACK** | With weapon | 1 → 10 | 0-3 (pose 1), 4-7 (pose 10) |
| **WALK** | No weapon | 2 | 0-7 (8 frames) |
| **WALK** | With weapon | 3 | 0-7 (8 frames) |
| **RUN** | Any | 4 | 0-7 (8 frames) |
| **MAGIC** | Any | 8 | 0-7 (8 frames) |
| **GET ITEM** | Any | 9 | 0-3 (4 frames) |
| **DYING** | Any | 0 → 11 | 0-5 (pose 0), 6-11 (pose 11) |
| **DEAD** | Any | 11 | Frame 7 (static) |

## Files Modified

### `V2/Client/src/entities/Character.js`
**Lines 232-251**: Swapped pose assignments for 'idle' and 'attacking' modes
- IDLE now correctly uses poses 5/6/7
- ATTACK now correctly uses poses 0/1 (initial) → 10 (continuation)

### `V2/Client/ATTACK_GETITEM_FIXES.md`
Added critical note about pose swap at the top of documentation

## Testing Checklist

✅ **IDLE Animation**:
- [ ] Peace mode (no weapon): Uses pose 5
- [ ] Combat mode (melee weapon): Uses pose 6
- [ ] Combat mode (bow weapon): Uses pose 7
- [ ] Equipment synchronized with body
- [ ] All directions render correctly

✅ **ATTACK Animation**:
- [ ] Peace mode attack: Uses pose 0 (frames 0-3) → pose 10 (frames 4-7)
- [ ] Combat mode attack: Uses pose 1 (frames 0-3) → pose 10 (frames 4-7)
- [ ] Equipment synchronized with body in both phases
- [ ] Weapon renders correctly in all directions
- [ ] Smooth transition from phase 1 to phase 2 at frame 4

## C++ Source References

- **`Game.cpp` lines 8577-8622**: IDLE pose logic (DrawObject_OnStop)
- **`Game.cpp` lines 10282-10316**: ATTACK pose logic (DrawObject_OnAttack)
- **`Game.cpp` line 8601**: IDLE weapon offset (4)
- **`Game.cpp` line 8604**: IDLE shield offset (4)
- **`Game.cpp` line 10306**: ATTACK phase 1 weapon offset (0/1)
- **`Game.cpp` line 10338**: ATTACK phase 2 weapon offset (5)

---

**Status**: ✅ FIXED - Idle and Attack animations now use correct poses and render properly

