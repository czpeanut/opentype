@echo off
if not exist "%~dp0install.ps1" (
  echo Please unzip the whole folder first.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
