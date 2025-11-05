# 🎨 Effect System Architecture

Complete implementation of the Helbreath Effect System with modern particle technology.

## 📁 File Structure

```
V2/Client/
├── src/
│   ├── resources/
│   │   ├── EffectPakMapping.js      # Maps Effect PAKs to meaningful types
│   │   └── EffectsImagePool.js      # Loads & manages effect sprites
│   ├── graphics/
│   │   ├── Particle.js              # Individual particle (physics, pooling)
│   │   └── ParticleEmitter.js       # Emits & manages particles
│   ├── renderers/
│   │   ├── EffectRenderer.js        # Renders individual effect sprites
│   │   └── ParticleSystemRenderer.js # Renders complete particle systems
│   └── systems/
│       └── EffectSystem.js          # High-level effect management API
└── test-effects.html                 # Interactive test page
```

## 🏗️ Architecture Layers

### **1. Resources Layer** (`src/resources/`)

#### **EffectPakMapping.js**
- Maps 15 Effect PAK files to 192 sprite indices
- Defines effect types (combat, magic, buff, debuff, environmental)
- Provides animation configurations
- Defines particle emitter presets

**Key Functions:**
- `getEffectPakLoading()` - Get PAK loading configuration
- `getEffectTypeById(id)` - Get effect definition by type ID
- `getParticlePreset(name)` - Get particle emitter preset

#### **EffectsImagePool.js**
- Loads all effect PAK files at startup
- Creates PixiJS spritesheets for efficient rendering
- Maps sprite indices to textures

**Key Methods:**
- `loadAll()` - Load all effect PAKs
- `getTexture(index)` - Get PixiJS texture by sprite index
- `getSprite(index)` - Get Sprite instance by index

---

### **2. Graphics/Core Layer** (`src/graphics/`)

#### **Particle.js**
- Lightweight particle data structure
- Delta time-based physics (position, velocity, acceleration)
- Lifetime management with fade out
- Poolable for performance

**Properties:**
- Position: `x, y`
- Velocity: `vx, vy` (pixels per second)
- Acceleration: `ax, ay` (gravity, wind)
- Lifetime: `age, lifetime` (milliseconds)
- Visual: `alpha, scale, rotation`

**ParticlePool:**
- Pre-allocates 500 particles
- Auto-releases inactive particles
- Prevents garbage collection overhead

#### **ParticleEmitter.js**
- Emits particles with configurable parameters
- Supports burst and continuous modes
- Physics-based particle motion

**Emission Modes:**
- **Burst:** Emit all particles at once (explosions, impacts)
- **Continuous:** Emit particles over time (fire, smoke)

**Configuration:**
- Particle count
- Lifetime
- Speed range (min/max)
- Angle range (directional emission)
- Gravity (particles fall/float)
- Scale interpolation (start/end)

---

### **3. Renderers Layer** (`src/renderers/`)

#### **EffectRenderer.js**
- Renders individual effect sprites
- Applies transformations (alpha, scale, rotation)
- Uses sprite pooling for efficiency

**Render Options:**
- Alpha blending
- Tint colors
- Rotation
- Additive blend mode (for glowing effects)

#### **ParticleSystemRenderer.js**
- Manages multiple particle emitters
- Batch renders all particles
- Handles particle system lifecycle
- Auto-removes finished emitters

**Features:**
- Depth sorting (Y-order)
- Efficient batched rendering
- Automatic cleanup

---

### **4. Systems Layer** (`src/systems/`)

#### **EffectSystem.js**
High-level API for creating and managing effects

**API Methods:**

```javascript
// Combat effects
createCriticalStrike(x, y, weaponType)

// Magic effects
createMagicImpact(x, y, magicType)  // 'fire', 'ice', 'lightning'

// Buff effects
createHealEffect(x, y)

// Debuff effects
createPoisonCloud(x, y)

// Custom effects
createCustomEffect(presetName, x, y, spriteIndex, effectType)
```

