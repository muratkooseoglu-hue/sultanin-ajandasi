@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Tarayicida aciliyor: https://nodejs.org/tr/download
  start "" "https://nodejs.org/tr/download"
  pause
  exit /b 1
)
node kur.mjs --baslatma
if errorlevel 1 pause
