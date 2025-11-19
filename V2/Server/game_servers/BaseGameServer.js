/**
 * BaseGameServer - 基础游戏服务器类
 * 提供所有地图服务器的共同功能
 */
const http = require('http');
const WebSocket = require('ws');
const MockWorld = require('../MockWorld');
const PlayerManager = require('../PlayerManager');
const PlayerConnections = require('../PlayerConnections');
const EventFactory = require('../events/EventFactory');
const DeltaProtocolBuilder = require('../network/DeltaProtocolBuilder');
const CharacterPersistenceService = require('../services/CharacterPersistenceService');

class BaseGameServer {
    /**
     * @param {Object} config - 服务器配置
     * @param {number} config.port - 服务器端口
     * @param {string} config.mapName - 地图名称
     * @param {Object} config.worldConfig - 世界配置
     * @param {Object} config.dbConfig - 数据库配置
     */
    constructor(config = {}) {
        if (!config.port) {
            throw new Error('Port is required for game server');
        }
        if (!config.mapName) {
            throw new Error('Map name is required for game server');
        }

        this.port = config.port;
        this.mapName = config.mapName;
        
        // 世界实例
        this.world = new MockWorld({
            gridSize: config.worldConfig?.gridSize || 32,
            gridNumX: config.worldConfig?.gridNumX || 500,
            gridNumY: config.worldConfig?.gridNumY || 500,
            updateInterval: config.worldConfig?.updateInterval || 2000
        });
        
        // 玩家和角色管理
        this.playerManager = new PlayerManager();
        this.playerConnections = new PlayerConnections();
        
        // 事件和协议
        this.eventFactory = new EventFactory();
        this.deltaProtocolBuilder = new DeltaProtocolBuilder();
        
        // 持久化服务
        this.persistenceService = new CharacterPersistenceService(
            config.dbConfig || {}, 
            this.world
        );
        
        // 服务器实例
        this.server = null;
        this.wss = null;
        
        // 角色和玩家列表（每个服务器实例独立）
        this.characters = new Map(); // characterId -> character data
        this.players = new Map(); // playerId -> player data
        
        // 更新节流
        this.lastRegularUpdateTime = 0;
        this.REGULAR_UPDATE_INTERVAL = 100; // 100ms = 10 QPS
        this.pendingUpdates = [];
    }
    
    /**
     * 启动服务器
     */
    start() {
        // 创建 HTTP 服务器
        this.server = http.createServer();
        
        // 创建 WebSocket 服务器
        this.wss = new WebSocket.Server({ server: this.server });
        
        // 设置 WebSocket 处理器
        this._setupWebSocketHandlers();
        
        // 设置世界更新处理器
        this._setupWorldUpdateHandlers();
        
        // 启动世界
        this.world.start();
        
        // 启动持久化服务
        this.persistenceService.start();
        
        // 启动服务器
        this.server.listen(this.port, () => {
            console.log(`[${this.constructor.name}] WebSocket server listening on ws://localhost:${this.port} (Map: ${this.mapName})`);
        });
    }
    
    /**
     * 设置 WebSocket 处理器
     * @private
     */
    _setupWebSocketHandlers() {
        this.wss.on('connection', (ws, req) => {
            const playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            // 注册玩家连接
            this.playerConnections.createConnection(playerId, {
                socket: ws,
                ip: req.socket.remoteAddress,
                port: req.socket.remotePort
            });
            
            // 初始化玩家状态
            this.playerManager.upsertPlayer(playerId, {
                cameraLocation: { x: 0, y: 0 },
                viewGridPort: {
                    left: 0,
                    top: 0,
                    width: 0,
                    height: 0
                },
                character: null
            });
            
            // 保存到玩家列表
            this.players.set(playerId, {
                id: playerId,
                connectedAt: Date.now(),
                mapName: this.mapName
            });
            
            // 发送 hello 消息
            ws.send(JSON.stringify({
                type: 'hello',
                playerId: playerId,
                mapName: this.mapName,
                gridSize: this.world.gridSize,
                gridNumX: this.world.gridNumX,
                gridNumY: this.world.gridNumY
            }));
            
            // 发送快照
            const snapshot = this.world.getSnapshot();
            if (snapshot && snapshot.length > 0) {
                ws.send(JSON.stringify({
                    type: 'delta',
                    payload: snapshot
                }));
                
                // 初始化可见实体集合
                const initialEntityIds = new Set(snapshot.map(delta => delta.id).filter(id => id !== undefined));
                this.playerManager.setVisibleEntityIds(playerId, initialEntityIds);
                this.playerManager.markEntitiesInsertSent(playerId, initialEntityIds);
            }
            
            // 处理消息
            ws.on('message', (msg) => {
                this._handleMessage(playerId, msg);
            });
            
            ws.on('error', (error) => {
                console.error(`[${this.constructor.name}] WebSocket error for player ${playerId}:`, error);
            });
            
            ws.on('close', () => {
                this._handleDisconnect(playerId);
            });
        });
    }
    
