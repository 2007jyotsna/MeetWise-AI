@echo off
echo ============================================
echo   MeetWise AI  —  Backend Server v3.0
echo ============================================
echo.

cd /d "%~dp0"

REM ── Activate virtual environment if present ──────────────────────────────
if exist "..\venv\Scripts\activate.bat" (
    echo [INFO] Activating virtual environment...
    call ..\venv\Scripts\activate.bat
) else (
    echo [INFO] No venv found — using system Python
)

REM ── Install / update dependencies ────────────────────────────────────────
echo [INFO] Checking dependencies...
pip install -r ..\requirements.txt --quiet

echo.
echo [INFO] Starting FastAPI on http://localhost:8000
echo [INFO] Frontend should be on  http://localhost:5173
echo [INFO] Press Ctrl+C to stop.
echo ============================================
echo.

python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
