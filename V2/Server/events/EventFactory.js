const DynamicObjectInsertEvent = require('./DynamicObjectInsertEvent');
const DynamicObjectUpdateEvent = require('./DynamicObjectUpdateEvent');
const DynamicObjectRemoveEvent = require('./DynamicObjectRemoveEvent');

/**
 * 事件工厂
 * 从MockWorld的characters状态生成对应的事件
 */
class EventFactory {
    /**
     * 从character实体创建插入事件
     * @param {Object} entity - MockWorld中的entity对象
     * @returns {DynamicObjectInsertEvent}
     */
    createDynamicObjectInsertEvent(entity) {
        return new DynamicObjectInsertEvent(
            entity.id,
            entity.gridX,
            entity.gridY,
            entity.gender,
            entity.skin,
            entity.appr1,
            entity.appr2,
            entity.appr3,
            entity.appr4,
            entity.apprColor,
            entity.direction,
            entity.pose,
            entity.speed
        );
    }

    /**
     * 从character实体和更新的字段创建更新事件
     * @param {Object} entity - MockWorld中的entity对象
     * @param {Array<string>} updatedFields - 更新的字段列表，如 ['g', 'd', 's', 'p']
     * @returns {Array<DynamicObjectUpdateEvent>}
     */
    createDynamicObjectUpdateEvents(entity, updatedFields) {
        const events = [];
        for (const field of updatedFields) {
            let value;
            switch (field) {
                case 'g': // grid position
                    value = (entity.gridX << 16) | entity.gridY;
                    break;
                case 'd': // direction
                    value = entity.direction;
                    break;
                case 's': // speed
                    value = entity.speed;
                    break;
                case 'p': // pose
                    value = entity.pose;
                    break;
                default:
                    continue; // Skip unknown fields
            }
            events.push(new DynamicObjectUpdateEvent(entity.id, field, value));
        }
        return events;
    }

    /**
     * 创建移除事件
     * @param {number} objectId
     * @returns {DynamicObjectRemoveEvent}
     */
    createDynamicObjectRemoveEvent(objectId) {
        return new DynamicObjectRemoveEvent(objectId);
    }

    /**
     * 从charactersHavingDeltas数组批量创建更新事件
     * @param {Array} charactersHavingDeltas - [{character, updatedFields}, ...]
     * @returns {Array<DynamicObjectUpdateEvent>}
     */
    createUpdateEventsFromCharacters(charactersHavingDeltas) {
        const events = [];
        for (const { character, updatedFields } of charactersHavingDeltas) {
            if (!character || !character.id || !updatedFields || updatedFields.length === 0) {
                continue;
            }
            const updateEvents = this.createDynamicObjectUpdateEvents(character, updatedFields);
            events.push(...updateEvents);
        }
        return events;
    }
}

module.exports = EventFactory;

