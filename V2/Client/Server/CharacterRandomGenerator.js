class CharacterRandomGenerator {
    constructor() {
        this.maleEquipment = {
            bodyArmor: [1, 2, 3, 4, 5],
            helmet: [1, 2, 3, 4, 9, 10, 11, 12],
            mantle: [1, 2, 3, 4, 5, 6],
            legs: [1, 4],
            boots: [2],
            shirt: [1, 2],
            weapon: Array.from({ length: 39 }, (_, i) => i + 1),
            shield: [1, 2, 3, 4, 5, 6, 7, 8, 9]
        };

        this.femaleEquipment = {
            bodyArmor: [1, 2, 3, 4, 5, 6, 7],
            helmet: [1, 4, 11, 12],
            mantle: [1, 2, 3, 4, 5, 6],
            legs: [1, 4, 5],
            boots: [2],
            shirt: [1, 2, 3],
            weapon: Array.from({ length: 41 }, (_, i) => i + 1),
            shield: [1, 2, 3, 4, 5, 6, 7, 8, 9]
        };

        this.hairStyles = [1, 2, 3, 4, 5, 6, 7];
        this.underwearStyles = [0, 1, 2, 3, 4, 5, 6, 7];
        this.skins = ['black', 'white', 'yellow'];
        this.colorIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        this.hairColors = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    }

    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    }

    generateRandomCharacter(options = {}) {
        const gender = options.gender || this.randomChoice(['male', 'female']);
        const equipmentPool = gender === 'male' ? this.maleEquipment : this.femaleEquipment;
        const skin = this.randomChoice(this.skins);
        const hairStyle = this.randomChoice(this.hairStyles);
        const hairColor = this.randomChoice(this.hairColors);
        const underwearStyle = this.randomChoice(this.underwearStyles);
        const fullEquipment = options.fullEquipment !== undefined ? options.fullEquipment : Math.random() > 0.3;

        const pick = (arr, fallback = 0) => (fullEquipment || Math.random() > 0.4 ? this.randomChoice(arr) : fallback);

        const bodyArmor = pick(equipmentPool.bodyArmor, 0);
        const helmet = pick(equipmentPool.helmet, 0);
        const mantle = pick(equipmentPool.mantle, 0);
        const legs = pick(equipmentPool.legs, 0);
        const boots = pick(equipmentPool.boots, 0);
        const shirt = pick(equipmentPool.shirt, 0);
        const weapon = pick(equipmentPool.weapon, 0);
        const shield = pick(equipmentPool.shield, 0);

        const combatMode = options.combatMode || this.randomChoice(['peaceful', 'violent']);

        const helmetColor = helmet ? this.randomChoice(this.colorIndices) : 0;
        const bootsColor = boots ? this.randomChoice(this.colorIndices) : 0;
        const legsColor = legs ? this.randomChoice(this.colorIndices) : 0;
        const shirtColor = shirt ? this.randomChoice(this.colorIndices) : 0;
        const mantleColor = mantle ? this.randomChoice(this.colorIndices) : 0;
        const bodyArmorColor = bodyArmor ? this.randomChoice(this.colorIndices) : 0;
        const shieldColor = shield ? this.randomChoice(this.colorIndices) : 0;
        const weaponColor = weapon ? this.randomChoice(this.colorIndices) : 0;

        const appr1 = (hairStyle << 8) | (hairColor << 4) | underwearStyle;
        let appr2;
        if (combatMode === 'violent' && weapon > 0) {
            appr2 = 0x1000 | (weapon << 4);
        } else {
            appr2 = (weapon << 4);
        }
        const appr3 = (bodyArmor << 12) | (legs << 8) | (helmet << 4) | shirt;
        const appr4 = (boots << 12) | (mantle << 8) | shield;
        const apprColor = (weaponColor << 28) | (shieldColor << 24) | (bodyArmorColor << 20) |
            (mantleColor << 16) | (shirtColor << 12) | (legsColor << 8) | (bootsColor << 4) | helmetColor;

        return {
            gender,
            skin,
            appr1,
            appr2,
            appr3,
            appr4,
            apprColor
        };
    }

    createCharacterFromConfig(name, config) {
        return {
            name,
            gender: config.gender,
            skin: config.skin,
            appr1: config.appr1,
            appr2: config.appr2,
            appr3: config.appr3,
            appr4: config.appr4,
            apprColor: config.apprColor,
            direction: 4,
            pose: 0,
            speed: 0
        };
    }
}

module.exports = CharacterRandomGenerator;