**Lifecycle:**
- `update(deltaTime)` - Update all effects and particles
- `render(container)` - Render to PixiJS container
- `clear()` - Remove all effects
- `getStats()` - Get effect/particle counts

---

## 🎯 Effect Types

### **Combat Effects**
- **Critical Strike (Types 20-27)** - Blood spray using sprite 8
  - Preset: `BLOOD_SPRAY`
  - 8 particles, 500ms lifetime
  - Speed: 50-150 px/s
  - Gravity: 200 px/s²

### **Magic Effects**
- **Fire Impact** - Fireball explosion
  - Preset: `MAGIC_EXPLOSION`
  - 20 particles, 600ms lifetime
  - Sprite: 1 (effect.pak)

- **Ice Impact** - Ice shards
  - Preset: `MAGIC_EXPLOSION`
  - Sprite: 21 (effect4.pak)

- **Lightning Impact** - Electric discharge
  - Preset: `MAGIC_EXPLOSION`
  - Sprite: 2 (effect.pak)

### **Buff/Debuff Effects**
- **Heal Sparkles** - Upward floating particles
  - Preset: `HEAL_SPARKLES`
  - 15 particles, 800ms lifetime
  - Gravity: -50 px/s² (float upward)
  - Sprite: 5 (effect.pak)

- **Poison Cloud** - Lingering cloud
  - Preset: `POISON_CLOUD`
  - 30 particles, 2000ms lifetime
  - Sprite: 23 (effect4.pak)

---

## 🚀 Usage Examples

### **Basic Usage**

```javascript
// Initialize (once at startup)
await window.EFFECTS_SPRITE_MANAGER.loadAll();

// Create effects
window.EFFECT_SYSTEM.createCriticalStrike(x, y);
window.EFFECT_SYSTEM.createMagicImpact(x, y, 'fire');
window.EFFECT_SYSTEM.createHealEffect(x, y);

// In game loop
EFFECT_SYSTEM.update(deltaTime);
EFFECT_SYSTEM.render(pixiContainer);
```

### **Custom Effect**

```javascript
// Create custom blood spray at position
const emitter = new ParticleEmitter({
    x: 100,
    y: 200,
    particleCount: 12,
    lifetime: 600,
    speed: { min: 80, max: 180 },
    angle: { min: 0, max: 360 },
    gravity: 150,
    spriteIndex: 8,
    fadeOut: true,
    scale: { start: 1.0, end: 0.2 }
});

emitter.start();
PARTICLE_SYSTEM_RENDERER.addEmitter(emitter);
```

---

## 🎮 Performance Features

### **1. Object Pooling**
- **Particle Pool:** 500 pre-allocated particles
- **Sprite Pool:** Reused PixiJS sprites
- **Zero allocations** during gameplay

### **2. Delta Time-Based**
- Frame-rate independent physics
- Consistent speed on all systems
- Smooth on both 30fps and 144fps

### **3. Efficient Rendering**
- Batched sprite rendering
- Depth sorting (Y-order)
- Additive blend mode for glow effects
- Automatic cleanup of finished effects

### **4. Smart Memory Management**
- Auto-release inactive particles
- Emitter cleanup when finished
- No memory leaks

---

## 🧪 Testing

### **Test Page: `test-effects.html`**

**Features:**
- Interactive buttons for each effect type
- Click anywhere to create effects
- Real-time stats (FPS, particles, emitters)
- Clear all effects button

**Effects Tested:**
- ⚔️ Critical Strike (Blood Spray)
- 🔥 Fire Impact
- ❄️ Ice Impact
- ⚡ Lightning Impact
- 💚 Heal Sparkles
- ☠️ Poison Cloud

**Run:** Open `http://localhost:8000/test-effects.html`

---

## 📊 Effect PAK Mapping

