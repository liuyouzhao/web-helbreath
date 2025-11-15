class CharacterObject {
    constructor() {
        this.id = 0;
        this.x = 0; //gridx
        this.y = 0; //gridy
        this.gender = "m";
        this.body = "w";
        this.appr1 = 0;
        this.appr2 = 0;
        this.appr3 = 0;
        this.appr4 = 0;
        this.apprColor = 0;
        this.direction = 0;
        this.pose = 0;
        this.speed = 0;

        /// Enriched fields
        this.boundAnimations = [];
        this.offlineX = 0;
        this.offlineY = 0;
        this.visibleIndex = 0;
    }
}

if (typeof window !== 'undefined') {
    window.CharacterObject = CharacterObject;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterObject;
}

