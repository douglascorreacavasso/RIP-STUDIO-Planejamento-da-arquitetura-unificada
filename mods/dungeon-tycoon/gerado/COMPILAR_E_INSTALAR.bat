@echo off
rem Gerado pelo RIP: compila o mod e instala no jogo. Log em compilar.log.
setlocal
cd /d "%~dp0"
set "JOGO=C:\Users\Douglas\Downloads\Dungeon-Tycoon-SteamRIP.com\Dungeon Tycoon"
echo [RIP] %date% %time% > compilar.log
if not exist "%JOGO%\BepInEx\core\BepInEx.dll" (echo [RIP] BepInEx nao instalado no jogo >> compilar.log & exit /b 2)
where dotnet >> compilar.log 2>&1 || (echo [RIP] dotnet nao encontrado >> compilar.log & exit /b 3)
dotnet build "RipMod.dungeon-tycoon-caveira-as.csproj" -c Release -o saida >> compilar.log 2>&1
if errorlevel 1 (echo [RIP] COMPILACAO FALHOU >> compilar.log & exit /b 1)
if not exist "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as" mkdir "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as"
copy /y "saida\RipMod.dungeon-tycoon-caveira-as.dll" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "caveirona.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "caveira_fechada.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "caveira_aberta.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "as_porta.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "cafe.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "cafe_aberto.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "doors_corridor.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "house_corridor_interior.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "sci_fi_spaceship_corridor.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "corridor_hotel.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "sci_fi_corridor_revisited_2019.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "sci_fi_corridor.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "kraken.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "tubarao.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "espelho.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "modo-estresse.png" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
copy /y "rip-*.json" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\" >> compilar.log
xcopy /y /i /q "modelos" "%JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as\modelos" >> compilar.log
echo [RIP] OK: mod instalado em %JOGO%\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as >> compilar.log
exit /b 0
