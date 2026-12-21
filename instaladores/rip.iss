[Setup]
AppId=br.com.ripstudio.desktop
AppName=RIP Studio
AppVersion=0.2.0-alpha.8
AppPublisher=Douglas Corrêa Cavasso
DefaultDirName={localappdata}\Programs\RIP Studio
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=..\dist
OutputBaseFilename=RIP_Studio_0.2.0-alpha.8_Windows_x64
SetupIconFile=..\assets\rip.ico
UninstallDisplayIcon={app}\RIP Studio.exe
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
CloseApplications=no
DisableProgramGroupPage=yes
UsePreviousAppDir=yes
[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "..\dist\RIP\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{userprograms}\RIP Studio"; Filename: "{app}\RIP Studio.exe"
Name: "{userdesktop}\RIP Studio"; Filename: "{app}\RIP Studio.exe"
[Run]
Filename: "{app}\RIP Studio.exe"; Description: "Iniciar RIP Studio"; Flags: postinstall nowait skipifsilent unchecked
[Code]
function NextButtonClick(CurPageID: Integer): Boolean;
begin
 Result := True;
 if (CurPageID = wpReady) and FileExists(ExpandConstant('{app}\RIP Studio.exe')) then
   Result := SuppressibleMsgBox('Atualizar ou reparar o RIP nesta pasta? Feche o RIP antes de continuar. Os projetos fora da pasta serão preservados.',mbConfirmation,MB_YESNO,IDYES)=IDYES;
end;
