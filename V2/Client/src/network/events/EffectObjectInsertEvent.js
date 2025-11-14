/**
 * 特效对象插入事件
 */
class EffectObjectInsertEvent extends (typeof window !== 'undefined' ? window.BaseEvent : require('./BaseEvent')) {
    constructor(objectId, payload) {
        super('EffectObjectInsert', objectId);
        this.payload = payload;
    }
}

if (typeof window !== 'undefined') {
    window.EffectObjectInsertEvent = EffectObjectInsertEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EffectObjectInsertEvent;
}

