/**
 * SyncValidator - 验证服务端和客户端characters同步情况
 * 比对服务端entities Map和客户端dynamicObjects的位置
 * 如果位置差距超过阈值（默认5个grids），则dump出有问题的characters
 */
class SyncValidator {
    constructor(options = {}) {
        this.maxPositionDiff = options.maxPositionDiff || 5; // 最大允许位置差距（grids）
        this.validationInterval = options.validationInterval || 5000; // 验证间隔（毫秒）
        this.validationTimer = null;
        this.isRunning = false;
        
        // 存储客户端状态：playerId -> { characters: Map<id, {x, y}> }
        this.clientStates = new Map();
    }

    /**
     * 启动验证器
     * @param {GameWorld} world - 服务端world实例（包含entities Map）
     * @param {PlayerManager} playerManager - 玩家管理器实例（用于获取玩家viewGridPort）
     */
    start(world, playerManager) {
        if (this.isRunning) {
            console.warn('[SyncValidator] Already running');
            return;
        }
        
        if (!world || !world.entities) {
            console.error('[SyncValidator] Invalid world instance');
            return;
        }
        
        if (!playerManager) {
            console.error('[SyncValidator] Invalid playerManager instance');
            return;
        }
        
        this.world = world;
        this.playerManager = playerManager;
        this.isRunning = true;
        
        // 定期执行验证
        this.validationTimer = setInterval(() => {
            this.validate();
        }, this.validationInterval);
        
        console.log(`[SyncValidator] Started with interval ${this.validationInterval}ms, max diff ${this.maxPositionDiff} grids`);
    }

    /**
     * 停止验证器
     */
    stop() {
        if (!this.isRunning) return;
        
        if (this.validationTimer) {
            clearInterval(this.validationTimer);
            this.validationTimer = null;
        }
        
        this.isRunning = false;
        this.clientStates.clear();
        console.log('[SyncValidator] Stopped');
    }

    /**
     * 更新客户端状态
     * @param {string} playerId - 玩家ID
     * @param {Array} characters - 客户端characters数组，每个元素包含 {id, x, y}
     */
    updateClientState(playerId, characters) {
        if (!playerId || !Array.isArray(characters)) {
            return;
        }
        
        // 将客户端characters数组转换为Map，方便比对
        const characterMap = new Map();
        for (const char of characters) {
            if (char && char.id !== undefined && char.id !== null) {
                // 过滤掉null或无效的character
                if (char.x !== undefined && char.y !== undefined) {
                    characterMap.set(char.id, {
                        x: char.x,
                        y: char.y,
                        id: char.id
                    });
                }
            }
        }
        
        this.clientStates.set(playerId, {
            characters: characterMap,
            lastUpdate: Date.now()
        });
    }

    /**
     * 执行验证
     */
    validate() {
        if (!this.world || !this.world.entities || !this.playerManager) {
            return;
        }
        
        const serverEntities = this.world.entities;
        const issues = [];
        
        // 对每个客户端进行验证
        for (const [playerId, clientState] of this.clientStates.entries()) {
            // 获取玩家的viewGridPort（camera的可见视口）
            const player = this.playerManager.getPlayer(playerId);
            if (!player || !player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                // 玩家没有有效的viewGridPort，跳过验证
                continue;
            }
            
            const viewGridPort = player.viewGridPort;
            // 计算可见视口的边界（inclusive）
            const viewportLeft = viewGridPort.left;
            const viewportTop = viewGridPort.top;
            const viewportRight = viewGridPort.left + viewGridPort.width - 1;
            const viewportBottom = viewGridPort.top + viewGridPort.height - 1;
            
            const clientCharacters = clientState.characters;
            
            // 只检查在可见视口内的entities
            for (const [entityId, serverEntity] of serverEntities.entries()) {
                // 检查entity是否在可见视口内
                if (serverEntity.gridX < viewportLeft || serverEntity.gridX > viewportRight ||
                    serverEntity.gridY < viewportTop || serverEntity.gridY > viewportBottom) {
                    // 不在可见视口内，跳过验证
                    continue;
                }
                
                const clientChar = clientCharacters.get(entityId);
                
                if (!clientChar) {
                    // 客户端缺少这个character（可能是还未收到insert，或者已经被移除但服务端还在）
                    // 这种情况不算严重问题，因为可能是网络延迟或客户端还未同步
                    continue;
                }
                
                // 计算位置差距
                const serverX = serverEntity.gridX;
                const serverY = serverEntity.gridY;
                const clientX = clientChar.x;
                const clientY = clientChar.y;
                
                const diffX = Math.abs(serverX - clientX);
                const diffY = Math.abs(serverY - clientY);
                const maxDiff = Math.max(diffX, diffY);
                
                // 只有位置差距超过阈值时才记录问题
                if (maxDiff > this.maxPositionDiff) {
                    // 检查该entity是否在judging area内（服务端应该发送更新的范围）
                    const entitiesInJudgingArea = this.world.getEntitiesInJudgingArea(viewGridPort);
                    const shouldReceiveUpdates = entitiesInJudgingArea.has(entityId);
                    
                    issues.push({
                        playerId,
                        entityId,
                        serverPosition: { x: serverX, y: serverY },
                        clientPosition: { x: clientX, y: clientY },
                        diffX,
                        diffY,
                        maxDiff,
                        shouldReceiveUpdates, // 是否应该在judging area内（应该收到更新）
                        serverEntity: {
                            id: serverEntity.id,
                            gridX: serverEntity.gridX,
                            gridY: serverEntity.gridY,
                            direction: serverEntity.direction,
                            speed: serverEntity.speed,
                            pose: serverEntity.pose
                        }
                    });
                }
            }
            
            // 检查客户端是否有服务端不存在的characters（只检查在可见视口内的）
            for (const [entityId, clientChar] of clientCharacters.entries()) {
                if (!serverEntities.has(entityId)) {
                    // 检查客户端character的位置是否在可见视口内
                    if (clientChar.x < viewportLeft || clientChar.x > viewportRight ||
                        clientChar.y < viewportTop || clientChar.y > viewportBottom) {
                        // 不在可见视口内，跳过
                        continue;
                    }
                    
                    // 客户端有这个character但服务端没有，且位置在可见视口内
                    // 这种情况可能是服务端已经移除但客户端还未收到remove消息
                    issues.push({
                        playerId,
                        entityId,
                        serverPosition: null,
                        clientPosition: { x: clientChar.x, y: clientChar.y },
                        diffX: null,
                        diffY: null,
                        maxDiff: null,
                        issue: 'client_has_removed_entity'
                    });
                }
            }
        }
        
        // 如果有问题，dump出来
        if (issues.length > 0) {
            this.dumpIssues(issues);
        }
    }

