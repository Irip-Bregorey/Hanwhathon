@echo off
setlocal
pushd "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 goto failed
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd install
  if errorlevel 1 goto failed
)
curl.exe -fsS -o nul http://127.0.0.1:5173/api/guide/1
if not errorlevel 1 (
  start "" "http://127.0.0.1:5173/"
  exit /b 0
)
call npm.cmd run dev -- --strictPort --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check that Node.js is installed and port 5173 is available.
pause
exit /b 1