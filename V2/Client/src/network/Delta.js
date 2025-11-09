class Delta {

    /// socket payload format for Delta

    ///  4 bytes| 2 bytes | at max 20 bytes
    /// 1EAFFFF0| ug      | value

    /// Update payload:
    ///                   | 4 bytes value
    /// 1EAFFFF0| ug      | value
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
        // | x                  | g          | 2 bytes
        // | y                  | g          | 2 bytes
        // | gender             | m/f        | 1 byte, male/female
        // | body               | w/b/y      | 1 byte, body color
        // | appr1              | 1          | 2 bytes
        // | appr2              | 2          | 2 bytes
        // | appr3              | 3          | 2 bytes
        // | appr4              | 4          | 2 bytes
        // | apprColor          | c          | 4 bytes
        // | direction          | d          | 1 byte
        // | pose               | p          | 1 bytes
        // | speed              | s          | 1 bytes
         */
        this.value = null;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Delta;
}