    /**
     * Dump出有问题的characters
     * @param {Array} issues - 问题列表
     */
    dumpIssues(issues) {
        console.warn(`\n[SyncValidator] ⚠️  发现 ${issues.length} 个同步问题:\n`);
        
        // 按playerId分组
        const issuesByPlayer = new Map();
        for (const issue of issues) {
            if (!issuesByPlayer.has(issue.playerId)) {
                issuesByPlayer.set(issue.playerId, []);
            }
            issuesByPlayer.get(issue.playerId).push(issue);
        }
        
        // 输出每个玩家的问题
        for (const [playerId, playerIssues] of issuesByPlayer.entries()) {
            console.warn(`[SyncValidator] 玩家 ${playerId} 有 ${playerIssues.length} 个问题:`);
            
            for (const issue of playerIssues) {
                if (issue.issue === 'client_has_removed_entity') {
                    console.warn(`  - Entity ${issue.entityId}: 客户端存在但服务端已移除 (客户端位置: ${issue.clientPosition.x}, ${issue.clientPosition.y})`);
                } else {
                    console.warn(`  - Entity ${issue.entityId}:`);
                    console.warn(`    服务端位置: (${issue.serverPosition.x}, ${issue.serverPosition.y})`);
                    console.warn(`    客户端位置: (${issue.clientPosition.x}, ${issue.clientPosition.y})`);
                    console.warn(`    差距: X=${issue.diffX}, Y=${issue.diffY}, 最大差距=${issue.maxDiff} grids`);
                    console.warn(`    服务端状态: direction=${issue.serverEntity.direction}, speed=${issue.serverEntity.speed}, pose=${issue.serverEntity.pose}`);
                    console.warn(`    是否在judging area内（应该收到更新）: ${issue.shouldReceiveUpdates ? '是' : '否'} ⚠️`);
                    if (!issue.shouldReceiveUpdates) {
                        console.warn(`    ⚠️  警告: 该entity不在judging area内，理论上不应该收到更新，但客户端却有它的数据！`);
                    } else {
                        console.warn(`    ⚠️  警告: 该entity在judging area内，应该收到更新，但位置不一致！可能是：`);
                        console.warn(`       1. 客户端没有收到更新（网络丢包/延迟）`);
                        console.warn(`       2. 客户端收到更新但处理有误`);
                        console.warn(`       3. 客户端收到更新但应用延迟`);
                    }
                }
            }
        }
        
        console.warn('\n');
    }

    /**
     * 移除客户端状态（当客户端断开连接时）
     * @param {string} playerId - 玩家ID
     */
    removeClientState(playerId) {
        this.clientStates.delete(playerId);
    }

    /**
     * 清理过期的客户端状态
     * @param {number} maxAge - 最大年龄（毫秒），默认30秒
     */
    cleanupStaleClientStates(maxAge = 30000) {
        const now = Date.now();
        const removed = [];
        
        for (const [playerId, clientState] of this.clientStates.entries()) {
            if (clientState.lastUpdate && (now - clientState.lastUpdate) > maxAge) {
                this.clientStates.delete(playerId);
                removed.push(playerId);
            }
        }
        
        if (removed.length > 0) {
            console.log(`[SyncValidator] 清理了 ${removed.length} 个过期的客户端状态`);
        }
        
        return removed;
    }
}

module.exports = SyncValidator;

