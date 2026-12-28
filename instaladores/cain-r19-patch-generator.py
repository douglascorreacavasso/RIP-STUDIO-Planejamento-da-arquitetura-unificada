import json,pathlib,sys
B=pathlib.Path(sys.argv[1]).resolve()
M=json.loads((B/"PAYLOAD.json").read_text(encoding="utf-8"))
V=M["version"];rows=M["payload"];protected=M["protected"]
def w(s):return s.replace("/","\\")
def q(s):return "'"+s.replace("'","''")+"'"
def file(rel):return "{app}\\resources\\app\\"+w(rel)
def exp(rel):return "ExpandConstant("+q(file(rel))+")"
def pexp(rel):return "ExpandConstant("+q("{app}\\"+w(rel))+")"
def bname(rel):return w(rel).replace("\\","--")
def check(expr,sha):return "Matches("+expr+", "+q(sha)+")"
setup=f'''#ifdef QA
#define ProductId "br.com.ripstudio.alpha10.cain.patch.r19.1.qa"
#define TargetDir "{w(str(B/'QA-BASE'))}"
#define BackupDir "{w(str(B/'BACKUP-QA'))}"
#define OutputName "RIP_Alpha10_CAIN_R19_patch_QA"
#else
#define ProductId "br.com.ripstudio.alpha10.cain.patch.r19.1"
#define TargetDir "{{localappdata}}\\Programs\\RIP Studio Alpha10 Piloto"
#define BackupDir "{w(str(B/'BACKUP-PROD'))}"
#define OutputName "RIP_Alpha10_CAIN_R19_patch"
#endif
[Setup]
AppId={{#ProductId}}
AppName=RIP Studio Alpha10 Piloto - Patch CAIN R19
AppVersion={V}
AppPublisher=Douglas Corrêa Cavasso
DefaultDirName={{#TargetDir}}
DisableDirPage=yes
DisableProgramGroupPage=yes
UsePreviousAppDir=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=build
OutputBaseFilename={{#OutputName}}
SetupIconFile=..\\runtime-candidate\\assets\\rip.ico
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
CloseApplications=no
RestartApplications=no
Uninstallable=no
CreateUninstallRegKey=no
SetupLogging=yes
[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\\BrazilianPortuguese.isl"
[Files]
'''
for r in rows:
 rel=w(r["path"]);dir=rel.rsplit("\\",1)[0] if "\\" in rel else ""
 dest="{app}\\resources\\app"+("\\"+dir if dir else "")
 setup+=f'Source: "payload\\{rel}"; DestDir: "{dest}"; Flags: ignoreversion\n'
setup+='''
[Code]
var
  Prepared, Finished: Boolean;
  BackupRoot: String;
function Matches(Name, Expected: String): Boolean;
begin
  Result := FileExists(Name);
  if Result then Result := CompareText(GetSHA256OfFile(Name), Expected) = 0;
end;
function ProcessClosed: Boolean;
var Code: Integer;
begin
#ifdef QA
  Result := True;
#else
  Result := Exec(ExpandConstant('{sys}\\WindowsPowerShell\\v1.0\\powershell.exe'),
    '-NoProfile -NonInteractive -Command "if(Get-Process -Name ''RIP Studio Alpha10'' -ErrorAction SilentlyContinue){exit 1}else{exit 0}"',
    '', SW_HIDE, ewWaitUntilTerminated, Code);
  if Result then Result := Code = 0;
#endif
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if Prepared then Exit;
  if CompareText(RemoveBackslashUnlessRoot(ExpandConstant('{app}')), RemoveBackslashUnlessRoot(ExpandConstant('{#TargetDir}'))) <> 0 then begin
    Result := 'Destino incompatível: este patch exige a instalação Alpha10 prevista.'; Exit;
  end;
  if not ProcessClosed then begin Result := 'Feche o RIP Alpha10 antes de instalar.'; Exit; end;
'''
for rel,h in protected.items():setup+=f"  if not {check(pexp(rel),h)} then begin Result := 'Base protegida incompatível: {w(rel)}'; Exit; end;\n"
for r in rows:
 if r["before"]:setup+=f"  if not {check(exp(r['path']),r['before'])} then begin Result := 'Base incompatível: {w(r['path'])}'; Exit; end;\n"
 else:setup+=f"  if FileExists({exp(r['path'])}) or DirExists({exp(r['path'])}) then begin Result := 'Destino novo já existe: {w(r['path'])}'; Exit; end;\n"
setup+='''  BackupRoot := ExpandConstant('{#BackupDir}');
  if DirExists(BackupRoot) then begin Result := 'Backup anterior existe. Preserve-o e use o procedimento de revisão.'; Exit; end;
  if not ForceDirectories(BackupRoot) then begin Result := 'Não foi possível criar backup em E:.'; Exit; end;
'''
for r in rows:
 if r["before"]:
  dest="AddBackslash(BackupRoot) + "+q(bname(r["path"]))
  setup+=f"  if not FileCopy({exp(r['path'])}, {dest}, True) then begin Result := 'Falhou backup {w(r['path'])}'; Exit; end;\n"
  setup+=f"  if not {check(dest,r['before'])} then begin Result := 'Backup divergente {w(r['path'])}'; Exit; end;\n"
setup+='''  Prepared := True;
  Log('Base e backup SHA256 verificados; início do patch incremental CAIN R19.');
end;
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then begin
'''
for r in rows:setup+=f"    if not {check(exp(r['path']),r['after'])} then RaiseException('SHA pós-instalação divergente: {w(r['path'])}');\n"
for rel,h in protected.items():setup+=f"    if not {check(pexp(rel),h)} then RaiseException('Arquivo protegido divergente: {w(rel)}');\n"
setup+='''    Finished := True;
    Log('Todos os arquivos do patch e base protegida verificados.');
  end;
end;
procedure DeinitializeSetup;
begin
  if Prepared and not Finished then begin
    Log('Tentativa incompleta: revertendo somente arquivos com SHA conhecido.');
'''
for r in rows:
 e=exp(r["path"]); path=w(r["path"])
 if r["before"]:
  backup="AddBackslash(BackupRoot) + "+q(bname(r["path"]))
  setup+=f"    if {check(e,r['after'])} and {check(backup,r['before'])} then begin if not FileCopy({backup}, {e}, False) then Log('RESTAURAÇÃO MANUAL NECESSÁRIA: {path}'); end;\n"
 else:setup+=f"    if {check(e,r['after'])} then begin if not DeleteFile({e}) then Log('RESTAURAÇÃO MANUAL NECESSÁRIA: {path}'); end;\n"
setup+='''  end;
end;
'''
(B/"rip-cain-r19-incremental.iss").write_text(setup,encoding="utf-8-sig")
print("Inno source generated",len(rows),len(protected))
