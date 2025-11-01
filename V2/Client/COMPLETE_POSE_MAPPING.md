# Complete Character Pose Mapping

## Critical Discovery

The animations were **completely misunderstood**! Here's the correct mapping from C++ source code:

---

## All 12 Character Poses (0-11)

### **Pose 0** - Relaxed/True Idle OR Being Hit (Phase 1, no weapon)
- **Used in**: `DrawObject_OnDamage` (being hit, no weapon)
- **Used in**: `DrawObject_OnDying` (dying, frames 0-5)
- **Also**: True relaxed idle pose when completely at rest
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame` OR `(dir-1) * 4 + frame` (context dependent)

### **Pose 1** - Being Hit (Phase 1, with weapon)
- **Used in**: `DrawObject_OnDamage` (being hit, with weapon)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 4 + frame`

### **Pose 2** - Walking (no weapon) OR Attacking (no weapon)
- **Used in**: `DrawObject_OnMove` (walking, no weapon)
- **Used in**: `DrawObject_OnAttackMove` (REAL attack animation, no weapon)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **Weapon offset**: 2, **Shield offset**: 2

### **Pose 3** - Walking (with weapon) OR Attacking (with weapon)
- **Used in**: `DrawObject_OnMove` (walking, with weapon)
- **Used in**: `DrawObject_OnAttackMove` (REAL attack animation, with weapon)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **Weapon offset**: 3, **Shield offset**: 3

### **Pose 4** - Running
- **Used in**: `DrawObject_OnRun`
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **Weapon offset**: 6, **Shield offset**: 6

### **Pose 5** - Standing/Combat Stance (peace mode, no weapon)
- **Used in**: `DrawObject_OnStop` (standing idle, no weapon equipped)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **No weapon/shield shown**

### **Pose 6** - Standing/Combat Stance (melee weapon)
- **Used in**: `DrawObject_OnStop` (standing idle, melee weapon equipped)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **Weapon offset**: 4, **Shield offset**: 4

### **Pose 7** - Standing/Combat Stance (bow weapon)
- **Used in**: `DrawObject_OnStop` (standing idle, bow equipped)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 8 + frame`
- **Weapon offset**: 4, **Shield offset**: 4

### **Pose 8** - Casting Magic
- **Used in**: `DrawObject_OnMagic`
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 16 + frame` ← **16 frames per direction!**
- **No weapon/shield shown during casting**

### **Pose 9** - Picking Up Item
- **Used in**: `DrawObject_OnGetItem`
- **Frames**: 4 (0-3)
- **Equipment frame**: `(dir-1) * 4 + frame` ← **Only 4 frames!**
- **No weapon/shield shown**

### **Pose 10** - Being Hit (Phase 2) OR Moving While Damaged
- **Used in**: `DrawObject_OnDamage` (being hit, frames 4-7, adjusted to 0-3)
- **Used in**: `DrawObject_OnDamageMove` (moving while damaged)
- **Frames**: 8 (0-7)
- **Equipment frame**: `(dir-1) * 4 + frame` OR `(dir-1) * 8 + frame` (context dependent)
- **Weapon offset**: 5 (in damage), 10 (in damage move)
- **Shield offset**: 5 (in damage), 10 (in damage move)

### **Pose 11** - Dying (Phase 2) / Dead
- **Used in**: `DrawObject_OnDying` (dying, frames 6-11, adjusted to 0-5)
- **Used in**: `DrawObject_OnDead` (static frame 7)
- **Frames**: 8 (0-7), but typically static at frame 7 for dead
- **Equipment frame**: `(dir-1) * 8 + frame`

---

## Animation to Pose Mappings

| Animation | C++ Function | Poses Used | Frame Formula |
|-----------|-------------|------------|---------------|
| **Stance/Stop** | `DrawObject_OnStop` | 5 (no weapon)<br>6 (melee)<br>7 (bow) | `(dir-1) * 8 + frame` |
| **Relaxed Idle** | (Manual) | 0 | `(dir-1) * 8 + frame` |
| **Attack** | `DrawObject_OnAttackMove` | 2 (no weapon)<br>3 (with weapon) | `(dir-1) * 8 + frame` |
| **Being Hit** | `DrawObject_OnDamage` | 0/1 (frames 0-3)<br>10 (frames 4-7) | `(dir-1) * 4 + cFrame` |
| **Walk** | `DrawObject_OnMove` | 2 (no weapon)<br>3 (with weapon) | `(dir-1) * 8 + frame` |
| **Run** | `DrawObject_OnRun` | 4 | `(dir-1) * 8 + frame` |
| **Cast Magic** | `DrawObject_OnMagic` | 8 | `(dir-1) * 16 + frame` |
| **Get Item** | `DrawObject_OnGetItem` | 9 | `(dir-1) * 4 + frame` |
| **Dying** | `DrawObject_OnDying` | 0 (frames 0-5)<br>11 (frames 6-11) | `(dir-1) * 8 + cFrame` |
| **Dead** | `DrawObject_OnDead` | 11 (frame 7 only) | `(dir-1) * 8 + 7` |

