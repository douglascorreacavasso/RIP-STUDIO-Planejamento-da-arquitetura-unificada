'use strict'
/* RIP · MESAS — olha os programas abertos no Windows: janela, textos da tela, consumo e registros de erro. Só lê. */
const fs=require('fs'),p=require('path'),os=require('os'),V=require('./provas.cjs')
const ps=async(script,ms=20000)=>{if(process.platform!=='win32')return '';const r=await V.rodar('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-EncodedCommand',Buffer.from('[Console]::OutputEncoding=[Text.Encoding]::UTF8;$ProgressPreference="SilentlyContinue";$ErrorActionPreference="SilentlyContinue";'+script,'utf16le').toString('base64')],{ms});return r.saida}
const lista=t=>{try{const j=JSON.parse(t);return Array.isArray(j)?j:j?[j]:[]}catch{return []}}
/* programas com janela; "pasta" é onde está o código (o script, no caso de Python/Node) */
async function abertos(){
 const t=await ps('$c=@{};Get-CimInstance Win32_Process|%{$c[[int]$_.ProcessId]=$_};Get-Process|?{$_.MainWindowHandle -ne 0 -and $_.MainWindowTitle}|%{[pscustomobject]@{pid=$_.Id;nome=$_.ProcessName;titulo=$_.MainWindowTitle;exe=$c[[int]$_.Id].ExecutablePath;cmd=$c[[int]$_.Id].CommandLine;responde=$_.Responding;mb=[int]($_.WorkingSet64/1MB)}}|ConvertTo-Json -Compress')
 return lista(t).filter(x=>!/^(explorer|TextInputHost|ApplicationFrameHost|SystemSettings|ShellExperienceHost)$/i.test(x.nome)).map(x=>({...x,...origem(x)}))
}
function origem(x){
 const cmd=String(x.cmd||''),args=[...cmd.matchAll(/"([^"]+)"|(\S+)/g)].map(m=>m[1]||m[2]).slice(1)
 if(/^(pythonw?|py|node|electron)(\d.*)?$/i.test(x.nome)){const a=args.find(a=>!a.startsWith('-')&&p.isAbsolute(a)&&fs.existsSync(a));if(a)return {alvo:a,pasta:fs.statSync(a).isDirectory()?a:p.dirname(a)}}
 if(/^(chrome|msedge|firefox|opera|brave)$/i.test(x.nome))return {alvo:null,pasta:null,navegador:true}
 return x.exe?{alvo:x.exe,pasta:p.dirname(x.exe)}:{alvo:null,pasta:null}
}
async function textosDaTela(pid){
 const t=await ps('Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;$r=[Windows.Automation.AutomationElement]::RootElement;$k=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ProcessIdProperty,'+(+pid)+');$o=New-Object Collections.ArrayList;foreach($w in $r.FindAll("Children",$k)){[void]$o.Add([pscustomobject]@{t="janela";n=$w.Current.Name});$n=0;foreach($e in $w.FindAll("Descendants",[Windows.Automation.Condition]::TrueCondition)){if(++$n -gt 400){break};$c=$e.Current;if($c.Name){$v="";$q=$null;if($e.TryGetCurrentPattern([Windows.Automation.ValuePattern]::Pattern,[ref]$q)){if(-not $c.IsPassword){$v=$q.Current.Value}};[void]$o.Add([pscustomobject]@{t=$c.ControlType.ProgrammaticName.Replace("ControlType.","");n=$c.Name;v=$v})}}};$o|ConvertTo-Json -Compress')
 return lista(t).map(x=>({tipo:x.t,nome:String(x.n||'').slice(0,300),valor:String(x.v||'').slice(0,300)}))
}
const ERRO=/\b(erro|error|exception|exceção|falha|failed|traceback|not defined|undefined|não encontrad|cannot|unexpected|invalid)\b/i
/* registros .log recentes dentro da pasta (e do Visualizador de Eventos, para .exe) */
async function registros(P,exe){
 const out=[]
 for(const n of [...P.todos].filter(n=>/\.(log|err)$|(^|\/)(error|erro|crash|log)[^/]*\.txt$/i.test(n)).slice(0,60))try{const a=p.join(P.raiz,n),st=fs.statSync(a);if(Date.now()-st.mtimeMs>14*864e5||!st.size)continue;const h=fs.openSync(a,'r'),t=Math.min(st.size,40000),b=Buffer.alloc(t);fs.readSync(h,b,0,t,st.size-t);fs.closeSync(h);const l=b.toString('utf8').split(/\r?\n/).filter(x=>ERRO.test(x)).slice(-5);if(l.length)out.push({onde:n,linhas:l.map(x=>x.slice(0,300))})}catch{}
 if(exe&&/\.exe$/i.test(exe)){const t=await ps("Get-WinEvent -FilterHashtable @{LogName='Application';Id=1000,1026;StartTime=(Get-Date).AddDays(-14)} -MaxEvents 200|?{$_.Message -like '*"+p.basename(exe).replace(/'/g,"''")+"*'}|select -First 3|%{[pscustomobject]@{d=$_.TimeCreated.ToString('dd/MM HH:mm');m=$_.Message}}|ConvertTo-Json -Compress");for(const x of lista(t))out.push({onde:'Registro do Windows ('+x.d+')',linhas:[String(x.m).split(/\r?\n/).filter(Boolean).slice(0,6).join(' ').slice(0,400)]})}
 return out
}
/* foto da janela do programa aberto (sem trazer para a frente) */
async function foto(titulo){try{const {desktopCapturer}=require('electron'),l=await desktopCapturer.getSources({types:['window'],thumbnailSize:{width:960,height:600}}),s=l.find(x=>x.name===titulo)||l.find(x=>titulo&&x.name.includes(titulo.slice(0,30)));return s&&!s.thumbnail.isEmpty()?s.thumbnail.toDataURL():null}catch{return null}}
module.exports={abertos,origem,textosDaTela,registros,foto,ERRO,ps}
