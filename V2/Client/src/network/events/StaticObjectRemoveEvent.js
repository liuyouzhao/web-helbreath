/**
 * 静态对象移除事件
 */
class StaticObjectRemoveEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId) {
        super('StaticObjectRemove', objectId);
    }
}

if (typeof window !== 'undefined') {
    window.StaticObjectRemoveEvent = StaticObjectRemoveEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = StaticObjectRemoveEvent;
}

