@echo off
rem Stops the two windows opened by start.bat, then any python/node still serving port 8000 or 3001.
taskkill /FI "WINDOWTITLE eq Marine Book API*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Marine Book Web*" /T /F >nul 2>&1
for %%P in (8000 3001) do (
  for /f "tokens=5" %%I in ('netstat -ano ^| findstr /r /c:":%%P  *[^ ]*  *LISTENING"') do (
    for /f "delims=," %%N in ('tasklist /fi "PID eq %%I" /fo csv /nh') do (
      if /i %%N=="python.exe" taskkill /PID %%I /T /F >nul 2>&1
      if /i %%N=="node.exe" taskkill /PID %%I /T /F >nul 2>&1
    )
  )
)
echo Marine Book stopped. Bookings held in memory are cleared.
