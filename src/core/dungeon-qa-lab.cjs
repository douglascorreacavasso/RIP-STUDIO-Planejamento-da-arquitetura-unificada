"use strict";
const fs=require("node:fs"),p=require("node:path"),os=require("node:os"),c=require("node:crypto"),cp=require("node:child_process");
const NAME="RipMod.dungeon-tycoon-caveira-as.dll";
const GAME=["DungeonTycoon.exe","UnityPlayer.dll","UnityCrashHandler64.exe","winhttp.dll",".doorstop_version","doorstop_config.ini","DungeonTycoon_Data","D3D12","MonoBleedingEdge"];
const CORE=["BepInEx/core","BepInEx/plugins/RipMod"];
const VERIFY=["fonte","plugins","saves","arena"];
const pathEq=(a,b)=>p.resolve(a).toLowerCase()===p.resolve(b).toLowerCase();
const esc=s=>s.replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[x]);
function chk(f){
 const st=fs.lstatSync(f);
 if(st.isSymbolicLink()||!pathEq(fs.realpathSync(f),f))throw Error("Origem ou destino redirecionado.");
 return st;
}
function sha(f){
 const st=chk(f);if(!st.isFile())throw Error("Arquivo regular esperado.");
 const h=c.createHash("sha256"),buf=Buffer.allocUnsafe(1024*1024),fd=fs.openSync(f,"r");
 try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));}finally{fs.closeSync(fd);}
 return h.digest("hex");
}
function fileTo(f,target,records){
 const st=chk(f);
 if(st.isDirectory()){
  fs.mkdirSync(target,{recursive:true});
  for(const n of fs.readdirSync(f))fileTo(p.join(f,n),p.join(target,n),records);
 }else if(st.isFile()){
  fs.mkdirSync(p.dirname(target),{recursive:true});
  const old=sha(f);fs.copyFileSync(f,target,fs.constants.COPYFILE_EXCL);
  if(old!==sha(target))throw Error("Copia nao confere.");
  records.push({target,sha:old,bytes:st.size});
 }else throw Error("Tipo de arquivo nao suportado.");
}
function inside(base,ref){
 const d=p.relative(base,ref);return !!d&&!p.isAbsolute(d)&&d!==".."&&!d.startsWith(".."+p.sep);
}
function custody(base,clone,source){
 const dirs={fonte:source,plugins:p.join(clone,"BepInEx","plugins"),saves:p.join(clone,"RIP_saves"),arena:p.join(clone,"RIP_arena")};
 const out={};
 for(const k of VERIFY){
  const a=JSON.parse(fs.readFileSync(p.join(base,k+".sha256.json"),"utf8"));
  if(!Array.isArray(a)||!a.length||!Array.isArray(a[0]))throw Error("Manifesto de custodia invalido.");
  for(const [name,bytes,digest] of a){
   const f=p.resolve(dirs[k],name);
   if(!inside(dirs[k],f)||chk(f).size!==bytes||sha(f)!==digest)throw Error("Arquivo protegido mudou: "+k);
  }
  out[k]=a.length;
 }
 return out;
}
const GUEST=`
"use strict";
const fs=require("fs"),p=require("path"),c=require("crypto");
const ingress="C:\\\\RIP_QA_INPUT",results="C:\\\\RIP_QA_OUT",local="C:\\\\RIP_QA_RUN";
const digest=f=>c.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
(async()=>{
 const r=JSON.parse(fs.readFileSync(p.join(ingress,"recebimento.json"),"utf8"));
 if(p.resolve(process.cwd()).startsWith(ingress)===false||process.env.USERPROFILE?.toLowerCase().startsWith("c:\\\\users\\\\wdagutilityaccount")!==true)throw Error("Executar somente no perfil descartavel do Windows Sandbox.");
 if(fs.existsSync(local))throw Error("Raiz de execucao reutilizada.");
 fs.cpSync(p.join(ingress,"jogo"),local,{recursive:true,errorOnExist:true,force:false});
 const dll=p.join(local,"BepInEx","plugins","RipMod","RipMod.dungeon-tycoon-caveira-as.dll");
 if(digest(dll)!==r.candidate||fs.existsSync(p.join(local,"RIP_saves")))throw Error("DLL ou isolamento de saves divergiu.");
 const a=require(p.join(ingress,"arena.cjs"));
 const j=await a.rodarArena({clone:local,exe:p.join(local,"DungeonTycoon.exe"),dll,rodadaSeparada:true,limite:240000});
 const summary={status:j.ok?"arena-aprovou":"arena-nao-aprovou",certas:j.certas,total:j.total,motivo:j.motivo,candidate:r.candidate,separatedProfile:true,sharedHostSaves:false};
 fs.writeFileSync(p.join(results,"resultado.json"),JSON.stringify(summary,null,2),{flag:"wx"});
 for(const n of ["arena-relatorio.json","selo.json"]){const f=p.join(j.pasta,n);if(fs.existsSync(f))fs.copyFileSync(f,p.join(results,n),fs.constants.COPYFILE_EXCL);}
})().catch(e=>{fs.writeFileSync(p.join(results,"falha.json"),JSON.stringify({error:e.message,launchedUnknown:true}),{flag:"wx"});process.exitCode=1;});
`;
function report(out){
 const r=JSON.parse(fs.readFileSync(p.join(out,"pacote","recebimento.json"),"utf8"));
 if(r.schema!=="rip-dungeon-qa/1"||!Array.isArray(r.files)||r.files.length<20)throw Error("Recibo de QA invalido.");
 const begin=p.join(out,"pacote");
 for(const v of r.files){
  const f=p.resolve(begin,v.path);
  if(!inside(begin,f)||chk(f).size!==v.bytes||sha(f)!==v.sha)throw Error("Pacote QA difere: "+v.path);
 }
 const game=p.join(begin,"jogo");
 if(["RIP_saves","RIP_arena","BepInEx/config"].some(n=>fs.existsSync(p.join(game,n))))throw Error("Estado de runtime vazou para o pacote.");
 const dll=p.join(game,"BepInEx/plugins/RipMod",NAME);
 if(sha(dll)!==r.candidate)throw Error("DLL QA divergente.");
 const sandbox=p.join(process.env.SystemRoot||"C:\\Windows","System32","WindowsSandbox.exe");
 return {schema:r.schema,candidate:r.candidate,files:r.files.length,bytes:r.files.reduce((a,b)=>a+b.bytes,0),
  custody:r.custody,sandboxAvailable:fs.existsSync(sandbox),profileIsolatedBySandbox:true,sandboxHasNetwork:false,started:false};
}
function prepare(root,repo,parent,receiptName="prova-corneta.json"){
 if(process.platform!=="win32")throw Error("QA requer o Windows onde a copia foi criada.");
 const clone=p.join(os.homedir(),"Documents","RIP","Clones","Dungeon Tycoon - Caveirona e Porta do As"),safe=fs.realpathSync(clone);
 if(!pathEq(safe,clone))throw Error("Copia funcional redirecionada.");
 const b=fs.realpathSync(root),out=fs.realpathSync(parent);
 if(inside(safe,out)||pathEq(safe,out))throw Error("Destino nao pode ser o clone funcional.");
 const proof=JSON.parse(fs.readFileSync(p.join(b,receiptName),"utf8"));
 if(!/^rip-dungeon-plano-[a-z0-9]+$/i.test(proof.workspace)||!/^([0-9]+)\/\1$/.test(proof.pureChecks)||!proof.candidate?.steps?.every(s=>s.ok))throw Error("Prova da DLL candidata ausente.");
 const target=p.join(b,"staging-composto",proof.workspace,"build-candidato","bin","Release","netstandard2.1",NAME);
 if(sha(target)!==proof.candidate.sha)throw Error("SHA da candidata nao corresponde a prova.");
 const ctl=p.resolve(repo,"mods","dungeon-tycoon"),before=custody(b,safe,ctl);
 if(fs.statfsSync(out).bavail*fs.statfsSync(out).bsize<3_000_000_000)throw Error("Espaco insuficiente para QA.");
 const ini=fs.readFileSync(p.join(safe,"doorstop_config.ini"),"utf8");
 if(!/^enabled\s*=\s*true\s*$/im.test(ini)||!/^target_assembly\s*=\s*BepInEx[\\/]core[\\/]BepInEx\.Preloader\.dll\s*$/im.test(ini))throw Error("Carregador nao coincide com o da copia autorizada.");
 const q=fs.mkdtempSync(p.join(out,"rip-dungeon-qa-")),input=p.join(q,"pacote"),result=p.join(q,"resultado"),game=p.join(input,"jogo");
 fs.mkdirSync(result);fs.mkdirSync(game,{recursive:true});
 const records=[];
 for(const n of [...GAME,...CORE]){
  if(n==="BepInEx/plugins/RipMod"){
   const sub=p.join(safe,n),dest=p.join(game,n);chk(sub);
   for(const name of fs.readdirSync(sub))if(name!==NAME&&!(name==="rip-monstros.json"&&proof.runtimeConfig))fileTo(p.join(sub,name),p.join(dest,name),records);
   if(proof.runtimeConfig){const c=p.join(b,"staging-composto",proof.workspace,"runtime-config","rip-monstros.json");if(sha(c)!==proof.runtimeConfig.sha)throw Error("Configuracao runtime nao coincide com a prova.");fileTo(c,p.join(dest,"rip-monstros.json"),records); }
   fileTo(target,p.join(dest,NAME),records);
  }else{
   const source=p.join(safe,n);if(!fs.existsSync(source)&&["D3D12","UnityCrashHandler64.exe"].includes(n))continue;
   fileTo(source,p.join(game,n),records);
  }
 }
 fileTo(process.execPath,p.join(input,"node.exe"),records);
 fileTo(p.join(__dirname,"..","arena.cjs"),p.join(input,"arena.cjs"),records);
 const entry=p.join(input,"runner.cjs");fs.writeFileSync(entry,GUEST,{flag:"wx"});records.push({target:entry,sha:sha(entry),bytes:fs.statSync(entry).size});
 const after=custody(b,safe,ctl);if(JSON.stringify(before)!==JSON.stringify(after))throw Error("Custodia mudou.");
 const xml='<Configuration><Networking>Disable</Networking><vGPU>Disable</vGPU><ProtectedClient>Enable</ProtectedClient><ClipboardRedirection>Disable</ClipboardRedirection><PrinterRedirection>Disable</PrinterRedirection><AudioInput>Disable</AudioInput><VideoInput>Disable</VideoInput><MemoryInMB>4096</MemoryInMB><MappedFolders>'+
 '<MappedFolder><HostFolder>'+esc(input)+'</HostFolder><SandboxFolder>C:\\RIP_QA_INPUT</SandboxFolder><ReadOnly>true</ReadOnly></MappedFolder>'+
 '<MappedFolder><HostFolder>'+esc(result)+'</HostFolder><SandboxFolder>C:\\RIP_QA_OUT</SandboxFolder><ReadOnly>false</ReadOnly></MappedFolder>'+
 '</MappedFolders><LogonCommand><Command>cmd.exe /d /c cd /d C:\\RIP_QA_INPUT &amp;&amp; C:\\RIP_QA_INPUT\\node.exe C:\\RIP_QA_INPUT\\runner.cjs</Command></LogonCommand></Configuration>';
 fs.writeFileSync(p.join(q,"Dungeon-QA-Isolado.wsb"),xml,{flag:"wx"});
 fs.writeFileSync(p.join(input,"recebimento.json"),JSON.stringify({schema:"rip-dungeon-qa/1",candidate:proof.candidate.sha,custody:after,files:records.map(x=>({path:p.relative(input,x.target).split(p.sep).join("/"),sha:x.sha,bytes:x.bytes}))},null,2),{flag:"wx"});
 return {...report(q),workbench:p.basename(q),config:"Dungeon-QA-Isolado.wsb"};
}
function preflight(folder){
 const q=fs.realpathSync(folder),r=report(q);
 if(!r.sandboxAvailable)throw Error("Windows Sandbox indisponivel; nao executar no perfil compartilhado.");
 return {...r,workspace:p.basename(q),pending:"Abrir Dungeon-QA-Isolado.wsb com aprovacao tecnica; somente isso inicia a Arena isolada."};
}

