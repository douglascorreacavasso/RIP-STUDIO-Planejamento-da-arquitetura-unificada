$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (!(Test-Path vision-bin/observar/observar.exe)) {
 python -m PyInstaller --onedir --noupx --noconfirm --exclude-module torch --exclude-module matplotlib --exclude-module pandas --exclude-module scipy --exclude-module tkinter --distpath vision-bin motores/observar.py
 if ($LASTEXITCODE) {throw 'Motor visual'}
}
if (!(Test-Path src/interface/vendor/monaco.js)) {node scripts/build-editor.cjs; if($LASTEXITCODE){throw 'Editor'}}
if (Test-Path dist/RIP) {throw 'Use uma pasta de build limpa ou preserve o build anterior em outra pasta.'}
New-Item -Type Directory -Path dist/RIP | Out-Null
Copy-Item node_modules/electron/dist/* dist/RIP -Recurse
Rename-Item dist/RIP/electron.exe 'RIP Studio.exe'
& node_modules/electron-winstaller/vendor/rcedit.exe 'dist/RIP/RIP Studio.exe' --set-icon assets/rip.ico --set-version-string ProductName 'RIP Studio' --set-version-string FileDescription 'RIP Studio' --set-product-version '0.2.0.9'
if ($LASTEXITCODE) {throw 'Identidade'}
$appDir='dist/RIP/resources/app'
foreach($folder in 'node_modules','documentos','mods/dungeon-tycoon/gerado'){New-Item -Type Directory -Path "$appDir/$folder" -Force | Out-Null}
Copy-Item src,assets,receitas,vision-bin,package.json $appDir -Recurse
Copy-Item node_modules/acorn,node_modules/yauzl,node_modules/pend,node_modules/buffer-crc32,node_modules/fd-slicer "$appDir/node_modules" -Recurse
Copy-Item documentos/dossies "$appDir/documentos" -Recurse
Copy-Item documentos/RIP-ALPHA4.md,documentos/RIP-ALPHA5.md,documentos/RIP-ALPHA7.md,documentos/RIP-ALPHA8.md,documentos/RIP-ALPHA9.md "$appDir/documentos"
Copy-Item mods/dungeon-tycoon/gerado/AULA.md "$appDir/mods/dungeon-tycoon/gerado"
& "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe" instaladores/rip.iss
if($LASTEXITCODE){throw 'Inno Setup'}

