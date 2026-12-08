
@echo off

REM ============================================================
REM FILE: start_server.bat
REM PURPOSE: Start the Customer Management Tool automatically
REM ============================================================

REM Set the project directory.
set "PROJECT_DIR=%~dp0"

REM ============================================================
REM SECTION 1: START FASTAPI BACKEND
REM ============================================================

start "Customer Management Backend" cmd /c "cd /d "%PROJECT_DIR%backend" && call venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000"

REM ============================================================
REM SECTION 2: START REACT PRODUCTION FRONTEND
REM ============================================================

start "Customer Management Frontend" cmd /c "cd /d "%PROJECT_DIR%" && serve -s dist --listen tcp://0.0.0.0:5173"

REM ============================================================
REM SECTION 3: COMPLETION
REM ============================================================

exit
