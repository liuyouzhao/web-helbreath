@echo off
echo ================================================
echo Helbreath Server Restart Script
echo ================================================
echo.

REM Change to Server directory
cd /d "%~dp0"

echo Stopping all servers...
call StopAllServers.bat

echo.
echo Waiting 3 seconds before restarting...
timeout /t 3 /nobreak >nul
echo.

echo Starting all servers...
call StartAllServers.bat

