/**
 * 服务端基础事件类
 */
class BaseEvent {
    constructor(type, objectId) {
        this.type = type;
        this.objectId = objectId;
        this.timestamp = Date.now();
    }
}

module.exports = BaseEvent;

