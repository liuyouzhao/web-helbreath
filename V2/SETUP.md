# 设置指南

## 1. 数据库设置

### 安装Docker（如果未安装）

**Windows系统：**
1. 下载并安装Docker Desktop：https://www.docker.com/products/docker-desktop/
2. 安装完成后重启计算机
3. 启动Docker Desktop应用程序
4. 等待Docker引擎启动完成

详细安装指南请参考：`DOCKER_INSTALL.md`

### 启动TimescaleDB

**新版本Docker（推荐）：**
```powershell
# 启动Docker容器
docker compose up -d

# 检查容器状态
docker compose ps

# 查看日志
docker compose logs -f timescaledb-primary
```

**旧版本Docker Compose：**
```powershell
# 启动Docker容器
docker-compose up -d

# 检查容器状态
docker-compose ps

# 查看日志
docker-compose logs -f timescaledb-primary
```

**注意：** 如果遇到`docker-compose`命令未找到的错误，请：
1. 确保Docker Desktop已安装并运行
2. 尝试使用`docker compose`（没有连字符，新版本）
3. 参考`DOCKER_INSTALL.md`进行安装

数据库将在以下端口启动：
- Primary: `localhost:5432`
- Replica: `localhost:5433`

### 数据库连接信息
- 用户名: `postgres`
- 密码: `postgres`
- 数据库名: `helbeathe`

### 初始化数据

数据库初始化脚本 (`Server/db/init.sql`) 会自动执行，包括：
- 创建Player和Character表
- 创建GMPlayer账号（用户名: `master`, 密码: `master`）
- 创建GMPlayer的默认角色

## 2. 服务器设置

### 安装依赖

```bash
cd Server
npm install
```

### 启动服务器

```bash
npm start
```

服务器将在以下端口启动：
- HTTP (登录): `http://localhost:8080`
- WebSocket (游戏): `ws://localhost:8088`

### 环境变量（可选）

```bash
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=helbeathe
export DB_USER=postgres
export DB_PASSWORD=postgres
```

## 3. 客户端设置

### 登录页面

打开 `Client/login.html` 在浏览器中：
- 用户名: `master`
- 密码: `master`

### 选人界面

登录成功后会自动跳转到 `Client/character-select.html`，显示所有角色。

### 游戏界面

点击"进入游戏"按钮后，会跳转到游戏界面（需要创建 `Client/game.html`）。

## 4. API端点

### POST /api/login

登录验证端点。

**请求体:**
```json
{
  "username": "master",
  "password": "master"
}
```

**响应:**
```json
{
  "success": true,
  "player": {
    "id": 1,
    "username": "master",
    "playerType": "GM"
  },
  "characters": [
    {
      "id": 1,
      "name": "GMCharacter",
      "level": 1,
      "mapName": "ARESDEN",
      ...
    }
  ]
}
```

## 5. WebSocket协议

### 操作消息（二进制）

#### 鼠标按下 (mp)
```
2 bytes: "op"
2 bytes: "mp"
4 bytes: grid_x (little-endian)
4 bytes: grid_y (little-endian)
```

#### 鼠标释放 (mr)
```
2 bytes: "op"
2 bytes: "mr"
```

### JSON消息

#### 选择角色
```json
{
  "type": "selectCharacter",
  "characterId": 1
}
```

#### 玩家状态更新
```json
{
  "type": "playerStatus",
  "status": {
    "cameraLocation": { "x": 0, "y": 0 },
    "viewGridPort": { "left": 0, "top": 0, "width": 20, "height": 15 }
  }
}
```

## 6. 故障排除

### 数据库连接失败
- 确保Docker容器正在运行：`docker-compose ps`
- 检查端口是否被占用：`netstat -an | grep 5432`
- 查看数据库日志：`docker-compose logs timescaledb-primary`

### 服务器启动失败
- 检查Node.js版本（需要Node.js 14+）
- 确保所有依赖已安装：`npm install`
- 检查端口8080和8088是否可用

### 登录失败
- 确保HTTP服务器正在运行
- 检查浏览器控制台是否有CORS错误
- 验证数据库中的玩家数据是否存在

