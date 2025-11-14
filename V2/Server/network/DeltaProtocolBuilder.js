const DynamicObjectInsertEvent = require('../events/DynamicObjectInsertEvent');
const DynamicObjectUpdateEvent = require('../events/DynamicObjectUpdateEvent');
const DynamicObjectRemoveEvent = require('../events/DynamicObjectRemoveEvent');

/**
 * Delta协议构建器
 * 负责将事件对象转换为delta协议报文
 */
class DeltaProtocolBuilder {
    /**
     * 将事件转换为delta协议对象
     * @param {BaseEvent} event - 事件对象
     * @returns {Object|null} Delta对象 {id, op, value}，如果无法转换则返回null
     */
    buildDeltaFromEvent(event) {
        if (!event || !event.type) {
            return null;
        }

        switch (event.type) {
            case 'DynamicObjectInsert':
                return this._buildInsertDelta(event);
            case 'DynamicObjectUpdate':
                return this._buildUpdateDelta(event);
            case 'DynamicObjectRemove':
                return this._buildRemoveDelta(event);
            default:
                return null;
        }
    }

    /**
     * 批量将事件数组转换为delta数组（压缩优化：合并同一objectId的多个事件）
     * @param {Array<BaseEvent>} events
     * @returns {Array<Object>} Delta对象数组（可能包含合并的delta）
     */
    buildDeltasFromEvents(events) {
        if (!Array.isArray(events) || events.length === 0) {
            return [];
        }

        // 按 objectId 分组事件
        const eventsByObjectId = new Map();
        
        for (const event of events) {
            if (!event || !event.objectId) continue;
            
            const objectId = event.objectId;
            if (!eventsByObjectId.has(objectId)) {
                eventsByObjectId.set(objectId, []);
            }
            eventsByObjectId.get(objectId).push(event);
        }

        const deltas = [];
        
        // 处理每个 objectId 的事件组
        for (const [objectId, eventGroup] of eventsByObjectId) {
            // 去重：对于相同类型的事件，只保留最新的（基于timestamp）
            const deduplicatedEvents = this._deduplicateEvents(eventGroup);
            
            // 如果只有一个事件，使用传统格式
            if (deduplicatedEvents.length === 1) {
                const delta = this.buildDeltaFromEvent(deduplicatedEvents[0]);
                if (delta) {
                    deltas.push(delta);
                }
            } else {
                // 多个事件，使用合并格式
                const mergedDelta = this._buildMergedDelta(objectId, deduplicatedEvents);
                if (mergedDelta) {
                    deltas.push(mergedDelta);
                }
            }
        }
        
        return deltas;
    }

    /**
     * 去重事件：对于相同类型的事件，只保留最新的（基于timestamp）
     * @param {Array<BaseEvent>} events
     * @returns {Array<BaseEvent>} 去重后的事件数组
     * @private
     */
    _deduplicateEvents(events) {
        // 按事件类型分组
        const eventsByType = new Map();
        
        for (const event of events) {
            const key = `${event.type}_${event.fieldCode || ''}`; // Update事件需要包含fieldCode
            
            if (!eventsByType.has(key)) {
                eventsByType.set(key, []);
            }
            eventsByType.get(key).push(event);
        }
        
        // 对于每组相同类型的事件，只保留最新的
        const deduplicated = [];
        for (const [key, eventGroup] of eventsByType) {
            // 按timestamp降序排序，取最新的
            eventGroup.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
            deduplicated.push(eventGroup[0]);
        }
        
        return deduplicated;
    }

