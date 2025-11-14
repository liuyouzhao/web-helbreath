/**
 * 动态对象更新事件
 * 当服务器发送 u* 操作时触发
 */
class DynamicObjectUpdateEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, fieldCode, value) {
        super('DynamicObjectUpdate', objectId);
        this.fieldCode = fieldCode; // 'g', 'd', 's', 'p', '1', '2', '3', '4', 'c'
        this.value = value;
    }
}

if (typeof window !== 'undefined') {
    window.DynamicObjectUpdateEvent = DynamicObjectUpdateEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicObjectUpdateEvent;
}

