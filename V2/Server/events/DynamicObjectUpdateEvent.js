const BaseEvent = require('./BaseEvent');

/**
 * 动态对象更新事件
 */
class DynamicObjectUpdateEvent extends BaseEvent {
    constructor(objectId, fieldCode, value) {
        super('DynamicObjectUpdate', objectId);
        this.fieldCode = fieldCode; // 'g', 'd', 's', 'p', etc.
        this.value = value;
    }
}

module.exports = DynamicObjectUpdateEvent;

