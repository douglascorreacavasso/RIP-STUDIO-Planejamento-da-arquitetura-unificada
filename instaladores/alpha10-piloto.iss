[Setup]
AppId=br.com.ripstudio.alpha10.piloto
AppName=RIP Studio Alpha10 Piloto
AppVersion=0.2.0-alpha.10
AppPublisher=Douglas Correa Cavasso
DefaultDirName={localappdata}\Programs\RIP Studio Alpha10 Piloto
DisableDirPage=yes
UsePreviousAppDir=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=..\dist
OutputBaseFilename=RIP_Studio_Alpha10_Piloto_Windows_x64
SetupIconFile=distribuicao\resources\app\assets\rip.ico
UninstallDisplayIcon={app}\RIP Studio Alpha10.exe
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=no
WizardStyle=modern
DisableProgramGroupPage=yes
[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "distribuicao\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{userprograms}\RIP Studio Alpha10 Piloto"; Filename: "{app}\RIP Studio Alpha10.exe"
[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if CompareText(ExpandConstant('{app}'), ExpandConstant('{localappdata}\Programs\RIP Studio Alpha10 Piloto')) <> 0 then
    Result := 'O piloto possui pasta fixa e nao substitui o RIP instalado.';
end;
