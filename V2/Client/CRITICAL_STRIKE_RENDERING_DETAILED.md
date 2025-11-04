# 💥 Critical Strike Effect - Complete Rendering Analysis

## 🎯 **User Discovery**

Critical Strike has **TWO types of effects**:
1. **EFFECT.pak Index 8** - Blood/spark effect (played 1-2 times randomly at strike location)
2. **EFFECT2.pak Index 1** - Many particles together creating a particle burst

---

## 🔍 **Complete Flow Analysis**

### **Step 1: Critical Strike Initiated**

When a critical strike occurs, the server sends an event and the client calls:

```cpp
// Game.cpp:5573-5587
case 20:
case 21:
case 22:
case 23:
case 24:
case 25:
case 26:
case 27: // Critical strike with a weapon
    m_pEffectList[i]->m_mX     = sX*32;      // Starting X position (attacker tile)
    m_pEffectList[i]->m_mY     = sY*32 - 40; // Starting Y position (40px above ground)
    m_pEffectList[i]->m_iErr   = 0;          // Error accumulator for movement
    m_pEffectList[i]->m_cMaxFrame   = 0;     // No frame animation
    m_pEffectList[i]->m_dwFrameTime = 10;    // Duration
    m_pEffectList[i]->m_cDir = m_Misc.cCalcDirection(sX, sY, dX, dY);  // Direction to target
    break;
```

**What this creates:**
- A **critical strike effect instance** (types 20-27) stored in `m_pEffectList[i]`
- This effect travels from attacker position `(sX, sY)` to target position `(dX, dY)`

---

### **Step 2: Every Frame Update** (`UpdateEffects`)

Each frame, the critical strike effect is updated:

```cpp
// Game.cpp:15560-15582
case 20: // Critical strike with a weapon
case 21: case 22: case 23: case 24: case 25: case 26:
case 27: // Critical strike with a weapon
    // Move effect toward target using Bresenham line algorithm
    m_Misc.GetPoint(m_pEffectList[i]->m_mX,    m_pEffectList[i]->m_mY,
                    m_pEffectList[i]->m_dX*32, m_pEffectList[i]->m_dY*32 - 40,
                    &m_pEffectList[i]->m_mX, &m_pEffectList[i]->m_mY,
                    &m_pEffectList[i]->m_iErr, 50);
    
    // Create 5 particle effects (effect type 8) at random positions near current location
    bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), m_pEffectList[i]->m_mY + 10 - (rand() % 20), NULL, NULL, 0);
    bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), m_pEffectList[i]->m_mY + 10 - (rand() % 20), NULL, NULL, 0);
    bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), m_pEffectList[i]->m_mY + 10 - (rand() % 20), NULL, NULL, 0);
    bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), m_pEffectList[i]->m_mY + 10 - (rand() % 20), NULL, NULL, 0);
    bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), m_pEffectList[i]->m_mY + 10 - (rand() % 20), NULL, NULL, 0);
    
    // Check if effect reached target
    if ( (abs(m_pEffectList[i]->m_mX - m_pEffectList[i]->m_dX*32) <= 2) &&
         (abs(m_pEffectList[i]->m_mY - (m_pEffectList[i]->m_dY*32 - 40)) <= 2) )
    {   delete m_pEffectList[i];  // Delete critical strike effect
        m_pEffectList[i] = NULL;
    }
    break;
```

**Key Points:**
- **Every frame** the critical strike effect moves toward the target
- **Every frame** it creates **5 particle effects** (type 8) at random positions ±10 pixels from current location
- This continues until the effect reaches the target position
- **Result:** A trail of particles following the critical strike from attacker to target

---

### **Step 3: Particle Effect Type 8 Initialization**

Each particle created by `bAddNewEffect(8,...)` is initialized:

```cpp
// Game.cpp:5480-5485
case 8: // Burst
    m_pEffectList[i]->m_mX     = sX;        // Position
    m_pEffectList[i]->m_mY     = sY;
    m_pEffectList[i]->m_cMaxFrame   = 4;    // 4 frames of animation
    m_pEffectList[i]->m_dwFrameTime = 30;   // 30ms per frame
    break;
```

**What this creates:**
- A **burst particle** at the specified position
- Animates through 4 frames (0-3)
- Each frame lasts 30ms (total duration: ~120ms)

---

### **Step 4: Rendering Effects**

#### **A. Critical Strike Base Effect (Type 20-27)**

