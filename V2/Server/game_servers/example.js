/**
 * 示例：如何使用游戏服务器架构
 * 
 * 这个文件展示了如何创建和启动多个地图服务器
 */

const { TrainingServer, GameServerManager } = require('./index');

// 数据库配置（示例）
const dbConfig = {
    host: 'localhost',
    port: 5432,
    database: 'helbeathe',
    user: 'postgres',
    password: 'postgres'
};

// 创建服务器管理器
const serverManager = new GameServerManager();

// 创建并注册练兵场服务器
const trainingServer = new TrainingServer({
    port: 8089, // 练兵场服务器端口
    maxPlayers: 100,
    isPvPEnabled: false,
    dbConfig: dbConfig
});

serverManager.registerServer(trainingServer);

// 可以继续添加其他地图服务器
// 例如：
// const aresdenServer = new AresdenServer({ port: 8090, dbConfig });
// serverManager.registerServer(aresdenServer);

// 启动所有服务器
serverManager.startAll();

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n[Example] Shutting down servers...');
    serverManager.stopAll();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n[Example] Shutting down servers...');
    serverManager.stopAll();
    process.exit(0);
});

// 打印服务器信息
setInterval(() => {
    const info = serverManager.getAllServerInfo();
    console.log('\n[Example] Server Status:');
    info.forEach(serverInfo => {
        console.log(`  - ${serverInfo.mapName}: ${serverInfo.currentPlayerCount}/${serverInfo.maxPlayers} players`);
    });
}, 30000); // 每30秒打印一次

console.log('[Example] Game servers started. Press Ctrl+C to stop.');

