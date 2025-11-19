/**
 * GameServerManager - 游戏服务器管理器
 * 管理所有地图服务器实例，提供统一的注册、启动、停止接口
 */
class GameServerManager {
    constructor() {
        // 服务器实例映射：mapName -> server instance
        this.servers = new Map();
        
        // 端口映射：port -> server instance（用于端口冲突检测）
        this.portMap = new Map();
    }
    
    /**
     * 注册服务器
     * @param {BaseGameServer} server - 服务器实例
     * @throws {Error} 如果端口或地图名称已存在
     */
    registerServer(server) {
        if (!server || !server.mapName || !server.port) {
            throw new Error('Server must have mapName and port');
        }
        
        // 检查地图名称是否已注册
        if (this.servers.has(server.mapName)) {
            throw new Error(`Server for map ${server.mapName} already registered`);
        }
        
        // 检查端口是否已被使用
        if (this.portMap.has(server.port)) {
            throw new Error(`Port ${server.port} is already in use`);
        }
        
        // 注册服务器
        this.servers.set(server.mapName, server);
        this.portMap.set(server.port, server);
        
        console.log(`[GameServerManager] Registered server: ${server.constructor.name} for map ${server.mapName} on port ${server.port}`);
    }
    
    /**
     * 启动所有服务器
     */
    startAll() {
        console.log(`[GameServerManager] Starting ${this.servers.size} server(s)...`);
        
        for (const [mapName, server] of this.servers) {
            try {
                server.start();
                console.log(`[GameServerManager] Started server for map: ${mapName}`);
            } catch (error) {
                console.error(`[GameServerManager] Failed to start server for map ${mapName}:`, error);
            }
        }
    }
    
    /**
     * 停止所有服务器
     */
    stopAll() {
        console.log(`[GameServerManager] Stopping ${this.servers.size} server(s)...`);
        
        for (const [mapName, server] of this.servers) {
            try {
                server.stop();
                console.log(`[GameServerManager] Stopped server for map: ${mapName}`);
            } catch (error) {
                console.error(`[GameServerManager] Failed to stop server for map ${mapName}:`, error);
            }
        }
    }
    
    /**
     * 启动指定地图的服务器
     * @param {string} mapName - 地图名称
     */
    startServer(mapName) {
        const server = this.servers.get(mapName);
        if (!server) {
            throw new Error(`Server for map ${mapName} not found`);
        }
        
        server.start();
        console.log(`[GameServerManager] Started server for map: ${mapName}`);
    }
    
    /**
     * 停止指定地图的服务器
     * @param {string} mapName - 地图名称
     */
    stopServer(mapName) {
        const server = this.servers.get(mapName);
        if (!server) {
            throw new Error(`Server for map ${mapName} not found`);
        }
        
        server.stop();
        console.log(`[GameServerManager] Stopped server for map: ${mapName}`);
    }
    
    /**
     * 获取指定地图的服务器实例
     * @param {string} mapName - 地图名称
     * @returns {BaseGameServer|null} 服务器实例
     */
    getServer(mapName) {
        return this.servers.get(mapName) || null;
    }
    
    /**
     * 获取所有服务器信息
     * @returns {Array} 服务器信息列表
     */
    getAllServerInfo() {
        const info = [];
        for (const [mapName, server] of this.servers) {
            info.push({
                mapName: mapName,
                serverType: server.constructor.name,
                ...server.getInfo()
            });
        }
        return info;
    }
    
    /**
     * 检查服务器是否存在
     * @param {string} mapName - 地图名称
     * @returns {boolean}
     */
    hasServer(mapName) {
        return this.servers.has(mapName);
    }
    
    /**
     * 获取所有已注册的地图名称
     * @returns {Array<string>}
     */
    getRegisteredMaps() {
        return Array.from(this.servers.keys());
    }
    
    /**
     * 取消注册服务器
     * @param {string} mapName - 地图名称
     */
    unregisterServer(mapName) {
        const server = this.servers.get(mapName);
        if (!server) {
            throw new Error(`Server for map ${mapName} not found`);
        }
        
        // 如果服务器正在运行，先停止
        if (server.server) {
            server.stop();
        }
        
        // 从映射中移除
        this.servers.delete(mapName);
        this.portMap.delete(server.port);
        
        console.log(`[GameServerManager] Unregistered server for map: ${mapName}`);
    }
}

module.exports = GameServerManager;