    /**
     * 处理消息
     * @private
     */
    _handleMessage(playerId, msg) {
        try {
            const data = JSON.parse(msg);
            
            if (data.type === 'playerStatus') {
                const player = this.playerManager.getPlayer(playerId);
                if (player && data.status && data.status.viewGridPort) {
                    const vgp = data.status.viewGridPort;
                    this.playerManager.updateViewGridPort(
                        playerId,
                        vgp.left,
                        vgp.top,
                        vgp.width,
                        vgp.height
                    );
                }
            } else if (data.type === 'selectCharacter') {
                // 子类可以重写此方法处理角色选择
                this.onCharacterSelect(playerId, data);
            }
        } catch (error) {
            // 忽略解析错误
        }
    }
    
    /**
     * 处理断开连接
     * @private
     */
    _handleDisconnect(playerId) {
        this.playerConnections.deleteConnection(playerId);
        this.playerManager.removePlayer(playerId);
        this.players.delete(playerId);
        
        // 从世界中移除玩家的角色
        const player = this.playerManager.getPlayer(playerId);
        if (player && player.character) {
            // 可以在这里保存角色状态
        }
    }
    
    /**
     * 设置世界更新处理器
     * @private
     */
    _setupWorldUpdateHandlers() {
        // 处理角色更新
        this.world.on('charactersHavingDeltas', (charactersHavingDeltas, immediate = false) => {
            if (!charactersHavingDeltas || charactersHavingDeltas.length === 0) return;
            
            const now = Date.now();
            
            if (immediate) {
                this._sendCharacterUpdates(charactersHavingDeltas);
                return;
            }
            
            // 节流到 10 QPS
            if (now - this.lastRegularUpdateTime >= this.REGULAR_UPDATE_INTERVAL) {
                this.lastRegularUpdateTime = now;
                this._sendCharacterUpdates(charactersHavingDeltas);
                // 处理待处理的更新
                if (this.pendingUpdates.length > 0) {
                    const pending = this.pendingUpdates;
                    this.pendingUpdates = [];
                    this._sendCharacterUpdates(pending);
                }
            } else {
                // 合并更新
                for (const update of charactersHavingDeltas) {
                    const existingIndex = this.pendingUpdates.findIndex(p => p.character.id === update.character.id);
                    if (existingIndex >= 0) {
                        const existing = this.pendingUpdates[existingIndex];
                        const mergedFields = [...new Set([...existing.updatedFields, ...update.updatedFields])];
                        this.pendingUpdates[existingIndex] = {
                            character: update.character,
                            updatedFields: mergedFields
                        };
                    } else {
                        this.pendingUpdates.push(update);
                    }
                }
            }
        });
        
        // 处理插入和删除
        this.world.on('delta', (deltas) => {
            if (!deltas || deltas.length === 0) return;
            
            const insertsAndRemoves = deltas.filter(delta => 
                delta && (delta.op === 'i0' || delta.op === 'r0')
            );
            
            if (insertsAndRemoves.length === 0) return;
            
            this._sendInsertsAndRemoves(insertsAndRemoves);
        });
    }
    
    /**
     * 发送角色更新
     * @private
     */
    _sendCharacterUpdates(charactersHavingDeltas) {
        const playerIds = this.playerConnections.getAllPlayerIds();
        if (playerIds.length === 0) return;
        
        const updateEvents = this.eventFactory.createUpdateEventsFromCharacters(charactersHavingDeltas);
        
        for (const { character, updatedFields } of charactersHavingDeltas) {
            if (!character || !character.id || !updatedFields || updatedFields.length === 0) {
                continue;
            }
            
            for (const playerId of playerIds) {
                const player = this.playerManager.getPlayer(playerId);
                if (!player) continue;
                
                if (!player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                    // 没有视口，发送所有更新
                    const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
                    const deltas = this.deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
                    const validDeltas = deltas.filter(d => d != null);
                    
                    if (validDeltas.length > 0) {
                        this._sendToPlayer(playerId, {
                            type: 'delta',
                            payload: validDeltas
                        });
                    }
                    continue;
                }
                
                // 检查角色是否在玩家视口内
                const entitiesInJudgingArea = this.world.getEntitiesInJudgingArea(player.viewGridPort);
                if (!entitiesInJudgingArea.has(character.id)) {
                    continue;
                }
                
                const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
                const deltas = this.deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
                const validDeltas = deltas.filter(d => d != null);
                
                if (validDeltas.length > 0) {
                    this._sendToPlayer(playerId, {
                        type: 'delta',
                        payload: validDeltas
                    });
                }
            }
        }
    }
    