| PAK File | Sprite Indices | Count | Examples |
|----------|----------------|-------|----------|
| effect.pak | 0-9 | 10 | Blood (8), Magic (0-2) |
| effect2.pak | 10-12 | 3 | Misc effects |
| effect3.pak | 13-18 | 6 | Environmental |
| effect4.pak | 19-23 | 5 | Ice (21), Poison (23) |
| effect5.pak | 24-30 | 7 | Buffs |
| effect6.pak | 40-44 | 5 | Debuffs |
| effect7.pak | 45-56 | 12 | Magic |
| effect8.pak | 57-65 | 9 | Combat |
| effect9.pak | 66-86 | 21 | Large effects |
| effect10.pak | 87-107 | 21 | Advanced magic |
| effect11.pak | 108-117 | 10 | Special |
| effect11s.pak | 118-125 | 8 | Small variants |
| effect12.pak | 126-145 | 20 | Elemental |
| effect13.pak | 146-171 | 26 | Particles |
| effect14.pak | 172-191 | 20 | Environmental |

**Total: 192 effect sprites**

---

## 🎯 Future Enhancements

### **Planned Features:**
1. **Trail Effects** - Weapon swing trails
2. **Projectile Effects** - Moving fireballs, arrows
3. **Area Effects** - Ground circles, auras
4. **Combo Effects** - Multiple emitters in sequence
5. **Sound Integration** - Audio for each effect type
6. **Effect Preloading** - Cache common effects

### **Optimization Opportunities:**
1. **Spatial Culling** - Don't update off-screen particles
2. **LOD System** - Reduce particle count based on distance
3. **WebGL Shaders** - Custom particle rendering
4. **Instanced Rendering** - GPU-accelerated particles

---

## 📝 Integration Guide

### **Add to Existing Game:**

**1. Load Scripts (in HTML):**
```html
<script src="src/resources/EffectPakMapping.js"></script>
<script src="src/resources/EffectsImagePool.js"></script>
<script src="src/graphics/Particle.js"></script>
<script src="src/graphics/ParticleEmitter.js"></script>
<script src="src/renderers/EffectRenderer.js"></script>
<script src="src/renderers/ParticleSystemRenderer.js"></script>
<script src="src/systems/EffectSystem.js"></script>
```

**2. Initialize (in game startup):**
```javascript
await window.EFFECTS_SPRITE_MANAGER.loadAll();
```

**3. Update (in game loop):**
```javascript
EFFECT_SYSTEM.update(deltaTime);
EFFECT_SYSTEM.render(mainContainer);
```

**4. Create Effects (on game events):**
```javascript
// On character hit
EFFECT_SYSTEM.createCriticalStrike(char.x, char.y);

// On magic cast
EFFECT_SYSTEM.createMagicImpact(target.x, target.y, 'fire');
```

---

## ✅ Complete Feature List

✅ **Resources Layer**
- PAK file mapping system
- Sprite loading and caching
- PixiJS texture management

✅ **Particle System**
- Physics-based particles (velocity, acceleration, gravity)
- Object pooling (500 particles)
- Delta time-based updates
- Lifetime management
- Visual interpolation (fade, scale)

✅ **Emitter System**
- Burst and continuous modes
- Configurable emission (count, speed, angle, lifetime)
- Preset configurations
- Auto-cleanup

✅ **Rendering System**
- PixiJS sprite rendering
- Depth sorting
- Additive blend mode
- Sprite pooling
- Batched rendering

✅ **Effect Management**
- High-level API
- Effect type system
- Lifecycle management
- Statistics tracking

✅ **Testing**
- Interactive test page
- Real-time stats
- All effect types demonstrated

---

**Status:** ✅ **COMPLETE**  
**Date:** 2025-11-05  
**Architecture:** Clean separation of concerns (Resources → Graphics → Renderers → Systems)  
**Performance:** Optimized with pooling, batching, and delta time  
**Modern:** Particle system based on current game industry standards  

