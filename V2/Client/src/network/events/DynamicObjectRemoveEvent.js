/**
 * 动态对象移除事件
 * 当服务器发送 r0 操作时触发
 */
class DynamicObjectRemoveEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId) {
        super('DynamicObjectRemove', objectId);
    }
}

if (typeof window !== 'undefined') {
    window.DynamicObjectRemoveEvent = DynamicObjectRemoveEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicObjectRemoveEvent;
}

