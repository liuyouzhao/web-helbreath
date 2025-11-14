/**
 * 静态对象更新事件
 */
class StaticObjectUpdateEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, fieldCode, value) {
        super('StaticObjectUpdate', objectId);
        this.fieldCode = fieldCode;
        this.value = value;
    }
}

if (typeof window !== 'undefined') {
    window.StaticObjectUpdateEvent = StaticObjectUpdateEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = StaticObjectUpdateEvent;
}

