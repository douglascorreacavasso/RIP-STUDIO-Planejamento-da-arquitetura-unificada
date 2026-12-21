@echo off
rem Gerado pelo RIP: SÓ compila (não instala nada no jogo). Usa as DLLs do BepInEx da pasta lib ao lado. Log em verificar.log.
cd /d "%~dp0"
echo [RIP] %date% %time% > verificar.log
dotnet build "RipMod.dungeon-tycoon-caveira-as.csproj" -c Release -o saida-teste -p:BepCore="%~dp0lib" >> verificar.log 2>&1
if errorlevel 1 (echo [RIP] COMPILACAO FALHOU >> verificar.log & exit /b 1)
echo [RIP] COMPILOU OK >> verificar.log
