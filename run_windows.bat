@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [Rice NE] Starting React + FastAPI dashboard at http://127.0.0.1:8000
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
pause