    /**
     * 构建合并的delta（同一objectId的多个操作）
     * @param {number} objectId
     * @param {Array<BaseEvent>} events
     * @returns {Object|null} 合并后的delta对象
     * @private
     */
    _buildMergedDelta(objectId, events) {
        if (!events || events.length === 0) return null;
        
        // 分离 Insert、Update、Remove 操作
        let insertEvent = null;
        let removeEvent = null;
        const updateOps = [];
        
        for (const event of events) {
            if (event.type === 'DynamicObjectInsert' || event.type === 'StaticObjectInsert' || event.type === 'EffectObjectInsert') {
                insertEvent = event;
            } else if (event.type === 'DynamicObjectRemove' || event.type === 'StaticObjectRemove' || event.type === 'EffectObjectRemove') {
                removeEvent = event;
            } else if (event.type === 'DynamicObjectUpdate' || event.type === 'StaticObjectUpdate' || event.type === 'EffectObjectUpdate') {
                updateOps.push({
                    op: 'u' + event.fieldCode,
                    value: event.value
                });
            }
        }
        
        // Insert 和 Remove 操作不能合并，需要单独处理
        // 如果同时有 Insert 和 Remove，Remove 优先
        if (removeEvent) {
            return this._buildRemoveDelta(removeEvent);
        }
        
        if (insertEvent) {
            // Insert 操作单独处理，Update 操作可以附加
            const insertDelta = this._buildInsertDelta(insertEvent);
            if (updateOps.length > 0) {
                // 合并格式：Insert + Updates
                return {
                    id: objectId,
                    op: 'i0',
                    value: insertDelta.value,
                    updates: updateOps // 附加的更新操作
                };
            }
            return insertDelta;
        }
        
        // 只有 Update 操作，使用合并格式
        if (updateOps.length > 0) {
            return {
                id: objectId,
                ops: updateOps // 多个更新操作
            };
        }
        
        return null;
    }

    /**
     * 构建Insert delta
     * @param {DynamicObjectInsertEvent} event
     * @returns {Object}
     * @private
     */
    _buildInsertDelta(event) {
        // 构建21字节的payload
        const payload = new Uint8Array(21);
        
        // 0-1: gridX (2 bytes)
        payload[0] = (event.gridX >> 8) & 0xFF;
        payload[1] = event.gridX & 0xFF;
        
        // 2-3: gridY (2 bytes)
        payload[2] = (event.gridY >> 8) & 0xFF;
        payload[3] = event.gridY & 0xFF;
        
        // 4: gender (1 byte)
        payload[4] = event.gender.charCodeAt(0);
        
        // 5: skin (1 byte)
        payload[5] = event.skin.charCodeAt(0);
        
        // 6-7: appr1 (2 bytes)
        payload[6] = (event.appr1 >> 8) & 0xFF;
        payload[7] = event.appr1 & 0xFF;
        
        // 8-9: appr2 (2 bytes)
        payload[8] = (event.appr2 >> 8) & 0xFF;
        payload[9] = event.appr2 & 0xFF;
        
        // 10-11: appr3 (2 bytes)
        payload[10] = (event.appr3 >> 8) & 0xFF;
        payload[11] = event.appr3 & 0xFF;
        
        // 12-13: appr4 (2 bytes)
        payload[12] = (event.appr4 >> 8) & 0xFF;
        payload[13] = event.appr4 & 0xFF;
        
        // 14-17: apprColor (4 bytes)
        payload[14] = (event.apprColor >>> 24) & 0xFF;
        payload[15] = (event.apprColor >>> 16) & 0xFF;
        payload[16] = (event.apprColor >>> 8) & 0xFF;
        payload[17] = event.apprColor & 0xFF;
        
        // 18: direction (1 byte)
        payload[18] = event.direction & 0xFF;
        
        // 19: pose (1 byte)
        payload[19] = event.pose & 0xFF;
        
        // 20: speed (1 byte)
        payload[20] = event.speed & 0xFF;
        
        // 转换为Array以便JSON序列化
        return {
            id: event.objectId,
            op: 'i0',
            value: Array.from(payload)
        };
    }

    /**
     * 构建Update delta
     * @param {DynamicObjectUpdateEvent} event
     * @returns {Object}
     * @private
     */
    _buildUpdateDelta(event) {
        return {
            id: event.objectId,
            op: 'u' + event.fieldCode,
            value: event.value
        };
    }

    /**
     * 构建Remove delta
     * @param {DynamicObjectRemoveEvent} event
     * @returns {Object}
     * @private
     */
    _buildRemoveDelta(event) {
        return {
            id: event.objectId,
            op: 'r0',
            value: 0
        };
    }
}

module.exports = DeltaProtocolBuilder;

