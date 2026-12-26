@echo off
reg delete "HKCU\Software\Microsoft\Office\16.0\WEF\Developer" /v "7c0d1b5e-52b6-4c1e-9f0a-3d8e6a41b27f" /f
rmdir /s /q "%LOCALAPPDATA%\OpenTypeWord"
echo Removed. Restart Word.
pause
