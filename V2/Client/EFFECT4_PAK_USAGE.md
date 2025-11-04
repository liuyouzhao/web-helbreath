# effect4.pak Sprite Usage Guide

## 📦 PAK File Info

**File:** `effect4.pak`  
**Loading:** `MakeEffectSpr("effect4", 19, 5, FALSE)`  
**Sprite Indices:** 19-23 (5 sprites total)

---

## 🎯 Sprite Usage Breakdown

### **Sprite Index 19** (effect4.pak sprite #0)
**Effect Type:** 33  
**Usage:** Unknown magic effect  
**Code Reference:** `Game.cpp:6824-6831`
```cpp
case 33:
    m_pEffectSpr[19]->PutTransSpriteRGB(dX, dY, cTempFrame, iDvalue, iDvalue, iDvalue, dwTime);
```

---

### **Sprite Index 20** (effect4.pak sprite #1)
**Effect Type:** 40  
**Usage:** Unknown magic effect  
**Code Reference:** `Game.cpp:6852-6858`
```cpp
case 40:
    m_pEffectSpr[20]->PutTransSprite50_NoColorKey(dX, dY, cTempFrame, dwTime);
```

---

### **Sprite Index 21** (effect4.pak sprite #2)
**Effect Types:** 41-46  
**Usage:** **Ice Strike Effects** 🧊  
**Code Reference:** `Game.cpp:6860-6880`
```cpp
case 41: // Large Type 1, 2, 3, 4 Ice Strike
case 42:
case 43:
case 44:
case 45: // Small Type 1, 2
case 46:
    m_pEffectSpr[21]->PutFadeSprite(dX, dY, 48, dwTime);
    // ... animation code for ice strike effects
```

**Details:**
- Large ice strikes (types 41-44)
- Small ice strikes (types 45-46)
- Used for Ice Strike magic spell impacts

---

### **Sprite Index 22** (effect4.pak sprite #3)
**Effect Type:** 50  
**Usage:** Unknown area effect (with camera shake)  
**Code Reference:** `Game.cpp:6903-6917`
```cpp
case 50:
    if (cTempFrame <= 6) {
        m_pEffectSpr[22]->PutTransSpriteRGB(dX, dY, cTempFrame, iDvalue, iDvalue, iDvalue, dwTime);
    }
    else {
        iDvalue = -5*(cTempFrame - 6);
        m_pEffectSpr[22]->PutTransSpriteRGB(dX, dY, 6, iDvalue, iDvalue, iDvalue, dwTime);
    }
```

**Details:**
- Sound effect 47 plays
- Random camera shaking effect
- Possibly large explosion or impact

---

### **Sprite Index 23** (effect4.pak sprite #4)
**Usage:** **Poison Cloud Effect** ☠️  
**Dynamic Objects:** DEF_DYNAMICOBJECT_PCLOUD_BEGIN, PCLOUD_LOOP, PCLOUD_END  
**Code Reference:** `Game.cpp:2321-2332`
```cpp
case DEF_DYNAMICOBJECT_PCLOUD_BEGIN:  // 10
    m_pEffectSpr[23]->PutTransSprite50_NoColorKey(ix+(rand() % 2), iy+(rand() % 2), sDynamicObjectFrame, dwTime);
    break;

case DEF_DYNAMICOBJECT_PCLOUD_LOOP:   // 11
    m_pEffectSpr[23]->PutTransSprite50_NoColorKey(ix+(rand() % 2), iy+(rand() % 2), sDynamicObjectFrame+8, dwTime);
    break;

case DEF_DYNAMICOBJECT_PCLOUD_END:    // 12
    m_pEffectSpr[23]->PutTransSprite50_NoColorKey(ix+(rand() % 2), iy+(rand() % 2), sDynamicObjectFrame+16, dwTime);
    break;
```

**Details:**
- Three-stage poison cloud animation
- BEGIN: Initial frames
- LOOP: Middle frames (offset +8)
- END: Final dissipating frames (offset +16)
- Used for Create Poison Cloud spell or poison effects

---

## 📊 Summary Table

| Sprite Index | PAK Sprite # | Effect Type | Usage | Verified |
|--------------|--------------|-------------|-------|----------|
| 19 | #0 | 33 | Unknown magic effect | - |
| 20 | #1 | 40 | Unknown area effect | - |
| 21 | #2 | 41-46 | **Ice Strike** 🧊 | ✅ |
| 22 | #3 | 50 | Unknown explosion/impact | - |
| 23 | #4 | Dynamic | **Poison Cloud** ☠️ | ✅ |

---

## 🔍 How to View in PAK Viewer

1. Open `pak-viewer.html`
2. Select `effect4.pak` from dropdown
3. Filter: `0-4` (to see all 5 sprites)
4. Look for:
   - Sprite #2 → Ice strike effect
   - Sprite #4 → Poison cloud effect (green/purple cloud)

---

## 🎮 Related Magic Spells

### Ice Strike Spells
- Effect types 41-46 use effect4.pak sprite #2
- Large ice strikes (41-44) and small ice strikes (45-46)
- Also related to Ice Elemental summons

### Poison Cloud
- Dynamic object types 10-12 (PCLOUD_BEGIN, LOOP, END)
- Uses effect4.pak sprite #4
- Three-stage animation (begin → loop → end)

### Blizzard (NOT effect4)
- Effect types 47-49 use different sprites (m_pEffectSpr[47-49])
- Loaded from effect7.pak

---

**Research Date:** 2025-11-04  
**Verified:** Ice Strike and Poison Cloud effects confirmed from C++ code

