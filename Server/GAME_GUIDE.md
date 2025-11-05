# Helbreath Game Guide

## How to Join a Country (Become a Citizen)

### Requirements:
- **Level 5 or higher**
- **Status**: Must be a "Traveller" (neutral, no citizenship)

### Process:
**You need to enter the City Hall building and request citizenship.**

#### **PROBLEM**: City Hall is Disabled!
The **City Hall building (`cityhall_1`)** has been **intentionally disabled** in this server configuration!
- The map files exist in the client but are not loaded on any server
- The teleport locations were removed from `aresden.txt` and `elvine.txt`

### **Workaround #1: Manual Character File Edit**
You can manually grant citizenship by editing the character file:

1. Stop the servers
2. Edit: `Server/Core/Character/AscII??/YourCharName.txt`
3. Find the line: `character-Loc = NONE`
4. Change it to:
   - For Aresden: `character-Loc = aresden`
   - For Elvine: `character-Loc = elvine`
5. Save and restart servers

The game will automatically set your side:
- Location starting with "are" → Aresden (Side 1)
- Location starting with "elv" → Elvine (Side 2)

### **Workaround #2: Re-enable City Hall**
Add `cityhall_1` map to the server (requires map files that currently don't exist on server).

### **Important**: Travellers cannot level beyond 19 - you MUST become a citizen!

---

## How to Learn Magic

### Requirements:
- Must be **inside the Wizard/Mage Tower** (`wzdtwr_1`)
- Have enough **Intelligence** for the spell
- Have enough **Gold** to purchase the spell

### Location:
- **Mage Tower Location**: In the Equilibrium zone (`lost` map on server `0_equi`)
- **NPC**: Gandlf the Wizard

### Process:
1. **Go to Equilibrium** (Lost zone):
   - From Aresden or Elvine, teleport to the neutral zone
   - Find the Mage Tower entrance

2. **Enter the Mage Tower** (`wzdtwr_1`):
   - Step on the teleport tiles to enter

3. **Talk to Gandlf**:
   - He will show you available spells
   - Each spell requires:
     - Minimum Intelligence
     - Gold cost (varies by spell)

4. **Purchase spells**:
   - Select the spell you want to learn
   - Gold will be deducted automatically
   - Your Magic Mastery for that spell is set to 1

### Important Notes:
- You can **only learn magic inside the Wizard Tower** - purchases outside will fail!
- Your **Intelligence** determines which spells you can learn
- Some spells may require reading **spell manuals** (items) instead

---

## NPC Locations

### Aresden (Server: 1_aresden):
- **Tom** (Blacksmith) - `bsmith_1` - Repairs and sells weapons/armor
- **ShopKeeper** (General Shop) - `gshop_1` - Sells potions and general items
- **Howard** (Warehouse) - `wrhus_1` - Item storage

### Equilibrium/Lost (Server: 0_equi):
- **Gandlf** (Wizard) - `wzdtwr_1` - Teaches magic spells
- **William** - Various locations - Teleportation services
- **Guards** - City protection

### Elvine (Server: 2_elvine):
- Similar NPCs with different names for Elvine faction

---

## Quick Tips for GM Characters:

As a GM (with the master account), you have special commands:
- `/endcrusadetotalwar` - End active crusade
- `/begincrusadetotalwar` - Start crusade (requires high admin level)
- Check the `Server/Docs/EP GM commands.txt` for full GM command list

---

## Current Server Configuration:

### Working Buildings in Aresden:
- ✅ Blacksmith (`bsmith_1`)
- ✅ General Shop (`gshop_1`)
- ✅ Warehouse (`wrhus_1`)
- ✅ Command Hall (`cmdhall_1`) - Military building
- ❌ City Hall (`cityhall_1`) - **Intentionally disabled**
- ❌ Mage Tower - **Located in Equilibrium zone only**

### To Access Mage Tower:
You need to teleport to the **Equilibrium/Lost** zone first, then find the tower entrance there.