---

## Key Discoveries

### 1. **ATTACK ≠ OnDamage!**
- **What we THOUGHT was "Attack"**: `DrawObject_OnDamage` (being hit)
- **What ATTACK really is**: `DrawObject_OnAttackMove` (same poses as walking: 2/3!)

### 2. **"Idle" is Actually "Combat Stance"**
- **Pose 5/6/7** = Standing ready/combat stance (`DrawObject_OnStop`)
- **Pose 0** = True relaxed idle (not explicitly used in C++ but makes sense visually)

### 3. **Equipment Frame Calculations Vary!**
Not all animations use `(dir-1) * 8 + frame`:
- **Magic**: Uses `* 16` (16 frames per direction)
- **Get Item**: Uses `* 4` (only 4 frames total)
- **Being Hit**: Uses `* 4` (4 frames per direction)

### 4. **Weapon/Shield Offsets Are Animation-Specific**
Each animation has different weapon/shield sprite offsets:
| Animation | Weapon Offset | Shield Offset |
|-----------|---------------|---------------|
| Stance (5/6/7) | 4 | 4 |
| Walk (2/3) | 2 or 3 | 2 or 3 |
| Attack (2/3) | 2 or 3 | 2 or 3 |
| Run (4) | 6 | 6 |
| Being Hit (0/1→10) | 0/1 then 5 | 0/1 then 5 |
| Magic (8) | -1 (none) | -1 (none) |
| Get Item (9) | -1 (none) | -1 (none) |

---

## C++ Source References

| Function | Lines | Animation | Poses |
|----------|-------|-----------|-------|
| `DrawObject_OnStop` | 8573-8888 | Stance/Stop | 5/6/7 |
| `DrawObject_OnMove` | 11846-12025 | Walk | 2/3 |
| `DrawObject_OnRun` | 16434-16550 | Run | 4 |
| `DrawObject_OnMagic` | 9736-9986 | Cast Magic | 8 |
| `DrawObject_OnGetItem` | 9988-10255 | Get Item | 9 |
| `DrawObject_OnAttackMove` | 13122-13228 | **ATTACK** | 2/3 |
| `DrawObject_OnDamage` | 10232-10626 | Being Hit | 0/1→10 |
| `DrawObject_OnDamageMove` | 12589-12869 | Damaged Move | 10 |
| `DrawObject_OnDying` | 11169-11504 | Dying | 0→11 |
| `DrawObject_OnDead` | 11554-11805 | Dead | 11 |

---

## Implementation Status

### ✅ Fully Implemented
- Stance/Stop (Pose 5/6/7) - `renderIdle()`
- Relaxed Idle (Pose 0) - `renderRelaxed()`
- Cast Magic (Pose 8) - `renderMagic()`
- Get Item (Pose 9) - `renderGetItem()`
- **Attack (Pose 2/3)** - `renderAttackMove()` ✨ **NEW**
- **Being Hit (Pose 0/1→10)** - `renderDamage()` ✨ **NEW**

### 🔨 To Be Implemented
- Walk (Pose 2/3) - `renderWalk()` (currently using generic)
- Run (Pose 4) - `renderRun()` (currently using generic)
- Dying (Pose 0→11) - `renderDying()` (currently using generic)
- Dead (Pose 11) - `renderDead()` (currently using generic)

---

## Testing Checklist

### Attack Animation (NEW)
- [ ] Peace mode attack: Uses pose 2, weapon offset 2
- [ ] Combat mode attack: Uses pose 3, weapon offset 3
- [ ] Equipment synchronized with body
- [ ] Weapon/shield render correctly
- [ ] All 8 directions work

### Being Hit Animation (NEW)
- [ ] Frames 0-3: Pose 0 (no weapon) or 1 (with weapon)
- [ ] Frames 4-7: Switches to pose 10
- [ ] Equipment uses `(dir-1) * 4 + cFrame`
- [ ] Body uses adjusted cFrame (0-3 in both phases)
- [ ] All 8 directions work

### Relaxed Idle (NEW)
- [ ] Uses pose 0
- [ ] No weapon/shield shown
- [ ] Equipment renders correctly
- [ ] All 8 directions work

---

**Status**: ✅ Animations corrected! Attack and Being Hit are now properly separated.

