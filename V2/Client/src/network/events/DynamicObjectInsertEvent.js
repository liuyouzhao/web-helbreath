/**
 * 动态对象插入事件
 * 当服务器发送 i0 操作时触发
 */
class DynamicObjectInsertEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, payload) {
        super('DynamicObjectInsert', objectId);
        this.payload = payload; // 21字节的原始payload
    }
}

if (typeof window !== 'undefined') {
    window.DynamicObjectInsertEvent = DynamicObjectInsertEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicObjectInsertEvent;
}

