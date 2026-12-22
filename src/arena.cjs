'use strict'
/* RIP · ARENA DE JOGO — testa o mod dentro do jogo SEM abrir janela e SEM tocar nos saves de verdade.
   O RIP abre a cópia com -batchmode -ripArena <pasta>; o próprio mod (Arena.cs, gerado) joga uma partida:
   menu, loja, construir, combate, XP, salvar/carregar, fotos. Aqui o RIP acompanha, encerra se travar e julga.
   "Mod carregado" não prova nada: em 22/12/2026 o mod carregava e o jogo ficava numa tela escura. */
const fs=require('fs'),p=require('path'),crypto=require('crypto'),{spawn,execFile}=require('child_process')
const sha=f=>{try{return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}catch{return ''}}
const lerJson=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))}catch{return null}}
const pastaArena=clone=>p.join(clone,'RIP_arena')

/* programas abertos a partir da pasta da cópia (só dela: o jogo original nunca entra na lista) */
function abertosDe(clone){
 if(process.platform!=='win32')return Promise.resolve([])
 return new Promise(ok=>execFile('powershell.exe',['-NoProfile','-Command',"[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($env:RIP_CLONE+'\\',[StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { \"$($_.Id)|$($_.Responding)|$($_.Path)\" }"],{windowsHide:true,timeout:20000,encoding:'utf8',env:{...process.env,RIP_CLONE:clone}},(e,o)=>ok(String(o||'').split(/\r?\n/).map(l=>/^(\d+)\|(\w+)\|(.+)$/.exec(l.trim())).filter(Boolean).map(m=>({pid:+m[1],responde:m[2]==='True',exe:m[3]})))))
}
function matar(pid){return new Promise(ok=>process.platform==='win32'?execFile('taskkill',['/PID',String(pid),'/T','/F'],{windowsHide:true},()=>ok()):(()=>{try{process.kill(pid,'SIGKILL')}catch{}ok()})())}

/* a partida aberta agora está quebrada pelo mod? (erro dentro do mod no registro do jogo) */
function partidaQuebrada(clone,playerLog){
 try{const t=fs.readFileSync(playerLog,'utf8');return t.replace(/\\/g,'/').includes(clone.replace(/\\/g,'/'))&&/\bat RipMod\./.test(t)}catch{return false}
}
/* Fecha a cópia que está segurando a DLL — só se foi o RIP que abriu para testar ou se ela travou por erro do mod.
   Partida boa, aberta pelo Doug: não fecha; avisa. */
async function liberarCopia(clone,{log=()=>{},nossos=[],playerLog=''}={}){
 const ab=await abertosDe(clone);if(!ab.length)return {fechou:0,doUsuario:0}
 let fechou=0,doUsuario=0
 for(const x of ab){
  if(nossos.includes(x.pid)||partidaQuebrada(clone,playerLog)){log('Fechando a cópia do jogo que ficou travada (processo '+x.pid+')…\n');await matar(x.pid);fechou++}
  else if(!/UnityCrashHandler/i.test(x.exe))doUsuario++
 }
 if(fechou)await new Promise(r=>setTimeout(r,1500))
 return {fechou,doUsuario}
}

/* copia só o que mudou, conferindo por SHA-256 */
function sincronizar(pares,log=()=>{}){
 let copiados=0,iguais=0
 for(const [de,para] of pares){if(fs.existsSync(para)&&fs.statSync(de).size===fs.statSync(para).size&&sha(de)===sha(para)){iguais++;continue}fs.mkdirSync(p.dirname(para),{recursive:true});fs.copyFileSync(de,para);if(sha(de)!==sha(para))throw Error('A cópia de '+p.basename(de)+' não confere (SHA-256 diferente)');copiados++}
 log(copiados+' arquivo(s) atualizado(s), '+iguais+' já estavam iguais.\n');return {copiados,iguais}
}

/* julga o relatório: precisa ter terminado, todas as provas certas e nenhum erro que venha do mod */
function julgar(rel){
 if(!rel)return {ok:false,motivo:'o jogo não gerou relatório',falhas:[],erros:[]}
 const provas=rel.provas||[],falhas=provas.filter(x=>!x.ok),erros=(rel.erros||[]).filter(e=>e.doMod),outros=(rel.erros||[]).filter(e=>!e.doMod)
 const ok=!!rel.fim&&provas.length>0&&!falhas.length&&!erros.length
 return {ok,total:provas.length,certas:provas.length-falhas.length,falhas,erros,outros,motivo:ok?'':!rel.fim?'parou na etapa "'+rel.etapa+'"':falhas.length?falhas.length+' prova(s) falharam':erros.length?erros.length+' erro(s) vindos do mod':'nenhuma prova rodou'}
}
/* selo: só vale para a DLL exata que foi testada */
function selo(clone,dllInstalada){const s=lerJson(p.join(pastaArena(clone),'selo.json'));return s&&s.sha&&s.sha===sha(dllInstalada)?s:null}

