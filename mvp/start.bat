@echo off
rem Starts the API (port 8000) and the web app (port 3001), each in its own window.
call "%~dp0stop.bat" >nul

if not exist "%~dp0backend\.venv\Scripts\python.exe" (
  echo First run: installing backend packages...
  python -m venv "%~dp0backend\.venv" || goto :failed
  "%~dp0backend\.venv\Scripts\python.exe" -m pip install -q -r "%~dp0backend\requirements-dev.txt" || goto :failed
)
if not exist "%~dp0frontend\node_modules\next" (
  echo First run: installing frontend packages...
  pushd "%~dp0frontend"
  call npm install || goto :failed
  popd
)

start "Marine Book API" /D "%~dp0backend" cmd /k ""%~dp0backend\.venv\Scripts\python.exe" -m uvicorn main:app --reload --port 8000"
start "Marine Book Web" /D "%~dp0frontend" cmd /k "node "%~dp0frontend\node_modules\next\dist\bin\next" dev -p 3001"

echo Waiting for the servers...
ping -n 8 127.0.0.1 >nul
start "" http://localhost:3001
echo Web: http://localhost:3001   API docs: http://localhost:8000/docs
echo Run stop.bat to stop both.
exit /b 0

:failed
echo Setup failed. See the message above.
pause
exit /b 1
