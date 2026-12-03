@echo off
chcp 65001 >nul
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-phone.ps1" -Local
if errorlevel 1 pause
