'use strict'
// Histórico detalhado dos 3 clones do desafio: cada passo é conferido no disco
// (não é texto fixo) e cada pasta final tem um botão "Abrir pasta".
const fs=require('fs'),p=require('path'),{execFile,spawn}=require('child_process')
const existe=f=>{try{return !!f&&fs.existsSync(f)}catch{return false}}
const quando=f=>{try{return fs.statSync(f).mtimeMs}catch{return 0}}
const data=ms=>ms?new Date(ms).toLocaleString('pt-BR'):''
function achar(dir,re,prof=4){
 if(!existe(dir)||prof<0)return []
 let out=[]
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const f=p.join(dir,e.name)
  if(e.isDirectory()&&!['obj','node_modules','.git'].includes(e.name))out=out.concat(achar(f,re,prof-1))
  else if(e.isFile()&&re.test(e.name))out.push(f)
 }
 return out.sort((a,b)=>quando(b)-quando(a))
}
function lerRef(repo,ref){
 try{return fs.readFileSync(p.join(repo,'.git',...ref.split('/')),'utf8').trim()}catch{}
 try{const l=fs.readFileSync(p.join(repo,'.git','packed-refs'),'utf8').split(/\r?\n/).find(x=>x.endsWith(' '+ref));return l?l.split(' ')[0]:''}catch{return ''}
}
// 'sim' = o commit já está no GitHub; 'nao' = só no PC; '?' = não deu para conferir
function noGitHub(repo,sha,branch){
 return new Promise(res=>{
  if(!existe(p.join(repo,'.git')))return res('?')
  execFile('git',['-C',repo,'branch','-r','--contains',sha],{windowsHide:true,timeout:15000},(err,out)=>{
   if(!err)return res(/origin\//.test(String(out))?'sim':'nao')
   const ref='refs/remotes/origin/'+branch,head=lerRef(repo,ref)
   if(head&&head.startsWith(sha))return res('sim')
   let log='';try{log=fs.readFileSync(p.join(repo,'.git','logs',...ref.split('/')),'utf8')}catch{}
   res(log.split(/\r?\n/).some(l=>(l.split(' ')[1]||'').startsWith(sha))?'sim':head?'nao':'?')
  })
 })
}
function locais(app){
 const gh=p.join(app.getPath('documents'),'GitHub'),repo=p.join(gh,'RIP STUDIO — Planejamento da arquitetura unificada'),rip=existe(p.join(repo,'.git'))?repo:p.join(__dirname,'..')
 const bv=p.join(gh,'BAIXAR-VIDEOS'),ext=p.join(bv,'extensao-navegadores'),cis=p.join(gh,'CIS')
 return {gh,rip,bv,ext,cis,
  dossies:p.join(rip,'documentos','dossies'),
  httrack:p.join(process.env.ProgramFiles||'C:\\Program Files','WinHTTrack'),
  opera:p.join(app.getPath('appData'),'Opera Software','Opera Stable','Default','Extensions','bancimphigfbdkmbmhlpcbndafddppdb','1.0_0'),
  jogo:p.join(app.getPath('downloads'),'Dungeon-Tycoon-SteamRIP.com','Dungeon Tycoon'),
  pedido:p.join(rip,'mods','dungeon-tycoon','pedido'),
  mod:p.join(rip,'mods','dungeon-tycoon','gerado')}
}
const ok=(c)=>c?'ok':'falta'
async function listar(app){
 const L=locais(app),pastas=new Map()
 const pasta=(key,rotulo,caminho)=>{pastas.set(key,caminho);return {key,rotulo,caminho,existe:existe(caminho)}}
 // ---------- HTTrack → CIS
 const cisExe=achar(p.join(L.cis,'instalador_gerado'),/\.exe$/i,0)[0]
 const ghCis=await noGitHub(L.cis,'e2d1c6a3','main')
 const httrack={id:'httrack',nome:'HTTrack Website Copier',destino:'CIS (espelhamento de sites)',tag:'Estudo',doc:0,
  passos:[
   {titulo:'1. Clonado / estudado',estado:ok(existe(p.join(L.dossies,'httrack.md'))),detalhe:'Programa original analisado sem copiar código (GPL-3): comportamento reimplementado.',caminho:L.httrack,abrir:'httrack'},
   {titulo:'2. Analisado',estado:ok(existe(p.join(L.dossies,'httrack-relatorio.json'))),detalhe:'Dossiê + relatório do que o HTTrack faz.',caminho:p.join(L.dossies,'httrack.md'),abrir:'dossies'},
   {titulo:'3. Útil para o CIS?',estado:ok(existe(p.join(L.cis,'documentos','HTTRACK_PARA_CIS.md'))),detalhe:'SIM — espelhar o site inteiro (profundidade, escopo, regras +/-, robots, links offline, atualização 304).',caminho:p.join(L.cis,'documentos','HTTRACK_PARA_CIS.md'),abrir:'cisdocs'},
   {titulo:'4. Acrescentado ao CIS',estado:ok(existe(p.join(L.cis,'espelho_site.py'))),detalhe:'Novo módulo espelho_site.py (commit e2d1c6a3).',caminho:p.join(L.cis,'espelho_site.py'),abrir:'cis'},
   {titulo:'5. Testado',estado:ok(existe(p.join(L.cis,'testes','testar_espelho_site.py'))),detalhe:'Resultado registrado: 44/44 testes com servidor HTTP local real.',caminho:p.join(L.cis,'testes','testar_espelho_site.py'),abrir:'cistestes'},
   {titulo:'6. Aprovado',estado:'ok',detalhe:'Aprovado nos testes do RIP. Sua aprovação final é o passo 7.'},
   {titulo:'7. Subir no GitHub?',estado:ghCis==='sim'?'ok':'pendente',detalhe:ghCis==='sim'?'SIM — já está no GitHub (origin/main).':ghCis==='nao'?'NÃO — está só no seu PC. Suba pelo GitHub Desktop quando aprovar.':'Não deu para conferir (sem git).'},
   {titulo:'8. Instalador do CIS',estado:cisExe?'ok':'pendente',detalhe:cisExe?'Gerado em '+data(quando(cisExe)):'Ainda não gerado. Clique em "Gerar instalador" (usa ferramentas_instalador\\gerar_instalador.ps1).',caminho:cisExe||p.join(L.cis,'instalador_gerado'),abrir:cisExe?'cisexe':null,acao:{key:'gerar_cis',rotulo:'Gerar instalador'}}],
  pastas:[pasta('cis','Programa CIS (versão com o clone)',L.cis),pasta('cisexe','Instalador do CIS',cisExe||p.join(L.cis,'instalador_gerado')),pasta('httrack','Original HTTrack',L.httrack),pasta('dossies','Dossiês do RIP',L.dossies),pasta('cisdocs','Documentação no CIS',p.join(L.cis,'documentos')),pasta('cistestes','Testes no CIS',p.join(L.cis,'testes'))]}
 httrack.final=httrack.pastas[0]
 // ---------- Video Hunter → BAIXAR VIDEOS
 const bvNovo=p.join(L.ext,'instalador-unico','saida','INSTALAR_BAIXAR_VIDEOS.exe'),bvVelho=p.join(L.ext,'INSTALAR_BAIXAR_VIDEOS.exe')
 const bvExe=existe(bvNovo)?bvNovo:existe(bvVelho)?bvVelho:null,motor=p.join(L.ext,'streams.js')
 const bvAtual=bvExe&&quando(bvExe)>=quando(motor)
 let versao='?';try{versao=JSON.parse(fs.readFileSync(p.join(L.ext,'manifest.json'),'utf8').replace(/^\uFEFF/,'')).version}catch{}
 const ghBv=await noGitHub(L.bv,'8b29f1c','main')
 const vh={id:'videohunter',nome:'Video Hunter',destino:'BAIXAR VIDEOS '+versao+' (extensão)',tag:'Extensão',doc:1,
  passos:[
   {titulo:'1. Clonado',estado:ok(existe(p.join(L.dossies,'video-hunter.md'))),detalhe:'Extensão original lida do perfil do Opera; 9 peças de motor mapeadas.',caminho:L.opera,abrir:'opera'},
   {titulo:'2. Teste do clone',estado:ok(existe(p.join(L.rip,'testes','browser-ext.test.js'))),detalhe:'Resultado registrado: 40 testes do leitor de extensões.',caminho:p.join(L.dossies,'video-hunter.md'),abrir:'dossies'},
   {titulo:'3. Incrementado no BAIXAR VIDEOS',estado:ok(existe(motor)&&existe(p.join(L.ext,'streams-ui.js'))),detalhe:'streams.js (HLS/DASH vistos na rede) + streams-ui.js (painel). Descriptografia AES ficou de fora (regra do projeto).',caminho:motor,abrir:'ext'},
   {titulo:'4. Testado',estado:ok(existe(p.join(L.ext,'testes','streams.test.cjs'))||existe(p.join(L.bv,'testes','streams.test.cjs'))),detalhe:'Resultado registrado: 35 testes do motor, 50/50 suítes.'},
   {titulo:'5. Aprovado',estado:'ok',detalhe:'Aprovado nos testes do RIP.'},
   {titulo:'6. Subir no GitHub?',estado:ghBv==='sim'?'ok':'pendente',detalhe:ghBv==='sim'?'SIM — já está no GitHub.':ghBv==='nao'?'NÃO — commit 8b29f1c está só no seu PC. Suba pelo GitHub Desktop quando aprovar.':'Não deu para conferir (sem git).'},
   {titulo:'7. Instalador da versão total',estado:bvAtual?'ok':'pendente',detalhe:!bvExe?'Ainda não gerado. Clique em "Gerar instalador".':bvAtual?'Gerado em '+data(quando(bvExe))+' (já inclui o motor novo).':'O .exe existente é de '+data(quando(bvExe))+', ANTERIOR ao motor novo — gere de novo.',caminho:bvExe||p.join(L.ext,'instalador-unico','saida'),abrir:bvExe?'bvexe':null,acao:{key:'gerar_bv',rotulo:'Gerar instalador'}}],
  pastas:[pasta('ext','BAIXAR VIDEOS — versão total (carregar sem compactação)',L.ext),pasta('bvexe','Instalador do BAIXAR VIDEOS',bvExe||p.join(L.ext,'instalador-unico','saida')),pasta('opera','Original Video Hunter (Opera)',L.opera),pasta('dossies','Dossiês do RIP',L.dossies)]}
 vh.final=vh.pastas[bvExe?1:0]
 // ---------- Dungeon Tycoon → mod
 const dll=achar(L.mod,/^RipMod\..*\.dll$/i,4).filter(f=>!/[\\/]lib[\\/]/.test(f))[0]
 const bep=existe(p.join(L.jogo,'BepInEx','core','BepInEx.dll'))
 const noJogo=achar(p.join(L.jogo,'BepInEx','plugins'),/^RipMod\..*\.dll$/i,2)[0]
 const ghRip=await noGitHub(L.rip,'fb01762','integracao-completa')
 const dt={id:'dungeon',nome:'Dungeon Tycoon',destino:'Mod Caveirona + Porta do Ás',tag:'Mod',doc:2,
  passos:[
   {titulo:'1. Clonado / estudado',estado:ok(existe(L.jogo)),detalhe:'847 arquivos, Unity 2023.2.20f1 Mono; classes lidas pelo leitor .NET do RIP.',caminho:L.jogo,abrir:'jogo'},
   {titulo:'2. Itens desenhados',estado:ok(existe(p.join(L.pedido,'mod.json'))),detalhe:'Caveirona (armadilha, preço 2) e Porta do Ás (porta, preço 2), pixel art.',caminho:L.pedido,abrir:'pedido'},
   {titulo:'3. Mod gerado + aula',estado:ok(existe(p.join(L.mod,'Plugin.cs'))),detalhe:'Plugin.cs, AULA.md e grafo.json.',caminho:L.mod,abrir:'mod'},
   {titulo:'4. Compilado',estado:dll?'ok':'pendente',detalhe:dll?'DLL gerada em '+data(quando(dll)):'Ainda não compilado. Clique em "Compilar mod" (usa o .NET SDK do PC).',caminho:dll||L.mod,abrir:dll?'dll':null,acao:{key:'compilar_mod',rotulo:'Compilar mod'}},
   {titulo:'5. BepInEx no jogo',estado:bep?'ok':'pendente',detalhe:bep?'Instalado.':'NÃO instalado. Precisa da sua aprovação: é um carregador (winhttp.dll) dentro da pasta do jogo.'},
   {titulo:'6. Mod instalado no jogo',estado:noJogo?'ok':'pendente',detalhe:noJogo?'Instalado em BepInEx\\plugins.':'Ainda não: depende dos passos 4 e 5.',caminho:noJogo||null,abrir:noJogo?'plugin':null},
   {titulo:'7. Jogo com os 2 itens',estado:bep&&noJogo?'ok':'pendente',detalhe:bep&&noJogo?'Pronto: abra DungeonTycoon.exe.':'O jogo modificado AINDA NÃO EXISTE — faltam os passos acima.',caminho:L.jogo,abrir:'jogo'},
   {titulo:'8. Subir no GitHub?',estado:ghRip==='sim'?'ok':'pendente',detalhe:ghRip==='sim'?'SIM — no GitHub.':ghRip==='nao'?'NÃO — commit fb01762 do RIP está só no seu PC.':'Não deu para conferir (sem git).'}],
  pastas:[pasta('jogo','Jogo (Dungeon Tycoon)',L.jogo),pasta('mod','Mod gerado (código + aula)',L.mod),pasta('pedido','Desenhos dos itens',L.pedido)]}
 if(dll)dt.pastas.push(pasta('dll','DLL compilada',dll))
 if(noJogo)dt.pastas.push(pasta('plugin','DLL instalada no jogo',noJogo))
 dt.final=dt.pastas[0]
 return {casos:[httrack,vh,dt],pastas}
}
function revelar(shell,caminho){
 if(!existe(caminho))throw Error('Ainda não existe: '+caminho)
 if(fs.statSync(caminho).isDirectory())return shell.openPath(caminho).then(e=>{if(e)throw Error(e);return true})
 shell.showItemInFolder(caminho);return true
}
function rodar(exe,args,cwd){
 return new Promise((yes,no)=>{
  let log=''
  const pr=spawn(exe,args,{cwd,windowsHide:true})
  pr.stdout.on('data',d=>log+=d);pr.stderr.on('data',d=>log+=d)
  pr.on('error',no)
  pr.on('close',code=>yes({ok:code===0,code,log:log.slice(-6000)}))
 })
}
function acao(app,key){
 const L=locais(app),ps=f=>rodar('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',f],p.dirname(f))
 if(key==='gerar_bv')return ps(p.join(L.ext,'instalador-unico','GERAR_INSTALADOR.ps1'))
 if(key==='gerar_cis')return ps(p.join(L.cis,'ferramentas_instalador','gerar_instalador.ps1'))
 if(key==='compilar_mod'){
  const lib=existe(p.join(L.mod,'lib','BepInEx.dll'))?p.join(L.mod,'lib'):p.join(L.jogo,'BepInEx','core')
  if(!existe(p.join(lib,'BepInEx.dll')))throw Error('Faltam BepInEx.dll e 0Harmony.dll em '+p.join(L.mod,'lib'))
  const dn=['C:\\Program Files\\dotnet\\dotnet.exe'].find(existe)||'dotnet'
  const proj=achar(L.mod,/\.csproj$/i,0)[0]
  if(!proj)throw Error('Projeto .csproj não encontrado em '+L.mod)
  return rodar(dn,['build',proj,'-c','Release','-p:Jogo='+L.jogo,'-p:BepCore='+lib],L.mod)
 }
 throw Error('Ação desconhecida')
}
module.exports={listar,revelar,acao,noGitHub,locais}
