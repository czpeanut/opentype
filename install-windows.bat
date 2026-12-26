@echo off
setlocal
set "DIR=%LOCALAPPDATA%\OpenTypeWord"
if not exist "%~dp0manifest.xml" (
  echo manifest.xml not found. Unzip the whole folder first, then run this file.
  pause
  exit /b 1
)
if not exist "%DIR%" mkdir "%DIR%"
copy /y "%~dp0manifest.xml" "%DIR%\manifest.xml" >nul
reg add "HKCU\Software\Microsoft\Office\16.0\WEF\Developer" /v "7c0d1b5e-52b6-4c1e-9f0a-3d8e6a41b27f" /t REG_SZ /d "%DIR%\manifest.xml" /f >nul
if errorlevel 1 (
  echo Install failed.
) else (
  echo Installed. Close every Word window, then open Word again.
)
pause
