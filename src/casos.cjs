'use strict'
// Histórico dos 3 clones do desafio, passo a passo.
// Cada passo é conferido no disco (nada de texto fixo), cada pasta tem botão
// "Abrir", e "Continuar até terminar" faz o RIP executar sozinho os passos que faltam.
const fs=require('fs'),p=require('path'),crypto=require('crypto'),{execFile,spawn}=require('child_process')
const existe=f=>{try{return !!f&&fs.existsSync(f)}catch{return false}}
const quando=f=>{try{return fs.statSync(f).mtimeMs}catch{return 0}}
const data=ms=>ms?new Date(ms).toLocaleString('pt-BR'):''
const BEP_SHA='41a089e5b1b1f0713b331346baf6677b1184c69eabebf51101097954e854c749'
const BEP_ZIP='BepInEx_win_x64_5.4.23.3.zip'
// RIP-AUTOCURA-v1: cada passo do "Continuar" roda dentro da autocura (src/bancada/autocura.cjs).
// Se falhar, o RIP classifica o erro, tenta consertos (procurar o arquivo, restaurar do git,
// baixar a versão oficial conferindo o SHA, tirar lock velho, achar a ferramenta…) e repete.
// O que deu certo/errado fica na política aprendida (userData/autocura-politica.json).
const cura=require('./bancada/autocura.cjs'),{ctxReal}=require('./bancada/autocura-ctx.cjs')
// uma política só na memória: casos que rodam juntos aprendem no mesmo lugar
const politicas=new Map()
function politicaDe(L){const f=p.join(p.dirname(L.estado),'autocura-politica.json');if(politicas.has(f))return politicas.get(f);let pol={};try{pol=JSON.parse(fs.readFileSync(f,'utf8'))}catch{try{pol=JSON.parse(fs.readFileSync(p.join(__dirname,'bancada','autocura-politica.json'),'utf8'))}catch{}}const r={pol,salvar(){try{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(pol))}catch{}}};politicas.set(f,r);return r}
async function passoCurado(L,log,nome,fn,alvo){
 const P=politicaDe(L)
 const ctx=ctxReal({log,raizes:[L.rip,L.docs,p.dirname(L.jogo),L.clone].filter(existe),temporarios:[],fecharQuemUsa:()=>soltarCopia(L,log),
  regenerar:async s=>{if(s.tipo==='arquivo-ausente'&&s.alvo&&s.alvo.startsWith(L.mod)){try{await compilarMod(L,log);return existe(s.alvo)}catch{return false}}return false}})
 try{return await cura.executarComCura(nome,fn,ctx,{politica:P.pol,alvo:alvo?()=>alvo:null})}finally{P.salvar()}
}

