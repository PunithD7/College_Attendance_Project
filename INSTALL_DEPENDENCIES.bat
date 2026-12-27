@echo off
title Install College Attendance Project Dependencies
cd /d "%~dp0backend"
echo Installing required Node.js packages...
call npm install
if errorlevel 1 (
  echo.
  echo Installation failed. Check that Node.js is installed and internet is connected.
  pause
  exit /b 1
)
echo.
echo Dependencies installed successfully.
pause
