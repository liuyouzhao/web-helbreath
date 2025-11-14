/**
 * 协议处理器
 * 负责解析delta协议并分发事件
 */
class ProtocolHandler {
    constructor() {
        // 延迟获取依赖（避免脚本加载顺序问题）
        this._getDependencies();
        this.parser = new this._DeltaProtocolParser();
        this.dispatcher = new this._EventDispatcher();
    }

    /**
     * 获取依赖项（延迟加载，支持浏览器和Node环境）
     * @private
     */
    _getDependencies() {
        if (this._DeltaProtocolParser && this._EventDispatcher) {
            return; // 已经获取过了
        }

        // 浏览器环境：使用全局变量；Node环境：使用require
        this._DeltaProtocolParser = (typeof window !== 'undefined' && window.DeltaProtocolParser) ||
                                    (typeof require !== 'undefined' && require('./DeltaProtocolParser'));
        this._EventDispatcher = (typeof window !== 'undefined' && window.EventDispatcher) ||
                               (typeof require !== 'undefined' && require('./EventDispatcher'));

        if (!this._DeltaProtocolParser || !this._EventDispatcher) {
            throw new Error('ProtocolHandler: DeltaProtocolParser or EventDispatcher not found. Please ensure network scripts are loaded in correct order.');
        }
    }

    /**
     * 处理delta数组
     * 解析delta协议并分发对应的事件
     * @param {Array} deltaArray - Delta对象数组
     */
    processDeltas(deltaArray) {
        if (!Array.isArray(deltaArray) || deltaArray.length === 0) return;
        
        // 解析delta为事件
        const events = this.parser.parseDeltaArray(deltaArray);
        
        // 分发事件
        this.dispatcher.dispatchBatch(events);
    }

    /**
     * 注册事件监听器
     * @param {string} eventType - 事件类型
     * @param {Function} handler - 事件处理函数
     */
    on(eventType, handler) {
        this.dispatcher.on(eventType, handler);
    }

    /**
     * 移除事件监听器
     * @param {string} eventType
     * @param {Function} handler
     */
    off(eventType, handler) {
        this.dispatcher.off(eventType, handler);
    }

    /**
     * 获取事件分发器（用于高级用法）
     * @returns {EventDispatcher}
     */
    getDispatcher() {
        return this.dispatcher;
    }

    /**
     * 获取协议解析器（用于高级用法）
     * @returns {DeltaProtocolParser}
     */
    getParser() {
        return this.parser;
    }
}

if (typeof window !== 'undefined') {
    window.ProtocolHandler = ProtocolHandler;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProtocolHandler;
}

