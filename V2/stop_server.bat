@echo off
chcp 65001 >nul
echo 正在停止服务器...
echo.

echo 停止 Python HTTP 服务器 (端口 8000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo 已停止 Python HTTP 服务器进程 (PID: %%a)
)

echo 停止 Node.js 服务器...
taskkill /F /IM node.exe >nul 2>&1
if %errorlevel% equ 0 (
    echo 已停止 Node.js 服务器进程
) else (
    echo 未找到运行中的 Node.js 进程
)

echo.
echo 服务器已停止！
timeout /t 2 >nul

