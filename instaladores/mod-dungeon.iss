[Setup]
AppId=RIP.Dungeon.Caveirona
AppName=RIP - Caveirona e Porta do Ás
AppVersion=1.1.0
DefaultDirName={userdocs}\Dungeon Tycoon
AppendDefaultDirName=no
DisableDirPage=no
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=RIP_Instalar_Caveirona_Porta_do_As
SetupIconFile=..\assets\rip.ico
UninstallFilesDir={app}\BepInEx\RIP-Uninstall
[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "..\mods\dungeon-tycoon\gerado\saida\RipMod.dungeon-tycoon-caveira-as.dll"; DestDir: "{app}\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as"
Source: "..\mods\dungeon-tycoon\gerado\*.png"; DestDir: "{app}\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as"
Source: "..\mods\dungeon-tycoon\gerado\AULA.md"; DestDir: "{app}\BepInEx\plugins\RipMod.dungeon-tycoon-caveira-as"
[Code]
function NextButtonClick(CurPageID: Integer): Boolean;
begin
 Result:=True;
 if CurPageID=wpSelectDir then begin
 Result:=FileExists(WizardDirValue+'\DungeonTycoon.exe') and FileExists(WizardDirValue+'\BepInEx\core\BepInEx.dll') and FileExists(WizardDirValue+'\BepInEx\core\0Harmony.dll');
 if not Result then MsgBox('Escolha a pasta de Dungeon Tycoon com BepInEx 5 x64 e Harmony já instalados.',mbError,MB_OK)
 else Result:=MsgBox('Feche o jogo e faça uma cópia dos saves. Partidas com estes itens poderão exigir o mod. Continuar?',mbConfirmation,MB_YESNO)=IDYES;
 end;
end;


