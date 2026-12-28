@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Python is not installed or not in PATH. & pause & exit /b 1)
where npm >nul 2>nul || (echo Node.js is not installed. & pause & exit /b 1)

if exist .setup_done goto run
echo First run: installing, this can take a few minutes...
python -m pip install -r requirements.txt || goto failed
call npm install --legacy-peer-deps || goto failed
python -m backend.demo_data || goto failed
echo done> .setup_done

:run
start "Backend - keep open" cmd /k python backend/run.py
start "Frontend - keep open" cmd /k npx vite --open
exit /b 0

:failed
echo Setup failed. Copy the error above and send it for help.
pause
exit /b 1