    /**
     * 发送插入和删除
     * @private
     */
    _sendInsertsAndRemoves(insertsAndRemoves) {
        const playerIds = this.playerConnections.getAllPlayerIds();
        if (playerIds.length === 0) return;
        
        for (const playerId of playerIds) {
            const player = this.playerManager.getPlayer(playerId);
            if (!player || !player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                // 没有视口，发送所有插入/删除
                this._sendToPlayer(playerId, {
                    type: 'delta',
                    payload: insertsAndRemoves
                });
                continue;
            }
            
            // 按视口过滤
            const entitiesInJudgingArea = this.world.getEntitiesInJudgingArea(player.viewGridPort);
            const filteredDeltas = insertsAndRemoves.filter(delta => {
                if (delta.op === 'i0' || delta.op === 'r0') {
                    const entityId = delta.id;
                    return entitiesInJudgingArea.has(entityId);
                }
                return false;
            });
            
            if (filteredDeltas.length > 0) {
                this._sendToPlayer(playerId, {
                    type: 'delta',
                    payload: filteredDeltas
                });
            }
        }
    }
    
    /**
     * 发送消息给玩家
     * @private
     */
    _sendToPlayer(playerId, message) {
        const connection = this.playerConnections.getConnection(playerId);
        if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
            try {
                connection.socket.send(JSON.stringify(message));
            } catch (error) {
                console.error(`[${this.constructor.name}] Error sending message to player ${playerId}:`, error);
            }
        }
    }
    
    /**
     * 停止服务器
     */
    stop() {
        // 停止持久化服务
        if (this.persistenceService) {
            this.persistenceService.stop();
        }
        
        if (this.wss) {
            this.wss.close();
            this.wss = null;
        }
        if (this.server) {
            this.server.close();
            this.server = null;
        }
        if (this.world) {
            this.world.stop();
        }
        
        // 清空列表
        this.characters.clear();
        this.players.clear();
    }
    
    /**
     * 添加玩家角色到世界
     * @param {string} playerId - 玩家ID
     * @param {Object} characterData - 角色数据
     * @returns {number} 实体ID
     */
    addPlayerCharacter(playerId, characterData) {
        const gridX = characterData.x || 0;
        const gridY = characterData.y || 0;
        
        // 限制在世界范围内
        const clampedGridX = Math.max(0, Math.min(this.world.gridNumX - 1, gridX));
        const clampedGridY = Math.max(0, Math.min(this.world.gridNumY - 1, gridY));
        
        const entityId = this.world.dynamicIdCounter++;
        const index = clampedGridY * this.world.gridNumX + clampedGridX;
        
        // 构建插入负载
        const payload = this.world._buildInsertPayload({
            gender: characterData.gender,
            skin: characterData.skin,
            appr1: characterData.appr1 || 0,
            appr2: characterData.appr2 || 0,
            appr3: characterData.appr3 || 0,
            appr4: characterData.appr4 || 0,
            apprColor: characterData.apprColor || 0
        }, clampedGridX, clampedGridY);
        
        // 创建实体
        const entity = {
            id: entityId,
            playerId: playerId,
            characterId: characterData.id,
            gridX: clampedGridX,
            gridY: clampedGridY,
            direction: characterData.direction || 4,
            pose: 0,
            speed: 0,
            speedMultiplier: 0,
            gender: characterData.gender === 'female' ? 'f' : 'm',
            skin: characterData.skin === 'yellow' ? 'y' : (characterData.skin === 'black' ? 'b' : 'w'),
            appr1: (characterData.appr1 || 0) >>> 0,
            appr2: (characterData.appr2 || 0) >>> 0,
            appr3: (characterData.appr3 || 0) >>> 0,
            appr4: (characterData.appr4 || 0) >>> 0,
            apprColor: (characterData.apprColor || 0) >>> 0,
            updateTimer: this.world.updateInterval,
            movementTimer: 0,
            level: characterData.level || 1,
            hp: characterData.hp || 100,
            maxHp: characterData.maxHp || 100,
            mp: characterData.mp || 50,
            maxMp: characterData.maxMp || 50,
            sp: characterData.sp || 50,
            maxSp: characterData.maxSp || 50,
            mode: characterData.mode || 'idle',
            mapName: this.mapName
        };
        
        this.world.entities.set(entityId, entity);
        this.world.grid[index] = entityId;
        
        // 保存到角色列表
        this.characters.set(characterData.id, {
            ...characterData,
            entityId: entityId,
            playerId: playerId
        });
        
        // 发送插入delta给所有连接的玩家
        const delta = {
            id: entityId,
            op: 'i0',
            value: Array.from(payload)
        };
        
        const playerIds = this.playerConnections.getAllPlayerIds();
        for (const pid of playerIds) {
            this._sendToPlayer(pid, {
                type: 'delta',
                payload: [delta]
            });
        }
        
        return entityId;
    }
    
    /**
     * 处理角色选择（子类可以重写）
     * @param {string} playerId - 玩家ID
     * @param {Object} data - 选择数据
     */
    onCharacterSelect(playerId, data) {
        // 默认实现为空，子类可以重写
    }
    
    /**
     * 获取服务器信息
     */
    getInfo() {
        return {
            mapName: this.mapName,
            port: this.port,
            playerCount: this.players.size,
            characterCount: this.characters.size,
            worldSize: {
                gridNumX: this.world.gridNumX,
                gridNumY: this.world.gridNumY,
                gridSize: this.world.gridSize
            }
        };
    }
}

module.exports = BaseGameServer;

