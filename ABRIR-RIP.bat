@echo off
rem Abre o RIP direto da pasta do repositorio (versao integrada).
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (echo Electron nao instalado: rode npm install & pause & exit /b 1)
start "" "node_modules\electron\dist\electron.exe" .
