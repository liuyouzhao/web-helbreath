/**
 * Delta协议解析器
 * 负责将delta协议报文解析为对应的事件对象
 */
class DeltaProtocolParser {
    constructor() {
        // ID范围定义
        // static: [0, 65535]
        // dynamic: [65536, 16065535]
        // effect: [16065536, 32131071]
        this.STATIC_ID_MIN = 0;
        this.STATIC_ID_MAX = 65535;
        this.DYNAMIC_ID_MIN = 65536;
        this.DYNAMIC_ID_MAX = 16065535;
        this.EFFECT_ID_MIN = 16065536;
        this.EFFECT_ID_MAX = 32131071;
        
        // 延迟获取事件类（避免脚本加载顺序问题）
        this._eventClasses = null;
    }

    /**
     * 获取事件类（延迟加载，支持浏览器和Node环境）
     * @private
     */
    _getEventClasses() {
        if (this._eventClasses) {
            return this._eventClasses;
        }

        // 浏览器环境：使用全局变量；Node环境：使用require
        this._eventClasses = {
            DynamicObjectInsertEvent: (typeof window !== 'undefined' && window.DynamicObjectInsertEvent) ||
                                     (typeof require !== 'undefined' && require('./events/DynamicObjectInsertEvent')),
            DynamicObjectUpdateEvent: (typeof window !== 'undefined' && window.DynamicObjectUpdateEvent) ||
                                     (typeof require !== 'undefined' && require('./events/DynamicObjectUpdateEvent')),
            DynamicObjectRemoveEvent: (typeof window !== 'undefined' && window.DynamicObjectRemoveEvent) ||
                                     (typeof require !== 'undefined' && require('./events/DynamicObjectRemoveEvent')),
            StaticObjectInsertEvent: (typeof window !== 'undefined' && window.StaticObjectInsertEvent) ||
                                    (typeof require !== 'undefined' && require('./events/StaticObjectInsertEvent')),
            StaticObjectUpdateEvent: (typeof window !== 'undefined' && window.StaticObjectUpdateEvent) ||
                                    (typeof require !== 'undefined' && require('./events/StaticObjectUpdateEvent')),
            StaticObjectRemoveEvent: (typeof window !== 'undefined' && window.StaticObjectRemoveEvent) ||
                                    (typeof require !== 'undefined' && require('./events/StaticObjectRemoveEvent')),
            EffectObjectInsertEvent: (typeof window !== 'undefined' && window.EffectObjectInsertEvent) ||
                                    (typeof require !== 'undefined' && require('./events/EffectObjectInsertEvent')),
            EffectObjectUpdateEvent: (typeof window !== 'undefined' && window.EffectObjectUpdateEvent) ||
                                    (typeof require !== 'undefined' && require('./events/EffectObjectUpdateEvent')),
            EffectObjectRemoveEvent: (typeof window !== 'undefined' && window.EffectObjectRemoveEvent) ||
                                    (typeof require !== 'undefined' && require('./events/EffectObjectRemoveEvent'))
        };

        return this._eventClasses;
    }

    /**
     * 解析单个delta对象，返回对应的事件（支持合并格式）
     * @param {Object} delta - Delta对象 {id, op, value} 或合并格式 {id, ops: [...]} 或 {id, op: 'i0', value: ..., updates: [...]}
     * @returns {Array<BaseEvent>|BaseEvent|null} 解析后的事件对象数组或单个事件，如果无法解析则返回null
     */
    parseDelta(delta) {
        if (!delta || delta.id === null || delta.id === undefined) {
            return null;
        }

        const objectId = this._normalizeInt(delta.id);
        const objectType = this._resolveObjectType(objectId);

        // 检查是否是合并格式：{id, ops: [...]}
        if (delta.ops && Array.isArray(delta.ops)) {
            return this._parseMergedDelta(objectId, objectType, delta.ops);
        }

        // 检查是否是 Insert + Updates 格式：{id, op: 'i0', value: ..., updates: [...]}
        if (delta.op && delta.op === 'i0' && delta.updates && Array.isArray(delta.updates)) {
            return this._parseInsertWithUpdates(objectId, objectType, delta.value, delta.updates);
        }

        // 传统格式：{id, op, value}
        if (!delta.op) {
            return null;
        }

        const opCode = String(delta.op).charAt(0);
        const fieldCode = String(delta.op).charAt(1) || null;
        const value = this._normalizeInt(delta.value);

        // 根据操作类型生成对应事件
        if (opCode === 'i') {
            // Insert操作
            const insertEvent = this._createInsertEvent(objectType, objectId, delta.value);
            return insertEvent;
        } else if (opCode === 'r') {
            // Remove操作
            return this._createRemoveEvent(objectType, objectId);
        } else if (opCode === 'u') {
            // Update操作
            return this._createUpdateEvent(objectType, objectId, fieldCode, value);
        }

        return null;
    }

    /**
     * 解析合并的delta（多个Update操作）
     * @param {number} objectId
     * @param {string} objectType
     * @param {Array} ops - [{op: 'ug', value: ...}, ...]
     * @returns {Array<BaseEvent>} 事件数组
     * @private
     */
    _parseMergedDelta(objectId, objectType, ops) {
        const events = [];
        for (const opData of ops) {
            if (!opData.op) {
                continue;
            }
            const opCode = String(opData.op).charAt(0);
            const fieldCode = String(opData.op).charAt(1) || null;
            const value = this._normalizeInt(opData.value);

            if (opCode === 'u') {
                const event = this._createUpdateEvent(objectType, objectId, fieldCode, value);
                if (event) {
                    events.push(event);
                }
            }
        }
        return events;
    }

