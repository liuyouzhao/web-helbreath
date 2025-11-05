@echo off
setlocal
set SCRIPT_DIR=%~dp0

where python >nul 2>nul
if errorlevel 1 (
  echo Python not found in PATH. Please install Python 3 and try again.
  pause
  exit /b 1
)

python "%SCRIPT_DIR%pak_gui.py"

endlocal
