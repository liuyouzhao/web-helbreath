/**
 * 事件分发器
 * 负责分发协议解析后的事件到对应的处理器
 */
class EventDispatcher {
    constructor() {
        this.listeners = new Map();
    }

    /**
     * 注册事件监听器
     * @param {string} eventType - 事件类型（如 'DynamicObjectInsert', 'DynamicObjectUpdate' 等）
     * @param {Function} handler - 事件处理函数
     */
    on(eventType, handler) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, []);
        }
        this.listeners.get(eventType).push(handler);
    }

    /**
     * 移除事件监听器
     * @param {string} eventType
     * @param {Function} handler
     */
    off(eventType, handler) {
        if (!this.listeners.has(eventType)) return;
        const handlers = this.listeners.get(eventType);
        const index = handlers.indexOf(handler);
        if (index !== -1) {
            handlers.splice(index, 1);
        }
    }

    /**
     * 分发事件
     * @param {BaseEvent} event - 事件对象
     */
    dispatch(event) {
        if (!event || !event.type) {
            return;
        }
        
        const handlers = this.listeners.get(event.type);
        if (handlers && handlers.length > 0) {
            for (const handler of handlers) {
                try {
                    handler(event);
                } catch (error) {
                    console.error(`[EventDispatcher] Error handling event ${event.type}:`, error);
                }
            }
        }
    }

    /**
     * 批量分发事件
     * @param {Array<BaseEvent>} events
     */
    dispatchBatch(events) {
        if (!Array.isArray(events) || events.length === 0) return;
        for (const event of events) {
            this.dispatch(event);
        }
    }
}

if (typeof window !== 'undefined') {
    window.EventDispatcher = EventDispatcher;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventDispatcher;
}

