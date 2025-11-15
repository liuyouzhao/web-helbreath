# 快速开始指南

## ⚠️ 重要：必须先安装Docker

**Docker目前未安装**，这是启动TimescaleDB数据库的必需条件。

## 步骤1：安装Docker Desktop

### Windows系统安装步骤：

1. **下载Docker Desktop**
   - 直接访问：https://www.docker.com/products/docker-desktop/
   - 或者搜索 "Docker Desktop Windows" 下载
   - 文件大小约500MB

2. **运行安装程序**
   - 双击下载的 `.exe` 文件
   - 按照安装向导完成安装
   - **重要：安装完成后必须重启计算机**

3. **启动Docker Desktop**
   - 从开始菜单找到 "Docker Desktop" 并启动
   - 等待Docker引擎启动（系统托盘会显示Docker图标，通常需要1-2分钟）
   - 看到 "Docker Desktop is running" 提示后即可使用

4. **验证安装**
   打开PowerShell，运行：
   ```powershell
   docker --version
   ```
   如果显示版本号，说明安装成功。

## 步骤2：启动数据库

安装Docker后，在项目根目录运行：

```powershell
# 方法1：使用启动脚本（推荐）
.\start-database.ps1

# 方法2：手动启动
docker compose up -d
# 或者（旧版本）
docker-compose up -d
```

## 步骤3：启动服务器

```powershell
cd Server
npm install
npm start
```

## 步骤4：打开客户端

在浏览器中打开：`Client/login.html`

- 用户名：`master`
- 密码：`master`

## 常见问题

### Q: 安装Docker后还是提示命令未找到？
A: 
1. 确保已重启计算机
2. 确保Docker Desktop正在运行（检查系统托盘）
3. 重新打开PowerShell窗口

### Q: Docker Desktop启动失败？
A: 
- 确保已启用虚拟化（在BIOS中）
- Windows 10/11需要启用WSL2
- 检查Windows功能中是否启用了"Hyper-V"或"Windows Subsystem for Linux"

### Q: 不想安装Docker怎么办？
A: 
可以暂时跳过数据库部分，直接启动服务器进行其他功能的开发。但登录功能需要数据库支持。

## 下一步

安装Docker后，请按照 `SETUP.md` 中的详细说明继续设置。



