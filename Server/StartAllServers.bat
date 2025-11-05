@echo off
echo ================================================
echo Helbreath Server Startup Script
echo ================================================
echo.

REM Change to Server directory
cd /d "%~dp0"

echo [1/4] Starting Main Login Server (HMLServer)...
cd Core
start "HMLServer - Main Login Server" MainServer.exe
cd ..
timeout /t 3 /nobreak >nul
echo     Main Login Server started!
echo.

echo [2/4] Starting World Server (WLserver)...
cd Core
start "WLserver - World Server" WorldServer.exe
cd ..
timeout /t 3 /nobreak >nul
echo     World Server started!
echo.

echo [3/4] Starting Gate Server...
start "GateServer" GateServer.exe
timeout /t 2 /nobreak >nul
echo     Gate Server started!
echo.

echo [4/4] Starting Game Servers...
echo     - Starting 0_equi (Equilibrium)...
cd GameServers\0_equi
start "GameServer - 0_equi" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 1_aresden...
cd GameServers\1_aresden
start "GameServer - 1_aresden" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 2_elvine...
cd GameServers\2_elvine
start "GameServer - 2_elvine" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 3_hunting...
cd GameServers\3_hunting
start "GameServer - 3_hunting" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 4_ml (Middleland)...
cd GameServers\4_ml
start "GameServer - 4_ml" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 5_events...
cd GameServers\5_events
start "GameServer - 5_events" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     - Starting 7_arenas...
cd GameServers\7_arenas
start "GameServer - 7_arenas" HGserver.exe
cd ..\..
timeout /t 1 /nobreak >nul

echo     All Game Servers started!
echo.
echo ================================================
echo All servers have been started successfully!
echo ================================================
echo.
echo You can now connect to the game.
echo Press any key to close this window...
pause >nul

