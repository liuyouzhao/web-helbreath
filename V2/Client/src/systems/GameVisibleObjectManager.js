class GameVisibleObjectManager {
    constructor(camera, options) {
        this.camera = camera;
        this.characterVisibleRefs = []; // Visible Area grid level indexes
        this.staticVisibleRefs = [];
        this.effectVisibleRefs = [];
        this.characterObjects = []; // characters
        this.effectObjects = [];  // effects
        this.staticObjects = []; // items on the ground
        this.options = options;
        this.movementSystem = new Movement(this.options);
        
        // 注册事件处理器
        this._setupEventHandlers();
        
        // 为向后兼容的apply()方法缓存ProtocolHandler实例
        this._protocolHandler = null;
    }

    /**
     * 设置事件处理器
     * @private
     */
    _setupEventHandlers() {
        // 角色对象事件
        this.onCharacterObjectInsert = this._handleCharacterObjectInsert.bind(this);
        this.onCharacterObjectUpdate = this._handleCharacterObjectUpdate.bind(this);
        this.onCharacterObjectRemove = this._handleCharacterObjectRemove.bind(this);
        
        // 静态对象事件（预留）
        this.onStaticObjectInsert = this._handleStaticObjectInsert.bind(this);
        this.onStaticObjectUpdate = this._handleStaticObjectUpdate.bind(this);
        this.onStaticObjectRemove = this._handleStaticObjectRemove.bind(this);
        
        // 特效对象事件（预留）
        this.onEffectObjectInsert = this._handleEffectObjectInsert.bind(this);
        this.onEffectObjectUpdate = this._handleEffectObjectUpdate.bind(this);
        this.onEffectObjectRemove = this._handleEffectObjectRemove.bind(this);
    }

    /**
     * 处理角色对象插入事件
     * @param {CharacterObjectInsertEvent} event
     * @private
     */
    _handleCharacterObjectInsert(event) {
        this._insertVisible(event.objectId, event.payload);
    }

    /**
     * 处理角色对象更新事件
     * @param {CharacterObjectUpdateEvent} event
     * @private
     */
    _handleCharacterObjectUpdate(event) {
        this._updateVisible(event.objectId, event.fieldCode, event.value);
    }

    /**
     * 处理角色对象移除事件
     * @param {CharacterObjectRemoveEvent} event
     * @private
     */
    _handleCharacterObjectRemove(event) {
        this._removeVisible(event.objectId);
    }

    /**
     * 处理静态对象插入事件（预留）
     * @param {StaticObjectInsertEvent} event
     * @private
     */
    _handleStaticObjectInsert(event) {
        // reserved for future static object inserts
    }

    /**
     * 处理静态对象更新事件（预留）
     * @param {StaticObjectUpdateEvent} event
     * @private
     */
    _handleStaticObjectUpdate(event) {
        // reserved for future static object updates
    }

    /**
     * 处理静态对象移除事件（预留）
     * @param {StaticObjectRemoveEvent} event
     * @private
     */
    _handleStaticObjectRemove(event) {
        // reserved for future static object removes
    }

    /**
     * 处理特效对象插入事件（预留）
     * @param {EffectObjectInsertEvent} event
     * @private
     */
    _handleEffectObjectInsert(event) {
        // reserved for future effect object inserts
    }

    /**
     * 处理特效对象更新事件（预留）
     * @param {EffectObjectUpdateEvent} event
     * @private
     */
    _handleEffectObjectUpdate(event) {
        // reserved for future effect object updates
    }

    /**
     * 处理特效对象移除事件（预留）
     * @param {EffectObjectRemoveEvent} event
     * @private
     */
    _handleEffectObjectRemove(event) {
        // reserved for future effect object removes
    }

    /**
     * 处理事件更新（从服务器接收的delta数组）
     * @param {Array} deltaArray - Delta数组
     */
    onEvent(deltaArray) {
        if (!Array.isArray(deltaArray) || deltaArray.length === 0) return;

        // 延迟初始化ProtocolHandler（避免循环依赖）
        if (!this._protocolHandler) {
            // 浏览器环境：使用全局变量；Node环境：使用require
            const ProtocolHandler = (typeof window !== 'undefined' && window.ProtocolHandler) || 
                                    (typeof require !== 'undefined' && require('../network/ProtocolHandler'));
            
            if (!ProtocolHandler) {
                console.error('[GameVisibleObjectManager] ProtocolHandler not found. Please include network scripts in HTML.');
                return;
            }
            
            this._protocolHandler = new ProtocolHandler();
            
            // 注册事件处理器
            this._protocolHandler.on('DynamicObjectInsert', this.onCharacterObjectInsert);
            this._protocolHandler.on('DynamicObjectUpdate', this.onCharacterObjectUpdate);
            this._protocolHandler.on('DynamicObjectRemove', this.onCharacterObjectRemove);
            this._protocolHandler.on('StaticObjectInsert', this.onStaticObjectInsert);
            this._protocolHandler.on('StaticObjectUpdate', this.onStaticObjectUpdate);
            this._protocolHandler.on('StaticObjectRemove', this.onStaticObjectRemove);
            this._protocolHandler.on('EffectObjectInsert', this.onEffectObjectInsert);
            this._protocolHandler.on('EffectObjectUpdate', this.onEffectObjectUpdate);
            this._protocolHandler.on('EffectObjectRemove', this.onEffectObjectRemove);
        }
        
        // 使用ProtocolHandler处理delta（协议解析逻辑已分离到DeltaProtocolParser）
        this._protocolHandler.processDeltas(deltaArray);
    }

    /**
     * 客户端更新方法（用于流畅运动、动画等）
     * @param {number} frameTime - 帧时间
     * @param {Array<Function>} begins - 开始回调函数数组
     * @param {Array<Function>} hooks - 更新回调函数数组
     * @param {Array<Function>} ends - 结束回调函数数组
     */
    onUpdate(frameTime, begins = [], hooks = [], ends = []) {
        const viewGridRect = this.camera.getGridRect();
        if (!viewGridRect) return;
        const stride = this.camera.gridNumX;
        if (!stride) return;
        const gridLeft = Math.max(0, viewGridRect.x);
        const gridTop = Math.max(0, viewGridRect.y);
        const gridRight = Math.min(stride - 1, gridLeft + viewGridRect.w);
        const gridBottom = Math.min(this.camera.gridNumY - 1, gridTop + viewGridRect.h);

        for (const begin of begins) {
            if (begin) begin();
        }

        for (let gridY = gridTop; gridY <= gridBottom; gridY++) {
            const rowOffset = gridY * stride;
            for (let gridX = gridLeft; gridX <= gridRight; gridX++) {
                const index = rowOffset + gridX;
                const obj = this.characterVisibleRefs[index];
                if(obj) {
                    for (const hook of hooks) {
                        if (hook) hook(obj, frameTime);
                    }
                }
            }
        }

        for(const end of ends) {
            if (end) end();
        }
    }

    /**
     * Update a single object field, routing by id.
     * @param {number} originalId
     * @param {string|null} fieldCode
     * @param {number} value
     * @private
     */
    _updateVisible(originalId, fieldCode, value) {
        const { target, index } = this._resolveTargetAndIndex(originalId);
        switch (target) {
            case 'dynamic': {
                if (index < 0) return;
                if (!this.characterObjects[index]) {
                    // 警告：尝试更新不存在的对象（可能是insert丢失或对象被移除）
                    if (fieldCode === 'g') {
                        console.warn(`[GameVisibleObjectManager] 尝试更新不存在对象的位置: id=${originalId}, index=${index}, fieldCode=${fieldCode}, value=${value}`);
                    }
                    return;
                }
                this._updateCharacterField(this.characterObjects[index], fieldCode, value);
                break;
            }
            case 'static': {
                // reserved for future static object updates
                break;
            }
            case 'effect': {
                // reserved for future effect object updates
                break;
            }
            default:
                break;
        }
    }

    /**
     * Insert an object using original id and raw payload.
     * @param {number} originalId
     * @param {*} rawValue
     * @private
     */
    _insertVisible(originalId, rawValue) {
        const { target, index } = this._resolveTargetAndIndex(originalId);
        switch (target) {
            case 'dynamic': {
                if (index < 0) return;
                if (!this.characterObjects[index]) {
                    this.characterObjects[index] = new CharacterObject();
                }
                const obj = this.characterObjects[index];
                obj.id = originalId;

                // Parse 21-byte payload:
                // 0-1:x(2), 2-3:y(2), 4-5:appr1(2), 6-7:appr2(2), 8-9:appr3(2), 10-11:appr4(2)
                // 12-15:apprColor(4), 16:direction(1), 17:pose(1), 18:speed(1), 19-20:reserved
                const bytes = this._toByteArray(rawValue, 21);
                const x = this._readU16BE(bytes, 0);
                const y = this._readU16BE(bytes, 2);
                const genderByte = bytes[4] || 0;
                const bodyByte = bytes[5] || 0;
                const appr1 = this._readU16BE(bytes, 6);
                const appr2 = this._readU16BE(bytes, 8);
                const appr3 = this._readU16BE(bytes, 10);
                const appr4 = this._readU16BE(bytes, 12);
                const apprColor = this._readU32BE(bytes, 14);
                const direction = bytes[18] || 0;
                const pose = bytes[19] || 0;
                const speed = bytes[20] || 0;

                // Save old grid position before updating (needed to clear old grid reference)
                // Only clear if the object already has a valid position and it's different from the new one
                const oldX = (obj.x !== undefined && obj.x !== null) ? obj.x : null;
                const oldY = (obj.y !== undefined && obj.y !== null) ? obj.y : null;
                const oldIndex = (oldX !== null && oldY !== null) 
                    ? (oldY * this.options.horizontalGrids + oldX) 
                    : -1;
                const newIndex = y * this.options.horizontalGrids + x;

                // Clear old grid reference if object was in a different cell
                // This prevents objects from being referenced in multiple grid cells simultaneously
                if (oldIndex >= 0 && oldIndex !== newIndex) {
                    const oldRef = this.characterVisibleRefs[oldIndex];
                    if (oldRef && oldRef.id === obj.id) {
                        this.characterVisibleRefs[oldIndex] = null;
                    }
                }
                const oldGridX = obj.x;
                const oldGridY = obj.y;
                obj.x = x;
                obj.y = y;
                obj.gender = String.fromCharCode(genderByte);
                obj.skin = String.fromCharCode(bodyByte);
                obj.appr1 = appr1;
                obj.appr2 = appr2;
                obj.appr3 = appr3;
                obj.appr4 = appr4;
                obj.apprColor = apprColor >>> 0;
                obj.direction = direction & 0xFF;
                obj.pose = pose & 0xFF;
                obj.speed = speed & 0xFF;

                // Initialize remaining fields to defaults; they can be updated later via 'u' deltas
                obj.apprColor = (obj.apprColor === null || obj.apprColor === undefined) ? 0 : obj.apprColor;
                obj.direction = (obj.direction === null || obj.direction === undefined) ? 0 : obj.direction;
                obj.pose = (obj.pose === null || obj.pose === undefined) ? 0 : obj.pose;

                if (!obj.boundAnimations || obj.boundAnimations.length < 2) {
                    const bodyAnimation = new BodyAnimation();
                    const equipmentsAnimation = new EquipmentsAnimation();
                    obj.boundAnimations = [ bodyAnimation, equipmentsAnimation ];
                }

                if (obj.boundAnimations[0]) {
                    obj.boundAnimations[0].setMode(obj.pose, obj.appr2 || 0);
                }
                if (obj.boundAnimations[1]) {
                    obj.boundAnimations[1].setMode(obj.pose, obj.appr2 || 0);
                }

                obj.offlineX = (x + 0.5) * this.options.gridWidth;
                obj.offlineY = (y + 0.5) * this.options.gridHeight;
                obj.gridX = x;
                obj.gridY = y;

                this.characterVisibleRefs[newIndex] = obj;
                break;
            }
            case 'static': {
                // reserved for future static object inserts
                break;
            }
            case 'effect': {
                // reserved for future effect object inserts
                break;
            }
            default:
                break;
        }
    }

    /**
     * Remove an object by original id (routes by type).
     * @param {number} originalId
     * @private
     */
    _removeVisible(originalId) {
        const { target, index } = this._resolveTargetAndIndex(originalId);
        switch (target) {
            case 'dynamic': {
                if (index >= 0 && index < this.characterObjects.length) {
                    const obj = this.characterObjects[index];
                    this.characterVisibleRefs[obj.y * this.options.horizontalGrids + obj.x] = null;
                    this.characterObjects[index] = null;
                }
                break;
            }
            case 'static': {
                // reserved for future static object removes
                break;
            }
            case 'effect': {
                // reserved for future effect object removes
                break;
            }
            default:
                break;
        }
    }

    /**
     * Determine which collection an id belongs to and normalize index.
     * - static: [0, 65535]
     * - dynamic: [65536, 16065535]
     * - effect: [16065536, 32131071]
     * @param {number} id
     * @returns {{target:'static'|'dynamic'|'effect'|'unknown', index:number}}
     * @private
     */
    _resolveTargetAndIndex(id) {
        const numericId = this._normalizeInt(id);
        if (numericId >= 65536 && numericId <= 16065535) {
            return { target: 'dynamic', index: numericId - 65536 };
        } else if (numericId >= 0 && numericId <= 65535) {
            return { target: 'static', index: numericId };
        } else if (numericId >= 16065536 && numericId <= 32131071) {
            return { target: 'effect', index: numericId - 16065536 };
        }
        return { target: 'unknown', index: -1 };
    }

    _normalizeInt(v) {
        const n = Number(v);
        if (!Number.isFinite(n)) return 0;
        return (n >>> 0);
    }

    _toByteArray(value, expectedLen) {
        const out = new Uint8Array(expectedLen);
        if (value == null) return out;

        if (value instanceof Uint8Array) {
            out.set(value.subarray(0, expectedLen));
            return out;
        }

        if (typeof Buffer !== 'undefined' && typeof Buffer.isBuffer === 'function' && Buffer.isBuffer(value)) {
            for (let i = 0; i < expectedLen && i < value.length; i++) out[i] = value[i];
            return out;
        }

        if (Array.isArray(value)) {
            const len = Math.min(expectedLen, value.length);
            for (let i = 0; i < len; i++) out[i] = Number(value[i]) & 0xFF;
            return out;
        }

        if (typeof value === 'string') {
            const hex = value.replace(/[^0-9a-fA-F]/g, '');
            const byteLen = Math.min(expectedLen, Math.floor(hex.length / 2));
            for (let i = 0; i < byteLen; i++) {
                out[i] = parseInt(hex.substr(i * 2, 2), 16) & 0xFF;
            }
            return out;
        }

        return out;
    }

    _readU16BE(bytes, offset) {
        const b0 = bytes[offset] || 0;
        const b1 = bytes[offset + 1] || 0;
        return ((b0 << 8) | b1) >>> 0;
    }

    _readU32BE(bytes, offset) {
        const b0 = bytes[offset] || 0;
        const b1 = bytes[offset + 1] || 0;
        const b2 = bytes[offset + 2] || 0;
        const b3 = bytes[offset + 3] || 0;
        return (((b0 << 24) >>> 0) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    }

    _updateCharacterField(obj, fieldCode, value) {
        if (!obj || !fieldCode) return;
        switch (fieldCode) {
            case 'g': {
                const x = (value >>> 16) & 0xFFFF;
                const y = value & 0xFFFF;
                const newIndex = y * this.options.horizontalGrids + x;

                const oldIndex = obj.y * this.options.horizontalGrids + obj.x;
                
                
                if (this.characterVisibleRefs[oldIndex])
                    this.characterVisibleRefs[oldIndex] = null;
               
                obj.oldX = obj.x;
                obj.oldY = obj.y;
                obj.x = x;
                obj.y = y;
                // 同步更新gridX和gridY（保持一致性）
                obj.gridX = x;
                obj.gridY = y;
                
                // 检查新位置是否在视野内
                const viewGridRect = this.camera ? this.camera.getGridRect() : null;
                const isInViewport = viewGridRect && 
                    x >= viewGridRect.x && 
                    x < viewGridRect.x + viewGridRect.w &&
                    y >= viewGridRect.y && 
                    y < viewGridRect.y + viewGridRect.h;
                
                if (!isInViewport) {
                    // 不在视野内，直接更新 offlineX/offlineY 到 grid center
                    // 因为 offlineSyncHook 只在视野内的对象上执行
                    const gridCenterX = (x + 0.5) * this.options.gridWidth;
                    const gridCenterY = (y + 0.5) * this.options.gridHeight;
                    obj.offlineX = gridCenterX;
                    obj.offlineY = gridCenterY;
                }
                // 如果在视野内，让 offlineSyncHook 来处理平滑过渡，避免跳跃

                this.characterVisibleRefs[newIndex] = obj;
                break;
            }
            case '1':
                obj.appr1 = value;
                break;
            case '2':
                obj.appr2 = value;
                break;
            case '3':
                obj.appr3 = value;
                break;
            case '4':
                obj.appr4 = value;
                break;
            case 'c':
                obj.apprColor = value;
                break;
            case 'd':
                obj.direction = value & 0xFF;
                break;
            case 'p':
                obj.pose = value;
                for (const animation of obj.boundAnimations) {
                    animation.setMode(obj.pose, obj.appr2);
                }
                break;
            case 's':
                obj.speed = value & 0xFF;
                break;
            default:
                break;
        }
    }

    /**
     * 获取所有角色对象（向后兼容方法，测试用）
     * @returns {Array<CharacterObject>}
     */
    getCharacterObjects() {
        return this.characterObjects;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameVisibleObjectManager;
}


