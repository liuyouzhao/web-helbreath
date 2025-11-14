const BaseEvent = require('./BaseEvent');

/**
 * 动态对象移除事件
 */
class DynamicObjectRemoveEvent extends BaseEvent {
    constructor(objectId) {
        super('DynamicObjectRemove', objectId);
    }
}

module.exports = DynamicObjectRemoveEvent;