    /**
     * 解析 Insert + Updates 格式
     * @param {number} objectId
     * @param {string} objectType
     * @param {*} insertValue
     * @param {Array} updates
     * @returns {Array<BaseEvent>} 事件数组
     * @private
     */
    _parseInsertWithUpdates(objectId, objectType, insertValue, updates) {
        const events = [];
        
        // Insert事件
        const insertEvent = this._createInsertEvent(objectType, objectId, insertValue);
        if (insertEvent) {
            events.push(insertEvent);
        }
        
        // Update事件
        for (const updateData of updates) {
            if (!updateData.op) continue;
            const opCode = String(updateData.op).charAt(0);
            const fieldCode = String(updateData.op).charAt(1) || null;
            const value = this._normalizeInt(updateData.value);

            if (opCode === 'u') {
                const event = this._createUpdateEvent(objectType, objectId, fieldCode, value);
                if (event) {
                    events.push(event);
                }
            }
        }
        
        return events;
    }

    /**
     * 批量解析delta数组（支持合并格式）
     * @param {Array} deltaArray - Delta对象数组
     * @returns {Array<BaseEvent>} 事件数组
     */
    parseDeltaArray(deltaArray) {
        if (!Array.isArray(deltaArray) || deltaArray.length === 0) {
            return [];
        }

        const events = [];
        for (let i = 0; i < deltaArray.length; i++) {
            const result = this.parseDelta(deltaArray[i]);
            if (result) {
                // parseDelta可能返回单个事件或事件数组
                if (Array.isArray(result)) {
                    events.push(...result);
                } else {
                    events.push(result);
                }
            }
        }
        return events;
    }

    /**
     * 确定对象类型
     * @param {number} id
     * @returns {'static'|'dynamic'|'effect'|'unknown'}
     * @private
     */
    _resolveObjectType(id) {
        const numericId = this._normalizeInt(id);
        if (numericId >= this.DYNAMIC_ID_MIN && numericId <= this.DYNAMIC_ID_MAX) {
            return 'dynamic';
        } else if (numericId >= this.STATIC_ID_MIN && numericId <= this.STATIC_ID_MAX) {
            return 'static';
        } else if (numericId >= this.EFFECT_ID_MIN && numericId <= this.EFFECT_ID_MAX) {
            return 'effect';
        }
        return 'unknown';
    }

    /**
     * 创建Insert事件
     * @param {string} objectType
     * @param {number} objectId
     * @param {*} payload
     * @returns {BaseEvent|null}
     * @private
     */
    _createInsertEvent(objectType, objectId, payload) {
        const EventClasses = this._getEventClasses();
        switch (objectType) {
            case 'dynamic':
                return EventClasses.DynamicObjectInsertEvent ? new EventClasses.DynamicObjectInsertEvent(objectId, payload) : null;
            case 'static':
                return EventClasses.StaticObjectInsertEvent ? new EventClasses.StaticObjectInsertEvent(objectId, payload) : null;
            case 'effect':
                return EventClasses.EffectObjectInsertEvent ? new EventClasses.EffectObjectInsertEvent(objectId, payload) : null;
            default:
                return null;
        }
    }

    /**
     * 创建Remove事件
     * @param {string} objectType
     * @param {number} objectId
     * @returns {BaseEvent|null}
     * @private
     */
    _createRemoveEvent(objectType, objectId) {
        const EventClasses = this._getEventClasses();
        switch (objectType) {
            case 'dynamic':
                return EventClasses.DynamicObjectRemoveEvent ? new EventClasses.DynamicObjectRemoveEvent(objectId) : null;
            case 'static':
                return EventClasses.StaticObjectRemoveEvent ? new EventClasses.StaticObjectRemoveEvent(objectId) : null;
            case 'effect':
                return EventClasses.EffectObjectRemoveEvent ? new EventClasses.EffectObjectRemoveEvent(objectId) : null;
            default:
                return null;
        }
    }

    /**
     * 创建Update事件
     * @param {string} objectType
     * @param {number} objectId
     * @param {string} fieldCode
     * @param {number} value
     * @returns {BaseEvent|null}
     * @private
     */
    _createUpdateEvent(objectType, objectId, fieldCode, value) {
        const EventClasses = this._getEventClasses();
        switch (objectType) {
            case 'dynamic':
                return EventClasses.DynamicObjectUpdateEvent ? new EventClasses.DynamicObjectUpdateEvent(objectId, fieldCode, value) : null;
            case 'static':
                return EventClasses.StaticObjectUpdateEvent ? new EventClasses.StaticObjectUpdateEvent(objectId, fieldCode, value) : null;
            case 'effect':
                return EventClasses.EffectObjectUpdateEvent ? new EventClasses.EffectObjectUpdateEvent(objectId, fieldCode, value) : null;
            default:
                return null;
        }
    }

    /**
     * 规范化整数
     * @param {*} v
     * @returns {number}
     * @private
     */
    _normalizeInt(v) {
        const n = Number(v);
        if (!Number.isFinite(n)) return 0;
        return (n >>> 0);
    }
}

if (typeof window !== 'undefined') {
    window.DeltaProtocolParser = DeltaProtocolParser;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DeltaProtocolParser;
}

