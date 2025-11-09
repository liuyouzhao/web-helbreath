class Delta {

    /// socket package format for Delta
    ///  4 bytes| 2 bytes | 4 bytes
    /// 1EAFFFF0| ul      | 
    constructor() {
        this.id = null;
        this.op = null; // i/r/u + field_code
        // field_code
        /**
        // | dynamicObject Field | field_code |
        // |--------------------|------------|
        // | x                  | g          |
        // | y                  | g          |
        // | appr1              | 1          |
        // | appr2              | 2          |
        // | appr3              | 3          |
        // | appr4              | 4          |
        // | apprColor          | c          |
        // | direction          | d          |
        // | pose               | p          |
         */
        this.value = null;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Delta;
}

