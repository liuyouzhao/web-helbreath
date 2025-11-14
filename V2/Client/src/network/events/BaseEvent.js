/**
 * 基础事件类
 * 所有协议事件都继承自此类
 */
class BaseEvent {
    constructor(type, objectId) {
        this.type = type;
        this.objectId = objectId;
        this.timestamp = Date.now();
    }
}

if (typeof window !== 'undefined') {
    window.BaseEvent = BaseEvent;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = BaseEvent;
}