async function rodarArena({clone,exe,dll,log=()=>{},aoAbrir=()=>{},silencio=120000,limite=720000,spawnFn=spawn,rodadaSeparada=false,testeCorneta=false}){
 const safe=fs.realpathSync(clone);let dir
 if(rodadaSeparada){
  const exeReal=fs.realpathSync(exe),dllReal=fs.realpathSync(dll),dr=p.relative(safe,dllReal);
  if(exeReal!==p.join(safe,"DungeonTycoon.exe")||p.isAbsolute(dr)||dr.startsWith("..")||!/^BepInEx[\\/]plugins[\\/]RipMod[\\/]RipMod\.[\w.-]+\.dll$/i.test(dr))throw Error("Executavel ou mod fora da copia autorizada")
  dir=fs.mkdtempSync(p.join(safe,"RIP_arena_rodada_"))
 }else{
  dir=pastaArena(safe)
  if(fs.existsSync(dir)){
   if(fs.lstatSync(dir).isSymbolicLink()||fs.realpathSync(dir)!==dir)throw Error("Arena antiga redirecionada")
   fs.renameSync(dir,p.join(safe,"RIP_arena_historico_"+crypto.randomUUID()))
  }
  fs.mkdirSync(dir)
 }
 const relF=p.join(dir,'arena-relatorio.json'),jogoLog=p.join(dir,'jogo.log')
 log('Arena: abrindo a cópia SEM janela (nada aparece na sua tela) e com saves isolados…\n')
 const pr=spawnFn(exe,['-batchmode','-ripArena',dir,'-logFile',jogoLog,...(testeCorneta&&rodadaSeparada?['-ripCornetaSmoke']:[])],{cwd:clone,stdio:'ignore',windowsHide:true});if(!Number.isSafeInteger(pr.pid))throw Error('O Windows nao iniciou a copia');aoAbrir(pr.pid)
 let saiu=null;pr.on('exit',c=>saiu=c==null?-1:c);pr.on('error',e=>{saiu='erro: '+e.message})
 const t0=Date.now();let vistas=0,etapa='',mudou=Date.now(),tam='',rel=null
 for(;;){
  await new Promise(r=>setTimeout(r,500))
  const r=lerJson(relF);if(r)rel=r
  if(rel){
   if(rel.etapa!==etapa&&rel.etapa!=='fim'){etapa=rel.etapa;log('  · '+etapa+'\n');mudou=Date.now()}
   for(;vistas<rel.provas.length;vistas++){const x=rel.provas[vistas];log('    '+(x.ok?'✔ ':'✖ ')+x.nome+' — '+x.detalhe+'\n');mudou=Date.now()}
   if(rel.fim)break
  }
  let agora='';try{agora=String(fs.statSync(jogoLog).size)}catch{}if(agora!==tam){tam=agora;mudou=Date.now()}
  if(saiu!==null){await new Promise(r=>setTimeout(r,600));rel=lerJson(relF)||rel;break}
  if(Date.now()-mudou>silencio||Date.now()-t0>limite){log('  ✖ o jogo ficou parado em "'+(etapa||'abertura')+'"; encerrando.\n');await matar(pr.pid);break}
 }
 if(rel&&rel.fim)for(let i=0;i<16&&saiu===null;i++)await new Promise(r=>setTimeout(r,500))
 if(saiu===null)await matar(pr.pid)
 const j=julgar(rel);j.segundos=Math.round((Date.now()-t0)/1000);j.pasta=dir;j.fotos=(rel&&rel.fotos)||[]
 if(!rel){try{const t=fs.readFileSync(jogoLog,'utf8'),m=/(\w*Exception:[^\n]*(?:\r?\n\s+at [^\n]*){0,4})/.exec(t);j.motivo+=m?': '+m[1].trim():saiu!==null?' (saiu com '+saiu+')':''}catch{}}
 fs.writeFileSync(p.join(dir,'selo.json'),JSON.stringify({sha:sha(dll),ok:j.ok,at:Date.now(),certas:j.certas||0,total:j.total||0,motivo:j.motivo,segundos:j.segundos},null,1))
 return j
}
module.exports={abertosDe,liberarCopia,partidaQuebrada,sincronizar,julgar,selo,rodarArena,pastaArena,matar}
