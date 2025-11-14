/**
 * 特效对象更新事件
 */
class EffectObjectUpdateEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, fieldCode, value) {
        super('EffectObjectUpdate', objectId);
        this.fieldCode = fieldCode;
        this.value = value;
    }
}

if (typeof window !== 'undefined') {
    window.EffectObjectUpdateEvent = EffectObjectUpdateEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EffectObjectUpdateEvent;
}

