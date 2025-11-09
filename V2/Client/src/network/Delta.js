class Delta {

    /// socket payload format for Delta

    ///  4 bytes| 2 bytes | at max 20 bytes
    /// 1EAFFFF0| ul      | value

    /// Update payload:
    ///                   | 4 bytes value
    /// 1EAFFFF0| ul      | value
    ///
    /// Insert payload:
    ///                  | 21 bytes
    /// 1EAFFFF0| i0     | value
    /// when insert, the value bytes will be directly parsed to DynamicObject/StaticObject/EffectObject
    ///
    /// Delete Payload:
    /// 1EAFFFF0| r0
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
        // | speed              | s          |
         */
        this.value = null;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Delta;
}

