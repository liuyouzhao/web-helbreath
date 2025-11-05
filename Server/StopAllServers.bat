@echo off
echo ================================================
echo Helbreath Server Shutdown Script
echo ================================================
echo.
echo WARNING: This will close ALL Helbreath server processes!
echo Press Ctrl+C to cancel, or
pause
echo.

echo Stopping all Game Servers (HGserver.exe)...
taskkill /F /IM HGserver.exe >nul 2>&1
if %errorlevel%==0 (
    echo     Game Servers stopped!
) else (
    echo     No Game Servers were running.
)
timeout /t 1 /nobreak >nul

echo Stopping Gate Server (GateServer.exe)...
taskkill /F /IM GateServer.exe >nul 2>&1
if %errorlevel%==0 (
    echo     Gate Server stopped!
) else (
    echo     Gate Server was not running.
)
timeout /t 1 /nobreak >nul

echo Stopping World Server (WorldServer.exe)...
taskkill /F /IM WorldServer.exe >nul 2>&1
if %errorlevel%==0 (
    echo     World Server stopped!
) else (
    echo     World Server was not running.
)
timeout /t 1 /nobreak >nul

echo Stopping Main Login Server (MainServer.exe)...
taskkill /F /IM MainServer.exe >nul 2>&1
if %errorlevel%==0 (
    echo     Main Login Server stopped!
) else (
    echo     Main Login Server was not running.
)

echo.
echo ================================================
echo All servers have been stopped!
echo ================================================
echo.
pause