function hashesProfile(folder){
 const rows=new Map();
 function sample(base,rel){
  for(const n of fs.readdirSync(p.join(base,rel))){const f=p.join(rel,n),abs=p.join(base,f),stat=chk(abs);
   if(stat.isDirectory())sample(base,f);else if(stat.isFile())rows.set(f,{sha:sha(abs),bytes:stat.size});
  }
 }
 if(fs.existsSync(folder))sample(folder,"");return rows;
}
function delta(before,after){
 let changed=0,added=0,removed=0;
 for(const [f,a] of before){const b=after.get(f);if(!b)removed++;else if(a.sha!==b.sha)changed++;}
 for(const f of after.keys())if(!before.has(f))added++;
 return {before:before.size,after:after.size,changed,added,removed};
}
async function runLocal(path,verifiedSHA,ack,emit=()=>{},testeCorneta=false){
 if(process.platform!=="win32"||ack!=="--aceito-perfil-compartilhado"||!/^([a-f0-9]{64})$/.test(verifiedSHA))throw Error("A rodada local exige hash e aceitacao explicita do perfil compartilhado.");
 const q=fs.realpathSync(path),packagePath=p.join(q,"pacote"),meta=report(q);
 if(meta.candidate!==verifiedSHA)throw Error("O hash aprovado nao coincide com a DLL QA.");
 const source=JSON.parse(fs.readFileSync(p.join(packagePath,"recebimento.json"),"utf8"));
 const native=p.join(os.homedir(),"Documents","RIP","Clones","Dungeon Tycoon - Caveirona e Porta do As");
 if(inside(native,q)||pathEq(native,q))throw Error("A arena local nao pode ser o clone funcional.");
 const reg=cp.execFileSync(p.join(process.env.SystemRoot||"C:\\Windows","System32","tasklist.exe"),["/FI","IMAGENAME eq DungeonTycoon.exe","/FO","CSV"],{encoding:"utf8",windowsHide:true});
 if(reg.includes('"DungeonTycoon.exe"'))throw Error("Ha uma sessao do Dungeon aberta; nao alterei outra janela.");
 const qa=p.join(q,"rodadas-locais");if(fs.existsSync(qa))chk(qa);else fs.mkdirSync(qa);
 const session=fs.mkdtempSync(p.join(qa,"qa-local-")),profile=p.join(os.homedir(),"AppData","LocalLow","LunheimStudios","DungeonTycoon");
 const before=hashesProfile(profile);
 if(before.size){fileTo(profile,p.join(session,"backup-perfil"),[]);const b=hashesProfile(p.join(session,"backup-perfil"));if(JSON.stringify([...b])!==JSON.stringify([...before]))throw Error("Backup de perfil nao confere.");}
 const key="HKCU\\Software\\LunheimStudios\\DungeonTycoon";
 const registry=p.join(session,"backup-playerprefs.reg"),regTool=p.join(process.env.SystemRoot||"C:\\Windows","System32","reg.exe");
 const query=cp.spawnSync(regTool,["query",key],{windowsHide:true,encoding:"utf8"});
 if(query.status===0){const done=cp.spawnSync(regTool,["export",key,registry,"/y"],{windowsHide:true});if(done.status!==0||!fs.existsSync(registry))throw Error("Backup PlayerPrefs nao foi validado.");}
 const run=p.join(session,"jogo"),assetRoot=p.join(packagePath,"jogo");fs.mkdirSync(run);
 for(const f of source.files.filter(x=>x.path.startsWith("jogo/"))){
  const rel=f.path.slice("jogo/".length),item=p.resolve(assetRoot,rel),save=p.resolve(run,rel);
  if(!inside(assetRoot,item)||!inside(run,save))throw Error("Arquivo QA fora da raiz.");
  fs.mkdirSync(p.dirname(save),{recursive:true});fs.copyFileSync(item,save,fs.constants.COPYFILE_EXCL);
  if(sha(save)!==f.sha)throw Error("Copia de arena local divergente.");
 }
 const exe=p.join(run,"DungeonTycoon.exe"),dll=p.join(run,"BepInEx","plugins","RipMod",NAME);
 if(sha(dll)!==verifiedSHA||fs.existsSync(p.join(run,"RIP_saves")))throw Error("DLL ou saves inesperados antes da arena.");
 const reportPath=p.join(session,"relatorio-hip.json"),a=require("../arena.cjs");
 let auth={schema:"rip-dungeon-runtime-qa/1",session:p.basename(session),candidate:verifiedSHA,hostProfileRiskAccepted:true,started:false,custody:meta.custody};
 fs.writeFileSync(reportPath,JSON.stringify(auth,null,2),{flag:"wx"});
 let j=null,error=null;
 try{j=await a.rodarArena({clone:run,exe,dll,rodadaSeparada:true,testeCorneta,limite:240000,silencio:60000,log:emit,
  aoAbrir:pid=>{auth.started=true;auth.gamePid=pid;fs.writeFileSync(reportPath,JSON.stringify(auth,null,2));}});}
 catch(e){error=e.message;}
 const after=hashesProfile(profile);
 auth={...auth,ok:j?.ok===true,certas:j?.certas||0,total:j?.total||0,reason:j?.motivo||error||"",arena:j?p.basename(j.pasta):null,
  profileDelta:delta(before,after),originalCloneTouched:false,rule:testeCorneta?"Corneta amostra nativa no maximo 2 por opcao":"Corneta desativada na Arena padrao",retained:!!j};
 fs.writeFileSync(reportPath,JSON.stringify(auth,null,2));
 return auth;
}