function achar(dir,re,prof=4){
 if(!existe(dir)||prof<0)return []
 let out=[]
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const f=p.join(dir,e.name)
  if(e.isDirectory()&&!['obj','node_modules','.git','lib'].includes(e.name))out=out.concat(achar(f,re,prof-1))
  else if(e.isFile()&&re.test(e.name))out.push(f)
 }
 return out.sort((a,b)=>quando(b)-quando(a))
}
function lerRef(repo,ref){
 try{return fs.readFileSync(p.join(repo,'.git',...ref.split('/')),'utf8').trim()}catch{}
 try{const l=fs.readFileSync(p.join(repo,'.git','packed-refs'),'utf8').split(/\r?\n/).find(x=>x.endsWith(' '+ref));return l?l.split(' ')[0]:''}catch{return ''}
}
function cabeca(repo){
 try{const h=fs.readFileSync(p.join(repo,'.git','HEAD'),'utf8').trim();if(!h.startsWith('ref:'))return {sha:h,branch:''}
  const ref=h.slice(4).trim();return {sha:lerRef(repo,ref),branch:ref.replace('refs/heads/','')}}catch{return {sha:'',branch:''}}
}
function gitExe(){
 const local=process.env.LOCALAPPDATA||''
 const desk=p.join(local,'GitHubDesktop')
 let cands=[]
 try{for(const d of fs.readdirSync(desk).filter(x=>/^app-/.test(x)).sort().reverse())cands.push(p.join(desk,d,'resources','app','git','cmd','git.exe'))}catch{}
 cands=cands.concat([p.join(process.env.ProgramFiles||'C:\\Program Files','Git','cmd','git.exe')])
 return cands.find(existe)||'git'
}
// 'sim' = o commit já está no GitHub; 'nao' = só no PC; '?' = não deu para conferir
function noGitHub(repo,sha,branch){
 return new Promise(res=>{
  if(!existe(p.join(repo,'.git'))||!sha)return res('?')
  execFile(gitExe(),['-C',repo,'branch','-r','--contains',sha],{windowsHide:true,timeout:15000},(err,out)=>{
   if(!err)return res(/origin\//.test(String(out))?'sim':'nao')
   const ref='refs/remotes/origin/'+branch,head=lerRef(repo,ref)
   if(head&&head.startsWith(sha))return res('sim')
   let log='';try{log=fs.readFileSync(p.join(repo,'.git','logs',...ref.split('/')),'utf8')}catch{}
   res(log.split(/\r?\n/).some(l=>(l.split(' ')[1]||'').startsWith(sha))?'sim':head?'nao':'?')
  })
 })
}
function locais(app){
 const docs=app.getPath('documents'),gh=p.join(docs,'GitHub')
 const repo=p.join(gh,'RIP STUDIO — Planejamento da arquitetura unificada')
 const rip=existe(p.join(repo,'.git'))?repo:p.join(__dirname,'..')
 const bv=p.join(gh,'BAIXAR-VIDEOS'),ext=p.join(bv,'extensao-navegadores'),cis=p.join(gh,'CIS')
 return {docs,gh,rip,bv,ext,cis,
  dossies:p.join(rip,'documentos','dossies'),
  httrack:p.join(process.env.ProgramFiles||'C:\\Program Files','WinHTTrack'),
  opera:p.join(app.getPath('appData'),'Opera Software','Opera Stable','Default','Extensions','bancimphigfbdkmbmhlpcbndafddppdb','1.0_0'),
  jogo:p.join(app.getPath('downloads'),'Dungeon-Tycoon-SteamRIP.com','Dungeon Tycoon'),
  clone:p.join(docs,'RIP','Clones','Dungeon Tycoon - Caveirona e Porta do As'),
  pedido:p.join(rip,'mods','dungeon-tycoon','pedido'),
  mod:p.join(rip,'mods','dungeon-tycoon','gerado'),
  bepZip:p.join(rip,'mods','_terceiros',BEP_ZIP),
  estado:p.join(app.getPath('userData'),'casos-estado.json')}
}
function lerEstado(L){try{return JSON.parse(fs.readFileSync(L.estado,'utf8'))}catch{return {testes:{},decisoes:{}}}}
function salvarEstado(L,e){fs.mkdirSync(p.dirname(L.estado),{recursive:true});fs.writeFileSync(L.estado,JSON.stringify(e,null,1))}
// vários casos rodam juntos: relê o arquivo e muda só o pedaço deste caso, para um não apagar o resultado do outro
function mudarEstado(L,fn){const e=lerEstado(L);e.testes=e.testes||{};e.decisoes=e.decisoes||{};fn(e);salvarEstado(L,e);return e}
const ok=c=>c?'ok':'pendente'
function dllMod(L){return achar(L.mod,/^RipMod\..*\.dll$/i,5)[0]||null}
function logJogo(L){try{return fs.readFileSync(p.join(L.clone,'BepInEx','LogOutput.log'),'utf8')}catch{return ''}}
function passoGit(id,gh,decisao,sha,repo,branch='main'){
 const t='Subir no GitHub?'
 if(gh==='sim')return {titulo:t,estado:'ok',detalhe:'Sim — já está no GitHub.'}
 if(decisao==='nao')return {titulo:t,estado:'ok',detalhe:'Você decidiu: não subir agora.',decisao:{caso:id,pode:true}}
 return {titulo:t,estado:'decisao',detalhe:(gh==='nao'?'O commit '+sha.slice(0,7)+' está só no seu PC.':'Não deu para conferir pelo git.')+' Você decide: "Sim" envia o ramo '+branch+' de '+p.basename(repo)+' para o GitHub; "Não" deixa só no PC.',caminho:repo,decisao:{caso:id}}
}

async function listar(app){
 const L=locais(app),E=lerEstado(L),pastas=new Map()
 const pasta=(key,rotulo,caminho,original=false)=>{pastas.set(key,caminho);return {key,rotulo,caminho,existe:existe(caminho),original}}
 const teste=(k,reg)=>{const t=E.testes[k];return t?{estado:t.ok?'ok':'falha',detalhe:(t.ok?'Testado agora pelo RIP: ':'FALHOU no teste do RIP: ')+t.resumo+' ('+data(t.at)+')'}:{estado:'pendente',detalhe:'Resultado anterior: '+reg+'. O RIP vai testar de novo ao continuar.'}}

 // ---------- HTTrack → CIS
 const cisExe=achar(p.join(L.cis,'instalador_gerado'),/\.exe$/i,0)[0]
 const ghCis=await noGitHub(L.cis,'e2d1c6a3','main'),tc=teste('cis','44/44')
 const httrack={id:'httrack',linguagem:'Python',nome:'HTTrack Website Copier',destino:'CIS',tag:'Estudo',doc:0,
  resumo:'O RIP estudou o HTTrack (sem copiar o código dele) e escreveu um módulo novo no CIS que copia um site inteiro para uso offline: espelho_site.py. A versão clonada é o próprio CIS com esse módulo.',
  passos:[
   {titulo:'Estudado',estado:ok(existe(p.join(L.dossies,'httrack.md'))),detalhe:'Dossiê do RIP sobre o HTTrack (original fica só como referência).',caminho:p.join(L.dossies,'httrack.md'),abrir:'dossies'},
   {titulo:'Útil para o CIS?',estado:ok(existe(p.join(L.cis,'documentos','HTTRACK_PARA_CIS.md'))),detalhe:'Sim: profundidade, escopo, regras +/-, robots, links offline e atualização incremental.',caminho:p.join(L.cis,'documentos','HTTRACK_PARA_CIS.md'),abrir:'cisdocs'},
   {titulo:'Acrescentado ao CIS',estado:ok(existe(p.join(L.cis,'espelho_site.py'))),detalhe:'Módulo espelho_site.py dentro do CIS.',caminho:p.join(L.cis,'espelho_site.py'),abrir:'cis'},
   {titulo:'Testado',...tc,caminho:p.join(L.cis,'testes','testar_espelho_site.py'),abrir:'cistestes'},
   {titulo:'Instalador do CIS',estado:cisExe?'ok':'pendente',detalhe:cisExe?'Gerado em '+data(quando(cisExe))+'.':'Ainda não gerado. O RIP gera ao continuar.',caminho:cisExe||p.join(L.cis,'instalador_gerado'),abrir:cisExe?'cisexe':null},
   passoGit('httrack',ghCis,E.decisoes.httrack,'e2d1c6a3',L.cis)],
  pastas:[pasta('cis','CIS — versão com o clone',L.cis),pasta('cisexe','Instalador do CIS',cisExe||p.join(L.cis,'instalador_gerado')),pasta('cisdocs','Documentação no CIS',p.join(L.cis,'documentos')),pasta('cistestes','Testes no CIS',p.join(L.cis,'testes')),pasta('dossies','Dossiês do RIP',L.dossies),pasta('httrack','HTTrack original (referência)',L.httrack,true)]}
 httrack.final=httrack.pastas[0]

 // ---------- Video Hunter → BAIXAR VIDEOS
 const bvNovo=p.join(L.ext,'instalador-unico','saida','INSTALAR_BAIXAR_VIDEOS.exe'),motor=p.join(L.ext,'streams.js')
 const bvExe=existe(bvNovo)?bvNovo:null,bvAtual=bvExe&&quando(bvExe)>=quando(motor)
 let versao='?';try{versao=JSON.parse(fs.readFileSync(p.join(L.ext,'manifest.json'),'utf8').replace(/^\uFEFF/,'')).version}catch{}
 const ghBv=await noGitHub(L.bv,'8b29f1c','main'),tb=teste('bv','50/50 suítes')
 const vh={id:'videohunter',linguagem:'JS',nome:'Video Hunter',destino:'BAIXAR VIDEOS '+versao,tag:'Extensão',doc:1,
  resumo:'O RIP clonou os motores da extensão Video Hunter (captura de vídeos HLS/DASH vistos na rede) e levou para dentro do BAIXAR VIDEOS. A versão clonada é o BAIXAR VIDEOS '+versao+'.',
  passos:[
   {titulo:'Clonado',estado:ok(existe(p.join(L.dossies,'video-hunter.md'))),detalhe:'9 peças de motor mapeadas no dossiê do RIP.',caminho:p.join(L.dossies,'video-hunter.md'),abrir:'dossies'},
   {titulo:'Levado ao BAIXAR VIDEOS',estado:ok(existe(motor)&&existe(p.join(L.ext,'streams-ui.js'))),detalhe:'streams.js (motor) + streams-ui.js (painel "Streams vistos na rede").',caminho:L.ext,abrir:'ext'},
   {titulo:'Testado',...tb,caminho:p.join(L.ext,'testes'),abrir:'bvtestes'},
   {titulo:'Instalador da versão total',estado:bvAtual?'ok':'pendente',detalhe:bvAtual?'Gerado em '+data(quando(bvExe))+', já com o motor novo.':bvExe?'O instalador é anterior ao motor novo. O RIP gera de novo ao continuar.':'Ainda não gerado. O RIP gera ao continuar.',caminho:bvExe||p.join(L.ext,'instalador-unico','saida'),abrir:bvExe?'bvexe':null},
   passoGit('videohunter',ghBv,E.decisoes.videohunter,'8b29f1c',L.bv)],
  pastas:[pasta('ext','BAIXAR VIDEOS — versão total',L.ext),pasta('bvexe','Instalador do BAIXAR VIDEOS',bvExe||p.join(L.ext,'instalador-unico','saida')),pasta('bvtestes','Testes',p.join(L.ext,'testes')),pasta('dossies','Dossiês do RIP',L.dossies),pasta('opera','Video Hunter original (referência)',L.opera,true)]}
 vh.final=vh.pastas[0]

 // ---------- Dungeon Tycoon → cópia do jogo com o mod
 const dll=dllMod(L),compilado=dll&&['Plugin.cs','Modelos.cs','Arena.cs','Salas.cs','Modos.cs'].every(f=>quando(dll)>=quando(p.join(L.mod,f)))
 const temClone=existe(p.join(L.clone,'DungeonTycoon.exe'))
 const bep=existe(p.join(L.clone,'BepInEx','core','BepInEx.dll'))&&existe(p.join(L.clone,'winhttp.dll'))
 const modNoClone=existe(p.join(L.clone,'BepInEx','plugins','RipMod',dll?p.basename(dll):'_'))
 const st=modNoClone?arena.selo(L.clone,dllNoClone(L,dll)):null,aprovado=!!(st&&st.ok)
 const pedido3d=(()=>{try{return JSON.parse(fs.readFileSync(p.join(L.pedido,'mod.json'),'utf8'))}catch{return {}}})(),nMon=(pedido3d.monstros||[]).length,naLoja=(pedido3d.itens||[]).filter(i=>!i.oculto),nItens=naLoja.length,nModos=(pedido3d.modos||[]).length
 const mon3d=aprovado&&nMon>0
 const H=cabeca(L.rip),ghRip=await noGitHub(L.rip,H.sha,H.branch)
 const dt={id:'dungeon',linguagem:'C#',nome:'Dungeon Tycoon',destino:'cópia do jogo com '+nItens+' itens novos'+(nMon?' e '+nMon+' monstros 3D':'')+(nModos?' e '+nModos+' botão de modo':''),tag:'Mod',doc:2,
  resumo:'O RIP cria uma CÓPIA do jogo (o original não é tocado) e põe nela um mod: um arquivo extra que o jogo carrega ao abrir e que acrescenta à loja, desde o início: '+naLoja.map(i=>i.nome).join(', ')+(nMon?'. Monstros 3D de graça: '+pedido3d.monstros.map(m=>m.nome).join(', '):'')+(nModos?'. Botão na lateral: '+pedido3d.modos.map(m=>m.nome).join(', '):'')+'.',
  passos:[
   {titulo:'Itens desenhados',estado:ok(existe(p.join(L.pedido,'mod.json'))),detalhe:naLoja.map(i=>i.nome).join(', ')+'.',caminho:L.pedido,abrir:'pedido'},
   {titulo:'Mod escrito + aula',estado:ok(existe(p.join(L.mod,'Plugin.cs'))),detalhe:'Código do mod (Plugin.cs) e a aula do passo a passo (AULA.md).',caminho:L.mod,abrir:'mod'},
   {titulo:'Mod compilado',estado:ok(compilado),detalhe:compilado?'DLL pronta em '+data(quando(dll))+'.':'O RIP compila com o .NET do seu PC ao continuar.',caminho:dll||L.mod,abrir:dll?'dll':'mod'},
   {titulo:'Cópia do jogo criada',estado:ok(temClone),detalhe:temClone?'Cópia separada; o jogo original continua intacto.':'O RIP copia o jogo (≈1,1 GB) ao continuar.',caminho:L.clone,abrir:temClone?'clone':null},
   {titulo:'Carregador de mods (BepInEx) na cópia',estado:ok(bep),detalhe:bep?'Instalado na cópia.':'O RIP instala o BepInEx 5.4.23.3 oficial (conferido por SHA-256) só na cópia.'},
   {titulo:'Mod instalado na cópia',estado:ok(modNoClone),detalhe:modNoClone?'Em BepInEx\\plugins\\RipMod.':'O RIP instala ao continuar.',caminho:p.join(L.clone,'BepInEx','plugins','RipMod'),abrir:modNoClone?'plugin':null},
   {titulo:'Testado na arena',estado:st&&!st.ok?'falha':ok(aprovado),detalhe:aprovado?'O jogo rodou inteiro sem janela e passou em '+st.certas+'/'+st.total+' provas ('+data(st.at)+').':st?'A arena reprovou: '+st.motivo:'O RIP joga uma partida de teste dentro da arena (sem abrir janela, com saves isolados).',caminho:st?arena.pastaArena(L.clone):null,abrir:st?'arena':null},
   ...(nMon?[{titulo:'Monstros 3D e cenários no jogo',estado:ok(mon3d),detalhe:mon3d?'Na arena os '+nMon+' monstros nasceram, lutaram e deram XP, e os cenários foram construídos. Fotos na pasta.':'A arena confere se os monstros nascem e lutam e se os cenários são construídos.',caminho:mon3d?arena.pastaArena(L.clone):null,abrir:mon3d?'arena':null}]:[]),
   passoGit('dungeon',ghRip,E.decisoes.dungeon,H.sha||'',L.rip,H.branch||'atual')],
  pastas:[pasta('clone','Jogo com o mod (cópia)',L.clone),pasta('plugin','Mod instalado na cópia',p.join(L.clone,'BepInEx','plugins','RipMod')),pasta('mod','Código do mod + aula',L.mod),pasta('pedido','Desenhos dos itens',L.pedido),pasta('jogo','Jogo original (referência)',L.jogo,true)]}
 if(dll)pastas.set('dll',dll)
 pastas.set('arena',arena.pastaArena(L.clone))
 pastas.set('logjogo',p.join(L.clone,'BepInEx','LogOutput.log'))
 dt.final=dt.pastas[0]
 for(const c of [httrack,vh,dt]){c.feitos=c.passos.filter(s=>s.estado==='ok').length;c.completo=c.feitos===c.passos.length}
 let recebidos=[]
 try{recebidos=require('./project-intake.cjs').cards(app,pasta)}catch(err){const f=pasta('intake-invalid','Dados locais do registro',app.getPath('userData'));recebidos=[{id:'intake-invalid',tag:'Erro de registro',nome:'Registro de projetos',destino:'Revisão necessária',resumo:'Registro inválido; casos originais preservados.',passos:[{titulo:'Leitura do registro',estado:'falha',detalhe:'Arquivo local inválido; não foi substituído.'}],feitos:0,completo:false,registrado:true,pastas:[f],final:f}]}
 return {casos:[httrack,vh,dt,...recebidos],pastas,L}
}

function revelar(shell,caminho){
 if(!existe(caminho))throw Error('Ainda não existe: '+caminho+'. Clique em "Continuar até terminar".')
 if(fs.statSync(caminho).isDirectory())return shell.openPath(caminho).then(e=>{if(e)throw Error(e);return true})
 shell.showItemInFolder(caminho);return true
}
function rodar(exe,args,cwd,log,env){
 return new Promise((yes,no)=>{
  let txt=''
  const pr=spawn(exe,args,{cwd,windowsHide:true,env:env||process.env})
  const add=d=>{txt+=d;if(log)log(String(d))}
  pr.stdout.on('data',add);pr.stderr.on('data',add)
  pr.on('error',e=>no(Error('Não consegui executar '+exe+': '+e.message)))
  pr.on('close',code=>yes({ok:code===0,code,log:txt}))
 })
}
const ps=(f,log)=>rodar('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',f],p.dirname(f),log)
function exigir(r,o){if(!r.ok)throw Error(o+' falhou (código '+r.code+'). Veja o registro acima.');return r}

