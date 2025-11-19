# 游戏服务器架构

这是一个可扩展的多服务器架构，每个地图都有独立的服务器实例和端口。

## 架构说明

### 核心组件

1. **BaseGameServer** - 基础游戏服务器类
   - 提供所有地图服务器的共同功能
   - 管理玩家连接、角色、世界更新等
   - 每个服务器实例有独立的：
     - `characters` Map（角色列表）
     - `players` Map（玩家列表）
     - `world` 实例（世界状态）
     - WebSocket 服务器

2. **TrainingServer** - 练兵场地图服务器
   - 继承自 `BaseGameServer`
   - 端口：8089（可配置）
   - 地图名称：`TRAINING`
   - 支持最大玩家数限制
   - 可配置PVP开关

3. **GameServerManager** - 服务器管理器
   - 统一管理所有地图服务器实例
   - 提供注册、启动、停止接口
   - 防止端口冲突
   - 提供服务器信息查询

## 使用方法

### 基本使用

```javascript
const { TrainingServer, GameServerManager } = require('./game_servers');

// 创建服务器管理器
const serverManager = new GameServerManager();

// 创建练兵场服务器
const trainingServer = new TrainingServer({
    port: 8089,
    maxPlayers: 100,
    isPvPEnabled: false,
    dbConfig: {
        host: 'localhost',
        port: 5432,
        database: 'helbeathe',
        user: 'postgres',
        password: 'postgres'
    }
});

// 注册服务器
serverManager.registerServer(trainingServer);

// 启动所有服务器
serverManager.startAll();
```

### 创建新的地图服务器

要创建新的地图服务器，只需继承 `BaseGameServer`：

```javascript
const BaseGameServer = require('./BaseGameServer');

class MyMapServer extends BaseGameServer {
    constructor(config = {}) {
        super({
            port: config.port || 8090,
            mapName: 'MY_MAP',
            worldConfig: {
                gridSize: 32,
                gridNumX: 500,
                gridNumY: 500,
                updateInterval: 2000
            },
            dbConfig: config.dbConfig || {}
        });
        
        // 添加地图特定的配置
        this.customProperty = config.customProperty;
    }
    
    start() {
        // 调用父类启动方法
        super.start();
        
        // 添加地图特定的初始化
        this._initializeMyMap();
    }
    
    _initializeMyMap() {
        // 地图特定的初始化逻辑
    }
}

module.exports = MyMapServer;
```

然后在 `index.js` 中导出：

```javascript
const MyMapServer = require('./MyMapServer');

module.exports = {
    BaseGameServer,
    TrainingServer,
    MyMapServer,
    GameServerManager
};
```

## 服务器配置

### BaseGameServer 配置

```javascript
{
    port: 8089,              // 必需：服务器端口
    mapName: 'TRAINING',      // 必需：地图名称
    worldConfig: {            // 可选：世界配置
        gridSize: 32,         // 网格大小（像素）
        gridNumX: 500,        // 网格列数
        gridNumY: 500,        // 网格行数
        updateInterval: 2000  // 更新间隔（毫秒）
    },
    dbConfig: {               // 可选：数据库配置
        host: 'localhost',
        port: 5432,
        database: 'helbeathe',
        user: 'postgres',
        password: 'postgres'
    }
}
```

### TrainingServer 配置

```javascript
{
    port: 8089,              // 可选：默认8089
    maxPlayers: 100,         // 可选：最大玩家数，默认100
    isPvPEnabled: false,     // 可选：是否启用PVP，默认false
    dbConfig: {}              // 可选：数据库配置
}
```

## API 参考

### GameServerManager

- `registerServer(server)` - 注册服务器
- `startAll()` - 启动所有服务器
- `stopAll()` - 停止所有服务器
- `startServer(mapName)` - 启动指定地图的服务器
- `stopServer(mapName)` - 停止指定地图的服务器
- `getServer(mapName)` - 获取服务器实例
- `getAllServerInfo()` - 获取所有服务器信息
- `hasServer(mapName)` - 检查服务器是否存在
- `getRegisteredMaps()` - 获取所有已注册的地图名称
- `unregisterServer(mapName)` - 取消注册服务器

### BaseGameServer

- `start()` - 启动服务器
- `stop()` - 停止服务器
- `addPlayerCharacter(playerId, characterData)` - 添加玩家角色
- `getInfo()` - 获取服务器信息
- `onCharacterSelect(playerId, data)` - 处理角色选择（可重写）

## 端口分配建议

- 8088: 主游戏服务器（原有）
- 8089: 练兵场服务器（TrainingServer）
- 8090: Aresden 城市服务器
- 8091: Elvine 城市服务器
- 8092+: 其他地图服务器

## 注意事项

1. 每个服务器实例都有独立的：
   - 玩家列表（`players` Map）
   - 角色列表（`characters` Map）
   - 世界状态（`world` 实例）
   - WebSocket 连接

2. 服务器之间是独立的，不共享状态

3. 端口必须唯一，管理器会自动检测端口冲突

4. 地图名称必须唯一

5. 所有服务器共享数据库配置，但每个服务器实例独立管理自己的数据