```cpp
// Game.cpp:6792-6798
case 20: // critical hit
case 21: case 22: case 23: case 24: case 25: case 26:
case 27: // Critical strike with a weapon
    dX = (m_pEffectList[i]->m_mX) - m_sViewPointX;
    dY = (m_pEffectList[i]->m_mY) - m_sViewPointY;
    m_pEffectSpr[8]->PutTransSprite_NoColorKey(dX, dY, 1, dwTime);
    //          ↑                                      ↑
    //   effect.pak sprite 8                     Frame 1 (static)
    break;
```

**Renders:**
- **Sprite:** `m_pEffectSpr[8]` = `effect.pak` sprite index 8 (blood/spark)
- **Frame:** Always frame **1** (static, doesn't animate)
- **Position:** Current position of the traveling critical strike effect
- **Appearance:** This is the **main blood/spark splash** at the strike location

#### **B. Particle Burst Effects (Type 8)**

```cpp
// Game.cpp:6698-6704
case 8: // Burst
    cTempFrame = m_pEffectList[i]->m_cFrame;
    cTempFrame = 4 - cTempFrame;  // Reverse animation (3,2,1,0)
    if (cTempFrame < 0) break;
    dX  = (m_pEffectList[i]->m_mX)  - m_sViewPointX;
    dY  = (m_pEffectList[i]->m_mY)  - m_sViewPointY;
    m_pEffectSpr[11]->PutTransSprite_NoColorKey(dX, dY, cTempFrame, dwTime);
    //          ↑                                       ↑
    //   effect2.pak sprite 1                    Frame 3,2,1,0 (reversed)
    break;
```

**Renders:**
- **Sprite:** `m_pEffectSpr[11]` = `effect2.pak` sprite index **1** (particle)
- **Frame:** Animated in reverse: 3 → 2 → 1 → 0
- **Position:** Random ±10 pixels around the critical strike path
- **Appearance:** These are the **many particles** creating the burst effect

---

## 📊 **Sprite Mapping**

### **Effect.pak (Critical Strike Main Effect)**

```cpp
// Game.cpp:3765
MakeEffectSpr("effect", 0, 10, FALSE);
// Loads effect.pak sprites 0-9 into m_pEffectSpr[0-9]

m_pEffectSpr[8] = effect.pak sprite index 8
```

| m_pEffectSpr Index | PAK File | Sprite Index | Usage |
|--------------------|----------|--------------|-------|
| 8 | effect.pak | 8 | Blood/spark effect (critical strike, normal hit) |

### **Effect2.pak (Particle System)**

```cpp
// Game.cpp:3766
MakeEffectSpr("effect2", 10, 3, FALSE);
// Loads effect2.pak sprites 0-2 into m_pEffectSpr[10-12]

m_pEffectSpr[10] = effect2.pak sprite index 0
m_pEffectSpr[11] = effect2.pak sprite index 1  ← CRITICAL STRIKE PARTICLES!
m_pEffectSpr[12] = effect2.pak sprite index 2
```

| m_pEffectSpr Index | PAK File | Sprite Index | Usage |
|--------------------|----------|--------------|-------|
| 10 | effect2.pak | 0 | Unknown particle effect |
| **11** | **effect2.pak** | **1** | **Burst particles (critical strike, fire explosion)** |
| 12 | effect2.pak | 2 | Unknown particle effect |

---

## 🎬 **Visual Flow Diagram**

```
Player uses Critical Strike Skill
    ↓
Server sends critical strike event: attacker(50,60) → target(55,65)
    ↓
bAddNewEffect(27, 50, 60, 55, 65, 0, height)
    ↓
Creates m_pEffectList[i]:
  - Type: 27 (critical strike)
  - Start: (50*32, 60*32-40) = (1600, 1880)
  - End:   (55*32, 65*32-40) = (1760, 2040)
    ↓
┌──────────────────────────────────────────────────┐
│ EVERY FRAME (UpdateEffects):                     │
├──────────────────────────────────────────────────┤
│ 1. Move critical effect toward target            │
│    m_mX: 1600 → 1650 → 1700 → 1750 → 1760       │
│    m_mY: 1880 → 1920 → 1960 → 2000 → 2040       │
│                                                   │
│ 2. Create 5 particles (type 8) at current pos:   │
│    bAddNewEffect(8, 1650±10, 1920±10, ...)       │
│    bAddNewEffect(8, 1650±10, 1920±10, ...)       │
│    bAddNewEffect(8, 1650±10, 1920±10, ...)       │
│    bAddNewEffect(8, 1650±10, 1920±10, ...)       │
│    bAddNewEffect(8, 1650±10, 1920±10, ...)       │
│                                                   │
│ 3. Each particle animates (4 frames, 30ms each)  │
│    Frame: 3 → 2 → 1 → 0 → deleted               │
└──────────────────────────────────────────────────┘
    ↓
┌──────────────────────────────────────────────────┐
│ RENDERING (DrawEffects):                         │
├──────────────────────────────────────────────────┤
│ 1. Critical Strike Effect (Type 27):             │
│    m_pEffectSpr[8]->PutTransSprite(...)          │
│    ↑                                              │
│    effect.pak sprite 8 (blood/spark) frame 1     │
│                                                   │
│ 2. Particle Burst Effects (Type 8) x many:       │
│    m_pEffectSpr[11]->PutTransSprite(...)         │
│    ↑                                              │
│    effect2.pak sprite 1 (particle) frames 3,2,1,0│
└──────────────────────────────────────────────────┘
    ↓
Visual Result: Blood/spark with particle trail from attacker to target
```

---

## 💡 **Why Two Effects?**

### **Effect Type 20-27** (Critical Strike Instance)
- **Purpose:** Tracks the critical strike motion from attacker to target
- **Sprite:** `effect.pak` sprite 8 (blood/spark splash)
- **Behavior:** Travels in a line, renders a single blood splash
- **Duration:** Until it reaches target
- **Instances:** **1** instance per critical strike

### **Effect Type 8** (Particle Burst)
- **Purpose:** Creates visual particle trails along the critical strike path
- **Sprite:** `effect2.pak` sprite 1 (particle)
- **Behavior:** Short-lived particles with reverse animation
- **Duration:** 4 frames (120ms each particle)
- **Instances:** **5 particles per frame** while critical strike travels
  - If critical strike travels for 10 frames → **50 particles total!**

---

## 🎯 **Complete Effect Summary**

| Component | PAK File | Sprite Index | m_pEffectSpr | Effect Type | Frames | Duration | Count |
|-----------|----------|--------------|---------------|-------------|--------|----------|-------|
| **Main Strike** | effect.pak | 8 | [8] | 20-27 | 1 (static) | Until target reached | 1 |
| **Particles** | effect2.pak | 1 | [11] | 8 | 4 (reversed) | ~120ms | 5 per frame |

---

## 🔬 **Technical Details**

### **Particle Randomization**
```cpp
// Each particle offset randomly ±10 pixels
bAddNewEffect(8, m_pEffectList[i]->m_mX + 10 - (rand() % 20), 
                 m_pEffectList[i]->m_mY + 10 - (rand() % 20), ...)
//                                        ↑           ↑
//                              Range: -10 to +10 pixels
```

### **Reverse Animation**
```cpp
// Particles animate backwards (more dramatic visual effect)
cTempFrame = 4 - cTempFrame;  // Frame 0→3, 1→2, 2→1, 3→0
```

### **Movement Algorithm**
```cpp
// Uses Bresenham line algorithm variant for smooth movement
m_Misc.GetPoint(currentX, currentY, targetX, targetY, &newX, &newY, &error, 50);
//                                                                          ↑
//                                                            Speed: 50 pixels/frame
```

---

## 📝 **Code Locations**

| Function | Location | Purpose |
|----------|----------|---------|
| `bAddNewEffect` (Critical Strike Init) | Game.cpp:5573-5587 | Initialize critical strike effect |
| `bAddNewEffect` (Particle Init) | Game.cpp:5480-5485 | Initialize particle burst effect |
| Critical Strike Update | Game.cpp:15560-15582 | Move effect & create particles |
| Critical Strike Render | Game.cpp:6792-6798 | Render blood/spark |
| Particle Render | Game.cpp:6698-6704 | Render particle burst |
| Sprite Loading | Game.cpp:3765-3766 | Load effect.pak & effect2.pak |

---

## ✅ **Answer to User's Question**

### **Critical Strike has TWO effect systems working together:**

1. **EFFECT.pak Index 8** (`m_pEffectSpr[8]`)
   - **What:** Blood/spark splash visual
   - **When:** Rendered at the critical strike position
   - **How:** Travels from attacker to target
   - **Effect Type:** 20-27
   - **Count:** 1 instance

2. **EFFECT2.pak Index 1** (`m_pEffectSpr[11]`)
   - **What:** Individual particles creating a burst effect
   - **When:** Created every frame while critical strike travels
   - **How:** 5 particles per frame at random positions (±10px)
   - **Effect Type:** 8
   - **Count:** Many (5 × number of frames)

### **The "random times and locations" observed:**
- **Not random times** - particles are created **every frame**
- **Random locations** - each particle is offset ±10 pixels from the critical strike path
- **Random count appearance** - depends on distance traveled (more frames = more particles)

---

**Date:** 2025-11-04  
**Source:** Game.cpp:5480-5485, 5573-5587, 6698-6704, 6792-6798, 15560-15582  
**Verified:** User observation of both effect.pak index 8 and effect2.pak index 1

