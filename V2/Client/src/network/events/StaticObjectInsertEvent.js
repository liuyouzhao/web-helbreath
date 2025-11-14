/**
 * 静态对象插入事件
 * 当服务器发送 i0 操作且对象ID在静态对象范围内时触发
 */
class StaticObjectInsertEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, payload) {
        super('StaticObjectInsert', objectId);
        this.payload = payload;
    }
}

if (typeof window !== 'undefined') {
    window.StaticObjectInsertEvent = StaticObjectInsertEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = StaticObjectInsertEvent;
}

