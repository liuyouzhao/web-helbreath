/**
 * 特效对象移除事件
 */
class EffectObjectRemoveEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId) {
        super('EffectObjectRemove', objectId);
    }
}

if (typeof window !== 'undefined') {
    window.EffectObjectRemoveEvent = EffectObjectRemoveEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EffectObjectRemoveEvent;
}

