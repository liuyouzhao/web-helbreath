# Docker安装指南

## Windows系统安装Docker

### 方法1：安装Docker Desktop（推荐）

1. **下载Docker Desktop**
   - 访问：https://www.docker.com/products/docker-desktop/
   - 下载Windows版本的Docker Desktop
   - 文件大小约500MB

2. **安装步骤**
   - 运行下载的安装程序
   - 按照安装向导完成安装
   - 安装完成后重启计算机

3. **启动Docker Desktop**
   - 从开始菜单启动Docker Desktop
   - 等待Docker引擎启动（系统托盘会显示Docker图标）
   - 首次启动可能需要几分钟时间

4. **验证安装**
   ```powershell
   docker --version
   docker compose version
   ```

### 方法2：使用WSL2（如果已安装WSL）

如果你已经安装了WSL2，可以在WSL2中安装Docker：

```bash
# 在WSL2终端中
sudo apt update
sudo apt install docker.io docker-compose
sudo service docker start
```

### 方法3：使用Chocolatey（如果已安装）

```powershell
choco install docker-desktop
```

## 验证Docker安装

安装完成后，运行以下命令验证：

```powershell
# 检查Docker版本
docker --version

# 检查Docker Compose版本（新版本使用 docker compose，没有连字符）
docker compose version

# 或者旧版本的docker-compose
docker-compose --version
```

## 启动TimescaleDB

安装Docker后，在项目根目录运行：

```powershell
# 新版本Docker（推荐）
docker compose up -d

# 旧版本Docker Compose
docker-compose up -d
```

## 常见问题

### 问题1：Docker Desktop无法启动
- 确保已启用虚拟化（在BIOS中）
- 确保已安装WSL2（Windows 10/11）
- 检查Windows功能中是否启用了"Hyper-V"或"Windows Subsystem for Linux"

### 问题2：端口被占用
如果5432端口被占用，可以修改`docker-compose.yml`中的端口映射：
```yaml
ports:
  - "5433:5432"  # 改为其他端口
```

### 问题3：权限问题
- 确保以管理员身份运行PowerShell
- 或者在Docker Desktop设置中启用"Use the WSL 2 based engine"

## 替代方案：不使用Docker

如果你不想安装Docker，可以：

1. **直接安装PostgreSQL + TimescaleDB**
   - 下载PostgreSQL：https://www.postgresql.org/download/windows/
   - 安装TimescaleDB扩展：https://docs.timescale.com/install/latest/self-hosted/
   - 手动运行`Server/db/init.sql`脚本

2. **使用云数据库**
   - 使用TimescaleDB Cloud或其他PostgreSQL云服务
   - 修改`Server/auth/LoginHandler.js`中的数据库连接配置