async function testarBv(L,log){
 const dir=p.join(L.ext,'testes'),arqs=fs.readdirSync(dir).filter(f=>/\.test\.cjs$/.test(f)).sort()
 const env={...process.env,ELECTRON_RUN_AS_NODE:'1'};let bons=0,ruins=[]
 let motor=process.execPath;try{if(!(await rodar(motor,['-e','process.exit(0)'],L.ext,null,env)).ok)motor='node'}catch{motor='node'}
 for(const f of arqs){const r=await rodar(motor,[p.join(dir,f)],L.ext,null,env);if(r.ok)bons++;else ruins.push(f);log((r.ok?'✔ ':'✖ ')+f+'\n')}
 return {ok:!ruins.length,resumo:bons+'/'+arqs.length+' suítes'+(ruins.length?' (falharam: '+ruins.join(', ')+')':''),at:Date.now()}
}
async function testarCis(L,log){
 const f=p.join(L.cis,'testes','testar_espelho_site.py')
 let r=null
 for(const [exe,args] of [['py',['-3',f]],['python',[f]]]){try{r=await rodar(exe,args,L.cis,log);break}catch{}}
 if(!r)throw Error('Python não encontrado no PC (py ou python).')
 const m=/(\d+) testes aprovados, (\d+) falhas/.exec(r.log)
 return {ok:r.ok,resumo:m?m[1]+'/'+(+m[1]+ +m[2])+' testes':'código '+r.code,at:Date.now()}
}
async function compilarMod(L,log){
 const lib=existe(p.join(L.mod,'lib','BepInEx.dll'))?p.join(L.mod,'lib'):p.join(L.clone,'BepInEx','core')
 if(!existe(p.join(lib,'BepInEx.dll')))throw Error('Faltam BepInEx.dll e 0Harmony.dll em '+p.join(L.mod,'lib'))
 const proj=achar(L.mod,/\.csproj$/i,0)[0];if(!proj)throw Error('Projeto .csproj não encontrado em '+L.mod)
 const dn=[p.join(process.env.ProgramFiles||'C:\\Program Files','dotnet','dotnet.exe')].find(existe)||'dotnet'
 exigir(await rodar(dn,['build',proj,'-c','Release','-nologo','-p:Jogo='+L.jogo,'-p:BepCore='+lib],L.mod,log),'Compilar o mod')
 const dll=dllMod(L);if(!dll)throw Error('A compilação terminou mas a DLL não apareceu em '+L.mod);return dll
}
async function copiarJogo(L,log){
 if(!existe(p.join(L.jogo,'DungeonTycoon.exe')))throw Error('Jogo original não encontrado em '+L.jogo)
 log('Copiando o jogo para '+L.clone+' …\n')
 fs.mkdirSync(p.dirname(L.clone),{recursive:true})
 await fs.promises.cp(L.jogo,L.clone,{recursive:true,errorOnExist:false,force:false,filter:src=>!/[\\/]BepInEx([\\/]|$)|[\\/]winhttp\.dll$|[\\/]doorstop_config\.ini$/i.test(src.slice(L.jogo.length))})
 log('Cópia pronta.\n')
}
async function instalarBep(L,log){
 if(!existe(L.bepZip))throw Error('Pacote do BepInEx não encontrado em '+L.bepZip)
 const sha=crypto.createHash('sha256').update(fs.readFileSync(L.bepZip)).digest('hex')
 if(sha!==BEP_SHA)throw Error('O pacote do BepInEx não confere (SHA-256 diferente). Não instalei.')
 log('BepInEx conferido (SHA-256 ok). Extraindo na cópia…\n')
 const cmd="Expand-Archive -LiteralPath $env:RIP_ZIP -DestinationPath $env:RIP_DEST -Force"
 exigir(await rodar('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-Command',cmd],L.clone,log,{...process.env,RIP_ZIP:L.bepZip,RIP_DEST:L.clone}),'Extrair o BepInEx')
}
// RIP-ARENA-v1: instala só o que mudou; se a cópia aberta estiver segurando a DLL, resolve antes de copiar
const arena=require('./arena.cjs')
const dllNoClone=(L,dll)=>p.join(L.clone,'BepInEx','plugins','RipMod',dll?p.basename(dll):'_')
const playerLog=L=>{let info=[];try{info=fs.readFileSync(p.join(L.clone,'DungeonTycoon_Data','app.info'),'utf8').split(/\r?\n/)}catch{}return p.join(process.env.USERPROFILE||'','AppData','LocalLow',info[0]||'_',info[1]||'_','Player.log')}
function meusPids(L){return (lerEstado(L).pidsArena||[])}
async function soltarCopia(L,log){
 const r=await arena.liberarCopia(L.clone,{log,nossos:meusPids(L),playerLog:playerLog(L)})
 if(r.doUsuario){const e=Error('A cópia do jogo está aberta. Feche o jogo e clique em Continuar de novo (não fechei para você não perder a partida).');e.semCura=true;throw e}
 return r.fechou
}
async function instalarMod(L,dll,log){
 const dest=p.join(L.clone,'BepInEx','plugins','RipMod');fs.mkdirSync(dest,{recursive:true})
 await soltarCopia(L,log)
 const pares=[dll,...fs.readdirSync(L.mod).filter(x=>/\.png$|^rip-(monstros|salas|modos)\.json$/i.test(x)).map(x=>p.join(L.mod,x))].map(f=>[f,p.join(dest,p.basename(f))])
 const mdl=p.join(L.mod,'modelos');if(existe(mdl))for(const f of fs.readdirSync(mdl))pares.push([p.join(mdl,f),p.join(dest,'modelos',f)])
 arena.sincronizar(pares,log)
}
async function testarNaArena(L,dll,log){
 const j=await arena.rodarArena({clone:L.clone,exe:p.join(L.clone,'DungeonTycoon.exe'),dll:dllNoClone(L,dll),log,aoAbrir:pid=>{mudarEstado(L,e=>{e.pidsArena=[pid]})}})
 if(j.outros&&j.outros.length)log('  (o jogo também registrou '+j.outros.length+' aviso(s) que não vêm do mod)\n')
 if(!j.ok){
  const det=[...j.falhas.map(f=>'  ✖ '+f.nome+': '+f.detalhe),...j.erros.slice(0,6).map(e=>'  ✖ ['+e.etapa+'] '+e.msg+(e.pilha?'\n      '+String(e.pilha).split('\n').slice(0,3).join('\n      '):''))].join('\n')
  const e=Error('A arena REPROVOU o mod: '+j.motivo+(det?'\n'+det:'')+'\nRelatório e fotos em '+j.pasta);e.semCura=true;throw e
 }
 log('✔ Arena aprovou: '+j.certas+'/'+j.total+' provas em '+j.segundos+' s, sem abrir janela. Fotos em '+j.pasta+'\n');return j
}
async function continuar(app,id,log=()=>{}){
 let {casos}=await listar(app),L=locais(app),c=casos.find(x=>x.id===id)
 if(!c)throw Error('Caso desconhecido')
 const E={testes:{}},feito=t=>c.passos.find(s=>s.titulo===t)?.estado==='ok'
 log('▶ '+c.nome+': continuando de '+c.feitos+'/'+c.passos.length+' passos\n')
 if(id==='httrack'){
  log('\n— Testando o espelho no CIS\n');E.testes.cis=await passoCurado(L,log,'Testar o CIS',()=>testarCis(L,log));mudarEstado(L,e=>{e.testes.cis=E.testes.cis})
  if(!E.testes.cis.ok)throw Error('Os testes do CIS falharam: '+E.testes.cis.resumo)
  if(!feito('Instalador do CIS')){log('\n— Gerando o instalador do CIS\n');exigir(await ps(p.join(L.cis,'ferramentas_instalador','gerar_instalador.ps1'),log),'Gerar o instalador do CIS')}
 }
 if(id==='videohunter'){
  log('\n— Testando o BAIXAR VIDEOS\n');E.testes.bv=await passoCurado(L,log,'Testar o BAIXAR VIDEOS',()=>testarBv(L,log));mudarEstado(L,e=>{e.testes.bv=E.testes.bv})
  if(!E.testes.bv.ok)throw Error('Os testes do BAIXAR VIDEOS falharam: '+E.testes.bv.resumo)
  if(!feito('Instalador da versão total')){log('\n— Gerando o instalador\n');exigir(await ps(p.join(L.ext,'instalador-unico','GERAR_INSTALADOR.ps1'),log),'Gerar o instalador do BAIXAR VIDEOS')}
 }
 if(id==='dungeon'){
  let dll=dllMod(L)
  if(!feito('Mod compilado')){log('\n— Compilando o mod\n');dll=await passoCurado(L,log,'Compilar o mod',()=>compilarMod(L,log))}
  if(!feito('Cópia do jogo criada')){log('\n— Criando a cópia do jogo\n');await passoCurado(L,log,'Copiar o jogo',()=>copiarJogo(L,log))}
  if(!feito('Carregador de mods (BepInEx) na cópia')){log('\n— Instalando o BepInEx na cópia\n');await passoCurado(L,log,'Instalar o BepInEx',()=>instalarBep(L,log),L.bepZip)}
  log('\n— Instalando o mod na cópia\n');dll=dll||dllMod(L);await passoCurado(L,log,'Instalar o mod',()=>instalarMod(L,dll,log),dllNoClone(L,dll))
  const s=arena.selo(L.clone,dllNoClone(L,dll))
  if(!(s&&s.ok)){log('\n— Testando na arena\n');await passoCurado(L,log,'Testar na arena',()=>testarNaArena(L,dll,log))}
 }
 ;({casos}=await listar(app));c=casos.find(x=>x.id===id)
 const falta=c.passos.filter(s=>s.estado!=='ok')
 log('\n'+(falta.length?'Falta: '+falta.map(s=>s.titulo).join(', '):'✔ Todos os passos concluídos.')+'\n')
 return c
}
async function decidir(app,id,resp,log=()=>{}){
 const L=locais(app),repos={httrack:L.cis,videohunter:L.bv,dungeon:L.rip}
 if(!repos[id])throw Error('Caso desconhecido')
 if(resp==='nao'){mudarEstado(L,e=>{e.decisoes[id]='nao'});return {ok:true}}
 const r=await rodar(gitExe(),['-C',repos[id],'push','origin','HEAD'],repos[id],log)
 if(r.ok)mudarEstado(L,e=>{delete e.decisoes[id]})
 return {...r,repo:repos[id]}
}
module.exports={listar,revelar,continuar,decidir,noGitHub,locais,BEP_SHA,_interno:{copiarJogo,instalarMod,instalarBep,dllMod,passoCurado}}
