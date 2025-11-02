# Corrected Sprite Structure - Based on Actual C++ Code

## Critical Corrections

### ❌ **Previous Assumptions (WRONG):**
- Body PAKs contain 120 sprites (15 poses × 8 directions)
- Hair sprites have "12 sprites per pose" meaning 12 images combined

### ✅ **Actual Reality (from Game.cpp):**
- **Body PAKs contain 96 sprites** (12 poses × 8 directions)
- **Hair sprites**: ONE sprite = ONE image = ONE hair style at ONE pose

---

## Body Sprites - CORRECTED

### **Source Code Evidence:**
```cpp
// Sources/Client/Game.cpp lines 3257-3270
MakeSprite("Bm", 500 + 15*8*0, 96, TRUE);  // Black Man - 96 sprites!
MakeSprite("Wm", 500 + 15*8*1, 96, TRUE);  // White Man - 96 sprites!
MakeSprite("Ym", 500 + 15*8*2, 96, TRUE);  // Yellow Man - 96 sprites!
MakeSprite("Bw", 500 + 15*8*3, 96, TRUE);  // Black Woman - 96 sprites!
MakeSprite("Ww", 500 + 15*8*4, 96, TRUE);  // White Woman - 96 sprites!
MakeSprite("Yw", 500 + 15*8*5, 96, TRUE);  // Yellow Woman - 96 sprites!
```

### **Corrected Structure:**
```javascript
{
    pakName: 'Wm.pak',
    startId: 620,
    count: 96,        // ✅ CORRECTED from 120
    poses: 12,        // ✅ CORRECTED from 15
    directions: 8
}
```

### **Why 96, not 120?**
- **Sprite ID range**: 500 + (15*8*typeOffset) suggests 15 poses
- **Actual PAK content**: Only 96 images = 12 poses × 8 directions
- **Missing poses**: Poses 12-14 are NOT in the base body PAKs

### **Total Body Sprites:**
- **Before (wrong)**: 6 types × 120 = 720 sprites
- **After (correct)**: 6 types × 96 = **576 sprites**

---

## Hair Sprites - CORRECTED

### **Source Code Evidence:**
```cpp
// Sources/Client/Game.cpp lines 3438-3449
m_hPakFile = CreateFile("sprites\\Mhr.pak", ...);
for (i = 0; i < 12; i++) m_pSprite[DEF_SPRID_HAIR_M + i + 15*0] = new CSprite(..., i + 12*0, TRUE);
for (i = 0; i < 12; i++) m_pSprite[DEF_SPRID_HAIR_M + i + 15*1] = new CSprite(..., i + 12*1, TRUE);
// ... 8 poses total (15*0 through 15*7)
```

### **What This Means:**
- **PAK index formula**: `pakIndex = hairStyle + (12 * pose)`
- **12 hair styles per pose** (i = 0 to 11)
- **8 poses total** (pose 0-7)
- **Each sprite = ONE image** representing ONE hair style at ONE pose

### **Corrected Structure:**
```javascript
{
    pakName: 'Mhr.pak',
    startId: 1600,
    count: 96,               // 12 styles × 8 poses
    gender: 'male',
    stylesPerPose: 12,       // ✅ 12 different hair styles available
    poses: 8                 // ✅ 8 poses (not 15)
}
```

### **Example:**
- **Hair style 5, pose 3:**
  - PAK index = 5 + (12 * 3) = 41
  - Game sprite ID = 1600 + 5 + (15 * 3) = 1650
  - ONE image loaded from PAK index 41

### **Total Hair Sprites:**
- 2 genders × 96 images = **192 sprites**

---

## CharacterSpriteManager - CORRECTED

### **Loading Strategy:**

**Body sprites:**
```javascript
// Load 12 poses × 8 directions = 96 images
for (let pose = 0; pose < 12; pose++) {
    for (let dir = 0; dir < 8; dir++) {
        const pakIndex = pose * 8 + dir;
        const sprite = await pak.loadImage(pakIndex);
        // Key: "body:gender:skin:pose:direction"
        const key = "body:male:white:5:0";
        sprites.set(key, sprite);
    }
}
```

**Hair sprites:**
```javascript
// Load 12 styles × 8 poses = 96 images
for (let pose = 0; pose < 8; pose++) {
    for (let hairStyle = 0; hairStyle < 12; hairStyle++) {
        const pakIndex = hairStyle + (12 * pose);
        const sprite = await pak.loadImage(pakIndex);  // ONE image!
        // Key: "hair:gender:hairStyle:pose"
        const key = "hair:male:5:3";
        sprites.set(key, sprite);
    }
}
```

---

## Corrected Statistics

| Sprite Type | PAKs | Images per PAK | Total Sprites |
|-------------|------|----------------|---------------|
| Bodies      | 6    | 96             | **576**       |
| Hair        | 2    | 96             | **192**       |
| **TOTAL**   | 8    | -              | **768**       |

**Before (wrong)**: 912 sprites
**After (correct)**: **768 sprites**

---

## Key Takeaways

### **1. Each Sprite = ONE Image**
- ❌ NOT: One sprite contains multiple poses/styles
- ✅ YES: One sprite = one specific combination (e.g., male white body, pose 5, direction 0)

### **2. PAK Contents ≠ Sprite ID Range**
- **Sprite ID range**: 500-619 (120 IDs for Bm)
- **Actual PAK content**: 96 images
- **Gap**: Poses 12-14 exist in sprite ID space but NOT in base body PAKs

### **3. Read Source Code, Don't Guess!**
- ✅ `MakeSprite("Wm", ..., 96, ...)` → 96 is the actual count
- ✅ PAK file inspection confirms 96 images
- ❌ Formula math (15*8=120) ≠ Reality (96 images)

---

## Files Corrected

✅ **CharacterPakMapping.js** - Updated counts to 96, poses to 12/8
✅ **CharacterSpriteManager.js** - Updated loading logic and stats
✅ **Deleted** index.html (not needed)
✅ **Deleted** test-character.html (not needed)

---

## Summary

**The Truth (from actual C++ code):**
- Body sprites: 6 PAKs × 96 images = 576 sprites
- Hair sprites: 2 PAKs × 96 images = 192 sprites
- **Total: 768 sprites** (not 912!)

**Each sprite = ONE image from the PAK file!**