function exportPartial(qRoot,receiptFile,folder,ack){
 if(ack!=="--versao-parcial")throw Error("Informe expressamente que esta e a versao parcial.");
 const q=fs.realpathSync(qRoot),expected=p.join(os.homedir(),"Documents","RIP","Clones"),parent=fs.realpathSync(p.dirname(folder));
 if(!pathEq(parent,expected)||!/^Dungeon Tycoon - RIP Editado Parcial [0-9]{8}(?: - QA8)?$/.test(p.basename(folder))||fs.existsSync(folder))throw Error("Informe uma pasta nova de entrega RIP Parcial padronizada.");
 const packageProof=report(q),packagePath=p.join(q,"pacote"),m=JSON.parse(fs.readFileSync(p.join(packagePath,"recebimento.json"),"utf8"));
 const checked=JSON.parse(fs.readFileSync(receiptFile,"utf8"));
 if(!checked.ok||!checked.started||checked.certas<50||checked.certas!==checked.total||checked.candidate!==packageProof.candidate||!/^qa-local-[a-z0-9]+$/i.test(checked.session)||!/^RIP_arena_rodada_[a-z0-9]+$/i.test(checked.arena))throw Error("Arena real aprovada para a mesma DLL e mesma QA obrigatoria.");
 const cornetaCurta=checked.rule==="Corneta amostra nativa no maximo 2 por opcao"&&checked.certas===62;
 if(cornetaCurta!==p.basename(folder).endsWith(" - QA8"))throw Error("Recibo e rótulo QA8 precisam coincidir.");
 const arena=p.join(q,"rodadas-locais",checked.session,"jogo",checked.arena),selo=JSON.parse(fs.readFileSync(p.join(arena,"selo.json"),"utf8"));
 if(!selo.ok||selo.sha!==checked.candidate||selo.certas!==checked.certas||selo.total!==checked.total)throw Error("Selo real ou hash distinto.");
 const protectedClone=p.join(expected,"Dungeon Tycoon - Caveirona e Porta do As");
 if(pathEq(folder,protectedClone)||inside(protectedClone,folder))throw Error("Entrega nao substitui o clone funcional.");
 fs.mkdirSync(folder);
 const source=p.join(packagePath,"jogo");let copied=0,bytes=0;
 for(const v of m.files){
  if(!v.path.startsWith("jogo/"))continue;
  const rel=v.path.slice("jogo/".length),a=p.resolve(source,rel),b=p.resolve(folder,rel);
  if(!inside(source,a)||!inside(folder,b)||/^RIP_saves|^RIP_arena/i.test(rel))throw Error("Arquivo fora da entrega.");
  fs.mkdirSync(p.dirname(b),{recursive:true});fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);
  if(sha(b)!==v.sha)throw Error("Copia nao verificou.");copied++;bytes+=v.bytes;
 }
 const exe=p.join(folder,"DungeonTycoon.exe"),dll=p.join(folder,"BepInEx","plugins","RipMod",NAME);
 if(sha(dll)!==checked.candidate)throw Error("DLL nao conferiu antes da liberacao.");
 fs.mkdirSync(p.join(folder,"RIP_saves"));
 const data={status:"versao-jogavel-parcial",exe:"DungeonTycoon.exe",version:cornetaCurta?"RIP-Dungeon-QA8-parcial":"RIP-Dungeon-QA6-parcial",corneta:cornetaCurta?"Somente QA curto: 2 herois por opcao. Desligada no jogo normal.":null,candidate:checked.candidate,arena:{passed:checked.certas,total:checked.total},files:copied,bytes,saves:"RIP_saves vazio e separado",windowsProfile:"LocalLow e PlayerPrefs do jogo continuam compartilhados",started:false,rollback:"Use o clone funcional anterior; ele nao foi modificado."};
 fs.writeFileSync(p.join(folder,"RIP-VERSAO-PARCIAL.json"),JSON.stringify(data,null,2),{flag:"wx"});
 fs.writeFileSync(p.join(folder,"LEIA-ME-RIP.txt"),[
 "RIP — Dungeon Tycoon editado parcial (QA6)", "Inicie DungeonTycoon.exe nesta pasta. Nao execute o original ou outro atalho.",
 "Esta pasta ganhou o subconjunto validado pela Arena real "+checked.certas+"/"+checked.total+": Cafe 8x6 com paredes nativas e interior visivel, Porta do As e dobradica, Caveirona, escalas visuais legadas e save/carregamento QA.",
 cornetaCurta?"Corneta desativada no jogo normal. QA emitiu dois herois por opcao, provou estoque 10-200-10, armadilha 2x e restauracao. Sem teste de carga integral.":"Corneta nao incluída na homologacao QA6.",
 "Nao homologados: encaixe completo interno/externo, assentos e colisao, recuperacao/estoque do Cafe, corredores, Corneta 200/500 em carga e divisao dos novos monstros.",
 "RIP_saves comeca vazio nesta copia. Configuracoes gerais LocalLow e PlayerPrefs podem continuar compartilhadas. Nao copie saves de outro clone sem backup.",
 "Rollback: feche esta copia e use a pasta do clone funcional anterior. Ele foi preservado. Nenhuma rotina de rollback remove esta pasta automaticamente.",
 "DLL SHA-256: "+checked.candidate
 ].join("\r\n")+"\r\n",{flag:"wx"});
 return data;
}

module.exports={prepare,report,preflight,runLocal,exportPartial};
