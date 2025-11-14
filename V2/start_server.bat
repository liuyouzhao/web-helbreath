@echo off
chcp 65001 >nul
echo 正在启动服务器...
echo.

echo 启动 Python HTTP 服务器 (端口 8000)...
cd Client
start "Python HTTP Server" cmd /k "python -m http.server 8000"
cd ..

echo 启动 Node.js 服务器...
cd Server
start "Node.js Server" cmd /k "npm start"
cd ..

echo.
echo 服务器已启动！
echo Python HTTP 服务器运行在: http://localhost:8000
echo Node.js 服务器正在运行...
echo.
echo 按任意键关闭此窗口（服务器将继续运行）...
pause >nul

