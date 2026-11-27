@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "frontend\dist\index.html" (
    echo [Rice NE] Build the frontend first with npm ci and npm run build in frontend.
    pause
    exit /b 1
)
set "RICE_PYTHON=python"
if exist ".venv\Scripts\python.exe" set "RICE_PYTHON=.venv\Scripts\python.exe"
echo [Rice NE] Starting React + FastAPI dashboard at http://127.0.0.1:8000
"%RICE_PYTHON%" -m uvicorn backend.local:app --host 127.0.0.1 --port 8000
set "RICE_EXIT_CODE=%ERRORLEVEL%"
pause
exit /b %RICE_EXIT_CODE%
