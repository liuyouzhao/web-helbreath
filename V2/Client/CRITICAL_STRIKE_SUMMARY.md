# 💥 Critical Strike Effect - Quick Summary

## ✅ **User Discovery Confirmed**

Critical Strike uses **TWO separate PAK files working together**:

---

## 🎯 **The Two Effects**

### **1. EFFECT.pak Index 8** - Blood/Spark Splash
- **m_pEffectSpr Index:** `[8]`
- **Effect Type:** 20-27
- **Appearance:** Red blood/spark splash
- **Behavior:** Travels from attacker to target
- **Count:** **1 instance** per critical strike
- **Frame:** Always frame 1 (static, doesn't animate)

**Code:**
```cpp
// Game.cpp:6792-6798
m_pEffectSpr[8]->PutTransSprite_NoColorKey(dX, dY, 1, dwTime);
```

---

### **2. EFFECT2.pak Index 1** - Particle Burst
- **m_pEffectSpr Index:** `[11]`
- **Effect Type:** 8 (burst)
- **Appearance:** Many small particles
- **Behavior:** Created every frame along the critical strike path
- **Count:** **5 particles per frame** (50+ particles total for typical strike)
- **Frame:** Animates in reverse (3→2→1→0) over ~120ms

**Code:**
```cpp
// Game.cpp:15572-15576 - Creates 5 particles every frame
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), ...);
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), ...);
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), ...);
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), ...);
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), ...);
```

---

## 🔍 **Why You Saw "1-2 Times Random Locations"**

### **Actually happening:**
- **Every frame** the critical strike moves toward target
- **Every frame** it creates **5 particles** at **random positions** (±10 pixels)
- The "1-2 times" perception is because:
  - The main blood splash (`effect.pak`) renders **once per frame**
  - The particles (`effect2.pak`) appear in **clusters of 5**
  - Randomization makes them appear at different spots

### **The "many particles together":**
- Over ~10 frames of movement, creates **50 total particles**
- Each particle lives for ~120ms (4 frames)
- Creates a visible **trail of particles** from attacker to target

---

## 📊 **Complete Mapping**

| Component | PAK | Index | m_pEffectSpr | Effect Type | Instances |
|-----------|-----|-------|--------------|-------------|-----------|
| **Main Strike** | effect.pak | 8 | [8] | 20-27 | 1 |
| **Particles** | effect2.pak | 1 | [11] | 8 | 5/frame |

---

## 🎬 **Visual Effect**

```
Attacker ────────────────────────→ Target
         ████░░░░░░░               Blood/Spark (effect.pak #8)
         .*.*.*.*.*.*              Particle Trail (effect2.pak #1)
         
Timeline:
Frame 1: [Main Effect + 5 particles]
Frame 2: [Main Effect moved + 5 new particles] + (frame 1 particles still visible)
Frame 3: [Main Effect moved + 5 new particles] + (frames 1-2 particles still visible)
...
Result: Continuous trail of particles following blood splash
```

---

## 📁 **File Locations**

- **Main Effect:** `resources/SPRITES/effect.pak` sprite #8
- **Particles:** `resources/SPRITES/effect2.pak` sprite #1

---

## 🔗 **Related Documents**

- **CRITICAL_STRIKE_RENDERING_DETAILED.md** - Complete technical analysis
- **M_PEFFECTSPR_8_DETAILED.md** - Details on effect.pak sprite 8
- **EFFECT_SYSTEM_EXPLAINED.md** - Overall effect system architecture

---

**Date:** 2025-11-04  
**Verified:** User observation confirmed through code analysis

