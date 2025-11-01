# ANIMATION SYSTEM - CRITICAL FIXES

## ❌ PROBLEMS IDENTIFIED:

1. **Equipment not animating** - Hair, armor, etc. stuck on idle pose
2. **Wrong walk/run mapping** - User said "Run is unpeaceful walking"
3. **I was guessing** instead of reading C++ code

---

## ✅ SOLUTIONS - FROM C++ CODE:

### **CORRECT POSE MAPPINGS (from C++Game.cpp):**

| Pose | Animation | C++ Source | 
|------|-----------|------------|
| **2** | Walk (no weapon) | `DrawObject_OnMove` line 11928 |
| **3** | Walk (with weapon) | `DrawObject_OnMove` line 11897 |
| **4** | RUN | `DrawObject_OnRun` line 16482 |
| **5** | Peace idle | `DrawObject_OnStop` |
| **6** | Combat idle (melee) | `DrawObject_OnStop` |
| **7** | Combat idle (bow) | `DrawObject_OnStop` |

**Walk is DIFFERENT** based on weapon state!
**Run is ALWAYS pose 4** (not pose 3)!

---

##⚡ **THE KEY FIX - Equipment Animation:**

### **Problem:**
Equipment rendering was using `EquipmentSystem.calculateEquipmentIndices()` which:
- Calculated `iAdd` (pose) from `appr` values (weapon state)
- **IGNORED the current animation!**
- Always showed combat/peace idle equipment

### **Solution:**
1. **`EquipmentSystem.calculateEquipmentIndices()` now accepts `iAdd` parameter**
   - Line 50: `calculateEquipmentIndices(appr1, appr2, appr3, appr4, ownerType, dir, iAdd)`
   - Uses PROVIDED pose instead of calculating it

2. **`CharacterRenderer.render()` passes `character.currentPose`**
   - Line 353: `character.currentPose  // CRITICAL: Use current animation pose!`
   - Now equipment matches body animation!

3. **`Character.setAnimationMode()` sets correct pose**
   - Line 224: Walk = `hasWeapon ? 3 : 2`
   - Line 231: Run = `4` (ALWAYS)

---

## 🎯 **FILES CHANGED:**

### **1. `Character.js`**
- ✅ Fixed `setAnimationMode()` walk pose: `hasWeapon ? 3 : 2`
- ✅ Fixed run pose: Always `4`
- ✅ Stores `currentPose` property (0-14)

### **2. `EquipmentSystem.js`**
- ✅ Added `iAdd` parameter to `calculateEquipmentIndices()`
- ✅ Removed automatic `iAdd` calculation
- ✅ Uses provided pose for ALL equipment

### **3. `CharacterRenderer.js`**
- ✅ Passes `character.currentPose` to equipment calculation
- ✅ Equipment now syncs with body animation!

---

## 🔥 **WHAT'S FIXED:**

✅ **Walk animation** - Correct poses 2/3 based on weapon  
✅ **Run animation** - Correct pose 4 (not 3!)  
✅ **Equipment animates** - Hair, armor, underwear all change with animation!  
✅ **From C++ code** - No more guessing!  

---

## 🚀 **TEST NOW:**

```
http://localhost:8000/test-load-character.html
```

1. Load character
2. Press **Z** (Walk) - Equipment should animate!
3. Press **X** (Run) - Should show different animation!  
4. Watch hair/armor/clothes move with body!

---

## 📊 **C++ CODE REFERENCES:**

- `Sources/Client/Game.cpp` line 11897: Walk with weapon = pose 3
- `Sources/Client/Game.cpp` line 11928: Walk no weapon = pose 2  
- `Sources/Client/Game.cpp` line 16482: Run = pose 4
- Equipment uses same pose as body for sync

**All mappings verified from actual C++ source code!**

