'use strict'
const {perguntar}=require('./dialogo-ipc.cjs')
const {ipcMain,dialog,app,shell,Menu}=require('electron'),fs=require('fs'),p=require('path'),o=require('./oficina.cjs'),photo=require('./foto.cjs'),{spawn}=require('child_process')
const study=require("./estudo.cjs"),casos=require("./casos.cjs")
module.exports=win=>{
 const trailReviewed=new Map();
 const logoSessions=new Map(),sessions=new Map(),events=p.join(app.getPath('userData'),'oficina.json')
 const lab=require('./lab9.cjs'),scores=new Map(),config9=p.join(app.getPath('userData'),'modulos9.json')
 const active=fs.existsSync(config9)?JSON.parse(fs.readFileSync(config9,'utf8')):{}
 let service=null
 const vault8=p.join(app.getPath('userData'),'biblioteca8.json')
 const index8=require('./biblioteca.cjs')
 const load8=()=>fs.existsSync(vault8)?JSON.parse(fs.readFileSync(vault8,'utf8')):[]
 function persist8(items){const tmp=vault8+'.tmp';fs.writeFileSync(tmp,JSON.stringify(items));fs.renameSync(tmp,vault8)}
 function gather8(root,map){
  const items=index8.catalog(root,map)
  persist8([...items,...load8().filter(x=>x.root!==root)].slice(0,4000))
  return items
 }

 function history(){return fs.existsSync(events)?JSON.parse(fs.readFileSync(events,'utf8')):[]}
 function record(root,op){fs.writeFileSync(events,JSON.stringify([{root,op,at:Date.now()},...history()].slice(0,200)))}
 const choose=async title=>(await dialog.showOpenDialog(win,{title,properties:['openDirectory','createDirectory']})).filePaths[0]
 const target=async name=>(await dialog.showSaveDialog(win,{title:'Escolha o nome da NOVA pasta',defaultPath:name,buttonLabel:'Criar pasta'})).filePath
 const open=(root,op)=>{const list=o.list(root),id=require('crypto').randomUUID();sessions.set(id,{root,undo:[]});try{gather8(root,study.inspect(root))}catch{}record(root,op);return {root,list,id}}
 ipcMain.handle('rip:mesa',async(e,key,d={})=>{
 if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame||!e.senderFrame.url.startsWith('file:'))throw Error('Origem inválida')
 if(key==='min')return win.minimize()
 if(key==='max')return win.isMaximized()?win.unmaximize():win.maximize()
 if(key==='close')return win.close()
 if(key==='menu'){
 const menus={File:[['Abrir pasta','programar'],['Réplica','replicar'],['Histórico','history'],{role:'close'}],Editar:[{role:'undo'},{role:'redo'},{role:'cut'},{role:'copy'},{role:'paste'}],View:[['Foto','foto'],['Logotipo','logo'],['Grafo','learning-graph'],{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'}],Windows:[{role:'minimize'},{role:'togglefullscreen'}],Help:[['Ajuda','ajuda'],['Perguntas','perguntas']]}
 Menu.buildFromTemplate(menus[d.name].map(x=>Array.isArray(x)?{label:x[0],click:()=>win.webContents.send('rip:tela',x[1])}:x)).popup({window:win});return
 }
 const logo=require('./project-icon.cjs')
 if(key==='destinations'){
 const roots=[...new Set([...sessions.values()].map(x=>x.root).reverse().concat(history().map(x=>x.root)))]
 return roots.filter(r=>typeof r==='string'&&p.isAbsolute(r)&&fs.existsSync(r)&&fs.statSync(r).isDirectory()).map(root=>({key:o.hash(root),root}))
 }
 if(key==='selectLogo'){
 const root=[...sessions.values(),...history()].find(a=>o.hash(a.root)===d.key)?.root
 if(!root)throw Error('Selecione um projeto local válido')
 const data=logo.load(root),id=require('crypto').randomUUID()
 logoSessions.set(id,{root,version:data.version})
 return {id,root,...data}
 }
 if(key==='integrateLogo'){
 const a=logoSessions.get(d.id)
 if(!a)throw Error('Escolha o projeto')
 if((await perguntar(win,{type:'question',buttons:['Cancelar','Integrar'],defaultId:0,cancelId:0,message:'Integrar o logotipo ao projeto?',detail:a.root+'\n\nO RIP salvará PNG e ICO com backup e atualizará a imagem reconhecida. Recompile para atualizar o executável.'})).response!==1)return
 const result=logo.apply(a.root,d.img,a.version)
 a.version=result.version;record(a.root,'Logotipo integrado')
 return result
 }

 if(key==='resume'){
 const match=history().find(a=>a.root===d.root)
 if(!match)throw Error('Projeto não encontrado')
 return open(fs.realpathSync(match.root),'Projeto reaberto')
 }
 if(key==='revealRoot'){
  if(!history().some(x=>x.root===d.root)||!fs.statSync(d.root).isDirectory())throw Error('Pasta indisponível')
  const err=await shell.openPath(d.root);if(err)throw Error(err);return true
 }
 const base=p.join(app.getPath('documents'),'GitHub')
 const library=()=>fs.existsSync(base)?fs.readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory()&&!e.isSymbolicLink()&&!e.name.startsWith('.')).map(e=>e.name):[]
 if(key==='acervo'){
  if(!fs.existsSync(vault8))gather8(__dirname,{files:['interface/mesas.css','interface/mesas.js','biblioteca.cjs','oficina.cjs']})
  return load8()
 }
 if(key==='forget8'){persist8(load8().filter(x=>x.id!==d.token));return true}
 if(key==='origem8'){
  const item=load8().find(x=>x.id===d.token)
  if(!item)throw Error('Origem não encontrada')
  const id=require('crypto').randomUUID()
  sessions.set(id,{root:item.root,readOnly:true,map:{files:[item.file]}})
  const file8=o.resolve(item.root,item.file)
  if(fs.statSync(file8).size>18000000)throw Error('Arquivo acima do limite de leitura')
  const data=fs.readFileSync(file8,'utf8').split(/\r?\n/).slice(item.line-1,item.line+4).map(x=>x.slice(0,300))
  return {id,data}
 }
 if(key==='index8'){
  const root=await choose('Estudar uma pasta de fontes ou extensão descompactada')
  if(!root)return
  return gather8(root,study.inspect(root)).length
 }
 if(key==='export8'){
  const files=index8.generate(d.target,d.items)
  const dir=await target('RIP-'+d.target);if(!dir)return
  fs.mkdirSync(dir)
  for(const [name,source] of Object.entries(files))fs.writeFileSync(p.join(dir,name),source,{flag:'wx'})
  record(dir,'Exportação • '+d.target);return dir
 }
 if(key==='modules9')return Object.entries(lab.modules).map(([key,m])=>({key,title:m.title,io:m.io,a:lab.code(key,'a'),b:lab.code(key,'b'),active:active[key]||'a'}))
 if(key==='duel9'){
  const r=lab.compare(d.key,d.count);scores.set(d.key,r);return r
 }
 if(key==='promote9'){
  lab.code(d.key,d.version)
  if(d.version==='b'&&!scores.get(d.key)?.canPromote)throw Error('Execute um duelo com ganho e sem divergências.')
  active[d.key]=d.version;fs.writeFileSync(config9,JSON.stringify(active));return true
 }
 if(key==='use9'){
  const v=active[d.key]||'a',src=lab.code(d.key,v),root=await choose('Escolha o projeto que receberá um novo módulo JavaScript')
  if(!root)return
  const path=o.resolve(root,'rip-'+d.key+'-'+v+'.mjs')
  fs.writeFileSync(path,src,{flag:'wx'});return path
 }
 if(key==='workflow9')return lab.workflow(d.graph)
 if(key==='vsix9'){
  const a=(await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Extensão VS Code',extensions:['vsix']}]})).filePaths[0]
  if(!a)return
  const dest=await target('Fontes-VSCode')
  if(!dest)return
  await lab.vsix(a,dest)
  return {...open(dest,'VSIX • fontes'),profile:study.inspect(dest)}
 }

 if(key==='n8n8'){
  const url='http://127.0.0.1:5678'
  if(d.action==='docs')return shell.openExternal('https://docs.n8n.io/hosting/installation/npm/')
  if(d.action==='connect'){
   const res=await fetch(url+'/healthz',{redirect:'error',signal:AbortSignal.timeout(3000)})
   if(!res.ok)throw Error('Serviço local indisponível')
   await shell.openExternal(url);return 'Serviço local aberto na porta 5678.'
  }
  const bin=p.join(process.env.ProgramFiles,'nodejs','node.exe')
  const cli=p.join(p.dirname(bin),'node_modules','npm','bin','npm-cli.js')
  const dir=p.join(app.getPath('userData'),'n8n-local'),entry=p.join(dir,'node_modules','n8n','bin','n8n')
  if(d.action==='check')return 'Node/npm '+(fs.existsSync(bin)&&fs.existsSync(cli)?'detectados':'ausentes')+' • n8n '+(fs.existsSync(entry)?'instalado':'ausente')+' • processo RIP '+(service?'iniciado':'parado')
  if(d.action==='stop'||d.action==='restart'){
   const old=service
   if(old)await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('Tempo esgotado ao parar')),5000);old.once('exit',()=>{clearTimeout(timer);ok()});old.kill()})
   if(d.action==='stop')return old?'Processo encerrado.':'Nenhum serviço iniciado pelo RIP.'
  }
  if(service)throw Error('Pare a instância atual primeiro.')
  if(!fs.existsSync(bin)||!fs.existsSync(cli))throw Error('Instale Node.js com npm em Arquivos de Programas.')
  if(d.action==='install'){
   if((await perguntar(win,{type:'question',buttons:['Cancelar','Instalar'],message:'Instalar n8n com npm para este perfil do RIP?',detail:dir+' • Requer internet e executa a instalação dos pacotes do n8n.'})).response!==1)return 'Cancelado'
   fs.mkdirSync(dir,{recursive:true})
   await new Promise((ok,no)=>{const child=spawn(bin,[cli,'install','--prefix',dir,'--no-audit','--no-fund','n8n'],{windowsHide:true,cwd:dir,stdio:'ignore',timeout:600000});child.once('error',no);child.once('exit',code=>code===0?ok():no(Error('Falha do npm. Confira a rede e a versão do Node.')))})
   return 'Instalado. Clique em Iniciar.'
  }
  if(['start','restart'].includes(d.action)){
   if(!fs.existsSync(entry))throw Error('Instale o n8n local primeiro.')
   const child=spawn(bin,[entry,'start'],{windowsHide:true,cwd:dir,env:{...process.env,N8N_LISTEN_ADDRESS:'127.0.0.1',N8N_PORT:'5678'},stdio:'ignore'})
   service=child
   const clear=()=>{if(service===child)service=null}
   child.once('exit',clear);child.once('error',clear)
   await new Promise((ok,no)=>{child.once('spawn',ok);child.once('error',no)})
   win.once('closed',()=>child.kill());return 'Inicialização solicitada. Use Conectar para verificar.'
  }
 }

 if(key==='meta8'){
  if(!history().some(x=>x.root===d.root)||!fs.statSync(d.root).isDirectory())return
  const files=fs.readdirSync(d.root).slice(0,2000)
  const lang=files.map(f=>({'.cs':'C#','.vb':'VB','.py':'Python','.js':'JS','.html':'HTML','.ts':'TS','.java':'Java'})[p.extname(f).toLowerCase()]).find(Boolean)
  return {lang:lang||'—',git:files.includes('.git'),count:1+Number(!!lang)+Number(files.some(f=>/\.exe$/i.test(f)))}
 }
 if(key==='library7')return library()
 if(key==='study7'){
  const root=d.project?(library().includes(d.project)?p.join(base,d.project):null):d.session?sessions.get(d.session)?.root:await choose('Escolha o programa para estudar')
  if(!root)return
  const map=study.inspect(root),id=require('crypto').randomUUID()
  sessions.set(id,{root,map,readOnly:true});gather8(root,map)
  return {root,id,...map}
 }
 if(key==='aulaviva7'){const s=sessions.get(d.id);if(!s?.readOnly)throw Error('Abra o projeto na aula');return require('./aula-viva.cjs').liberar(d.id,s.root)}
 if(key==='trilhas10'||key==='trilha-feedback10'){
  const expected=require("node:url").pathToFileURL(p.join(__dirname,"interface/app.html")).href
  if(e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem da trilha não autorizada")
  const s=sessions.get(d.id);if(!s?.readOnly)throw Error("Abra o projeto na aula")
  const sys=require("./trilha-sessao.cjs")
  if(key==='trilhas10'){
   const r=sys.scan(s.root,s.map.files,d.name,d.control,d.graph)
   trailReviewed.set(d.id,new Map(r.candidates.map(c=>[c.reviewId,c])))
   while(trailReviewed.size>12)trailReviewed.delete(trailReviewed.keys().next().value)
   return r
  }
  const c=trailReviewed.get(d.id)?.get(d.reviewId)
  if(!c)throw Error("Trilha não está na análise atual")
  const safeProject="mesa"+require("crypto").createHash("sha256").update(s.root.toLowerCase()).digest("hex").slice(0,20)
  return sys.review(d.graph,c,d.decision,safeProject)
 }
 if(key==='docs7'||key==='vscode7'){
  const s=sessions.get(d.id)
  if(!s?.readOnly||!s.map.files.includes(d.name))throw Error('Arquivo fora do projeto')
  if(key==='docs7')return study.documentSet(s.root,s.map,d.name)
  const bin=[process.env.LOCALAPPDATA+'\\Programs',process.env.ProgramFiles].map(dir=>p.join(dir,'Microsoft VS Code','Code.exe')).find(f=>fs.existsSync(f))
  if(!bin)throw Error('VS Code não localizado. Use o comando exibido.')
  const file=o.resolve(s.root,d.name)
  const proc=spawn(bin,['--goto',file+':'+Math.max(1,d.line|0)],{windowsHide:false,stdio:'ignore'})
  return new Promise((yes,no)=>{proc.once('error',no);proc.once('spawn',()=>{proc.unref();yes(true)})})
 }

 if(key==='casos7'){const r=await casos.listar(app);return r.casos}
 if(key==='abrirCaso7'){
  // só abre pastas que o próprio RIP listou nos casos (nunca um caminho vindo da tela)
  const r=await casos.listar(app),alvo=r.pastas.get(String(d.key||''))
  if(!alvo)throw Error('Pasta não registrada')
  return casos.revelar(shell,alvo)
 }
 // BANCADA-IPC-v1: bancada de estresse em processo separado (não trava a janela); progresso em 'rip:bancada'
 if(key==='bancadaAlvos7'){let al={};try{al=require('../testes/fuzz/alvos.cjs')}catch{};return {alvos:['autocura',...Object.entries(al).flatMap(([g,o])=>Object.keys(o).map(k=>'fuzz:'+g+'.'+k))],rodando:!!globalThis.__ripBancada}}
 if(key==='bancada7'){
  if(globalThis.__ripBancada)throw Error('Já tem uma bancada rodando. Pare ela antes.')
  let al={};try{al=require('../testes/fuzz/alvos.cjs')}catch{};const alvo=String(d.alvo||'autocura'),cen=Math.max(100,Math.min(1000000,Math.round(+d.cenarios||50000))),cic=Math.max(1,Math.min(50,Math.round(+d.ciclos||5)))
  let args
  if(alvo==='autocura')args=['autocura']
  else{const m=/^fuzz:(\w+)\.(\w+)$/.exec(alvo);if(!m||!al[m[1]]||typeof al[m[1]][m[2]]!=='function')throw Error('Alvo desconhecido');args=['fuzz',p.join(__dirname,'..','testes','fuzz','alvos.cjs'),m[1]+'.'+m[2],'--aridade',/record|merge/.test(m[2])?'2':'1']}
  const saida=p.join(casos.locais(app).dossies,'bancada-'+alvo.replace(/\W+/g,'-')+'-'+new Date().toISOString().replace(/[:.]/g,'-').slice(0,19))
  args=[p.join(__dirname,'bancada','bancada.cjs'),...args,'--cenarios',String(cen),'--ciclos',String(cic),'--saida',saida]
  if(alvo==='autocura')args.push('--politica',p.join(app.getPath('userData'),'autocura-politica.json'))
  const pr=spawn(process.execPath,args,{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},windowsHide:true});globalThis.__ripBancada=pr
  const env=t=>{if(!win.isDestroyed())win.webContents.send('rip:bancada',t)}
  env({tipo:'inicio',alvo,cenarios:cen,ciclos:cic,saida})
  let buf='';const ler=x=>{buf+=x.toString();const partes=buf.split(/[\r\n]/);buf=partes.pop();for(const l of partes)if(l.trim())env({tipo:'linha',linha:l})}
  pr.stdout.on('data',ler);pr.stderr.on('data',ler)
  pr.on('close',code=>{globalThis.__ripBancada=null;let rel='';try{rel=fs.readFileSync(p.join(saida,'RELATORIO.md'),'utf8')}catch{}env({tipo:'fim',code,saida,relatorio:rel.slice(0,20000)})})
  return {ok:true,saida}
 }
 if(key==="dungeon-rodada75-identificar"||key==="dungeon-rodada75-arena"){
  const expected=require("node:url").pathToFileURL(p.join(__dirname,"interface/app.html")).href
  if(e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem nao autorizada")
  const a=require("./arena.cjs"),appdocs=fs.realpathSync(app.getPath("documents")),dir=p.join(appdocs,"RIP","Clones","Dungeon Tycoon - Caveirona e Porta do As")
  if(fs.realpathSync(dir)!==dir)throw Error("A pasta da copia foi redirecionada")
  const exe=p.join(dir,"DungeonTycoon.exe"),modHome=p.join(dir,"BepInEx","plugins","RipMod")
  if(fs.realpathSync(exe)!==exe||fs.realpathSync(modHome)!==modHome)throw Error("Arquivo fora da copia")
  const mods=fs.readdirSync(modHome).filter(n=>/^RipMod\.dungeon-tycoon-caveira-as\.dll$/i.test(n))
  if(mods.length!==1)throw Error("DLL do mod candidata ausente")
  const dll=p.join(modHome,mods[0]);if(fs.realpathSync(dll)!==dll)throw Error("Mod redirecionado")
  if(key==="dungeon-rodada75-identificar"){
   const old=a.selo(dir,dll)
   return {copia:true,executavel:p.basename(exe),mod:p.basename(dll),historico:old?{ok:old.ok,certas:old.certas,total:old.total}:null,
    pendencias:["Cafeteria: paredes nativas, encaixe interno/externo, portas menores, colisoes e quatro assentos","Cafeteria: recuperacao 2x, comida 5x, janela e iluminacao","Porta do As: revestimento nas duas faces da porta normal","Corredores: especial 50 moedas, sem teto e cinco integraveis","Corneta: 200/500, tres niveis, efeitos temporarios e restauracao","Monstros: 3x, tres geracoes, XP e ouro crescentes; preservar calibracoes antigas como opcoes"]}
  }
  if(globalThis.__ripDungeon75)throw Error("Uma arena da copia ja esta aberta")
  if((await a.abertosDe(dir)).length)throw Error("A copia ja esta em uso; feche manualmente antes de testar")
  if((await perguntar(win,{type:"question",buttons:["Cancelar","Rodar na copia"],defaultId:0,cancelId:0,message:"Rodar nova arena apenas na copia?",detail:"Usa a DLL atual sem instalar nem compilar. Nao valida automaticamente os novos requisitos."})).response!==1)return null
  globalThis.__ripDungeon75=true
  try{const t=await a.rodarArena({clone:dir,exe,dll,rodadaSeparada:true,limite:240000,log:m=>{if(!win.isDestroyed())win.webContents.send("rip:caso-log",m)}})
   return {ok:t.ok,certas:t.certas||0,total:t.total||0,motivo:String(t.motivo||"").slice(0,280),pasta:p.basename(t.pasta),fotos:t.fotos.length}}
  finally{globalThis.__ripDungeon75=false}
 }
 if(key==='bancadaParar7'){const pr=globalThis.__ripBancada;if(pr){pr.kill();globalThis.__ripBancada=null;return true}return false}
 if(key==='bancadaAbrir7'){const dir=casos.locais(app).dossies,alvo=p.resolve(String(d.saida||''));if(!alvo.startsWith(p.join(dir,'bancada-')))throw Error('Pasta fora dos dossiês');return shell.openPath(alvo)}
 if(key==='continuarCaso7'){
  const o={httrack:'testar o espelho no CIS e gerar o instalador do CIS',videohunter:'testar o BAIXAR VIDEOS e gerar o instalador da versão total',dungeon:'compilar o mod, criar uma CÓPIA do jogo em Documentos\\RIP\\Clones, instalar nela o BepInEx e o mod, e testar o mod dentro da arena: o jogo roda SEM abrir janela, com saves isolados, e o RIP confere loja, construção, combate e salvar/carregar (o jogo original não é alterado)'}
  if(!o[d.id])throw Error('Caso desconhecido')
  if((await perguntar(win,{type:'question',buttons:['Cancelar','Continuar'],defaultId:1,cancelId:0,message:'Continuar até terminar?',detail:'O RIP vai '+o[d.id]+'. Só faz os passos que ainda faltam e mostra tudo no registro.'})).response!==1)return null
  return casos.continuar(app,d.id,t=>{if(!win.isDestroyed())win.webContents.send('rip:caso-log',t)})
 }
 if(key==='decidirCaso7'){
  if(!['sim','nao'].includes(d.resp))throw Error('Resposta inválida')
  if(d.resp==='sim'&&(await perguntar(win,{type:'question',buttons:['Cancelar','Subir'],defaultId:1,cancelId:0,message:'Subir para o GitHub?',detail:'O RIP vai rodar "git push origin HEAD" no repositório deste caso.'})).response!==1)return null
  return casos.decidir(app,d.id,d.resp,t=>{if(!win.isDestroyed())win.webContents.send('rip:caso-log',t)})
 }
 if(key==='githubDesktop7'){
  const L=casos.locais(app),repo={httrack:L.cis,videohunter:L.bv,dungeon:L.rip}[d.id]
  if(!repo)throw Error('Caso desconhecido')
  return shell.openExternal('x-github-client://openLocalRepo/'+encodeURIComponent(repo))
 }
 if(key==='history')return history()
 if(key==='doc'){const file=['documentos/dossies/httrack.md','documentos/dossies/video-hunter.md','mods/dungeon-tycoon/gerado/AULA.md'][d.i];return fs.readFileSync(p.join(__dirname,'..',file),'utf8')}
 if(key==='scratch7'){
 const root=p.join(app.getPath('userData'),'Projetos','Meu programa')
 fs.mkdirSync(root,{recursive:true})
 if(!fs.existsSync(o.resolve(root,'Tela.cs')))fs.writeFileSync(o.resolve(root,'Tela.cs'),d.source,{flag:'wx'})
 const list=o.list(root),id=require('crypto').randomUUID()
 sessions.set(id,{root,undo:[]})
 return {root,id,list,last:'Tela.cs'}
 }
 if(key==='open'){let a=await choose('Abrir ou criar projeto');return a&&open(fs.realpathSync(a),'Projeto aberto')}
 if(key==='replica'||key==='video'){
 const a=d.file?(await dialog.showOpenDialog(win,{properties:['openFile']})).filePaths[0]:await choose(key==='video'?'BAIXAR-VIDEOS • selecione extensao-navegadores':'Origem autorizada')
 if(!a)return
 const profile=d.file?{files:[p.basename(a)],screens:[],symbols:[]}:study.inspect(a)
 if(!d.file){
  const records=gather8(a,profile)
  if(d.extension&&!records.some(x=>x.type==='Extensões'))throw Error('Escolha a pasta raiz com manifest.json ou package.json de extensão VS Code.')
 }
 const dest=await target(key==='video'?'BAIXAR-VIDEOS-051':'Replica')
 if(!dest)return
 if(key==='video')require('./transferir.cjs')(a,dest);else o.replicate(a,dest,!!d.extension)
 const result=open(dest,key==='video'?'Video Hunter → BAIXAR-VIDEOS 0.5.1':'Réplica local');return {...result,profile}
 }
 if(key==='scan'){
 const input=photo.png(d.img)
 return new Promise((ok,no)=>{
 const bin=p.join(__dirname,'../vision-bin/observar/observar.exe')
 const folder=fs.mkdtempSync(p.join(app.getPath('temp'),'rip-obs-'))
 const a=p.join(folder,'input.png'),b=p.join(folder,'scan.json')
 fs.writeFileSync(a,input)
 const fd=[fs.openSync(a,'r'),fs.openSync(b,'w')]
 const child=spawn(bin,[],{stdio:[...fd,'ignore'],windowsHide:true,timeout:30000})
 fd.forEach(n=>fs.closeSync(n))
 child.on('error',no)
 child.on('close',()=>{try{ok(JSON.parse(fs.readFileSync(b,'utf8')))}catch{no(Error('Verifique o motor OTA/OCROTA e a dimensão da imagem.'))}finally{fs.rmSync(folder,{recursive:true,force:true})}})
 })
 }
 if(key==='code')return photo.source(d)
 if(key==='build'){let dir=await target('Replica-Visual');if(!dir)return;photo.build(dir,d);return open(dir,'Protótipo compilado')}
 if(key==='logo'){let f=(await dialog.showSaveDialog(win,{defaultPath:'logo.png',filters:[{name:'PNG',extensions:['png']}]})).filePath;if(f&&/\.png$/i.test(f))fs.writeFileSync(f,photo.png(d.img),{flag:'wx'});return f}
 const session=sessions.get(d.id)
 if(!session||session.readOnly)throw Error('Abra uma pasta')
 const {root,undo}=session
 if(key==='compile'){
 const all=o.list(root),vb=all.includes('Replica.vb')&&!all.includes('Replica.cs')
 const files=all.filter(n=>(vb?n==='Replica.vb':/\.cs$/i.test(n))&&!/(^|\/)(bin|obj)\//i.test(n))
 if(!files.length||files.length>100)throw Error('Use de 1 a 100 arquivos C# com um método Main.')
 const out=await target('Programa-Windows');if(!out)return
 if(fs.existsSync(out))throw Error('Escolha uma pasta nova')
 fs.mkdirSync(out)
 const args=files.map((n,i)=>{let f='Fonte'+i+(vb?'.vb':'.cs');fs.writeFileSync(p.join(out,f),'\uFEFF'+o.read(root,n).replace(/^\uFEFF/,''));return f})
 const integrated=logo.load(root)
 if(integrated.name&&fs.existsSync(o.resolve(root,'icone.ico'))){fs.copyFileSync(o.resolve(root,'icone.ico'),p.join(out,'icone.ico'));args.unshift('/win32icon:icone.ico')}
 if(files.length===1&&['Replica.cs','Replica.vb'].includes(files[0])&&fs.existsSync(o.resolve(root,'tela.png'))){fs.copyFileSync(o.resolve(root,'tela.png'),p.join(out,'tela.png'));args.unshift('/resource:tela.png,tela')}
 const log=fs.openSync(p.join(out,'compilacao.txt'),'w')
 try{require('child_process').execFileSync(p.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319',vb?'vbc.exe':'csc.exe'),['/nologo','/target:winexe','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/out:Programa.exe',...args],{cwd:out,stdio:['ignore',log,log],windowsHide:true,timeout:60000})}
 catch{throw Error('Veja '+p.join(out,'compilacao.txt'))}finally{fs.closeSync(log)}
 fs.writeFileSync(p.join(out,'LEIA-ME.md'),'# Compilação RIP • C# WinForms\n'+files.join('\n'))
 record(out,'Compilação C#');return out
 }
 if(key==='read'){let text=o.read(root,d.name);return {text,before:o.hash(text)}}
 if(key==='new'){if(!o.source.test(d.name))throw Error('Use uma extensão de código');const f=o.resolve(root,d.name);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,d.template?'using System;\nusing System.Windows.Forms;\nclass Programa {\n    [STAThread] static void Main() {\n        Application.EnableVisualStyles();\n        var janela = new Form { Text = "Meu programa", Width = 800, Height = 500 };\n        var botao = new Button { Text = "Iniciar", Left = 28, Top = 28 };\n        botao.Click += (s, e) => MessageBox.Show("Olá!");\n        janela.Controls.Add(botao);\n        Application.Run(janela);\n    }\n}\n':'',{flag:'wx'});return o.list(root)}
 if(key==='lint')return o.analyze(d.name,d.text)
 if(key==='plan'){const a=o.plan(root);session.plan=a;return {names:a.files.map(f=>f.name),issues:a.findings.slice(0,500),total:a.findings.length}}
 if(['save','apply','undo'].includes(key)){
 let receipt
 if(key==='undo'){if(!undo.length)throw Error('Sem alterações nesta sessão');receipt=o.undo(root,undo.at(-1));undo.pop()}
 else{
 const changes=key==='save'?[d]:session.plan?.files
 if(!changes?.length)throw Error('Analise o projeto primeiro')
 if(key==='apply'&&(await perguntar(win,{type:'question',buttons:['Cancelar','Melhorar'],message:'Alterar '+changes.length+' arquivos com backup?',detail:changes.slice(0,20).map(f=>f.name).join('\n')})).response!==1)return
 receipt=o.transaction(root,changes);undo.push(receipt)
 if(key==='apply')fs.writeFileSync(p.join(receipt.dir,'analise.json'),JSON.stringify(session.plan.findings,null,2))
 }
 session.plan=null;record(root,({save:'Edição',apply:'Melhoria em lote',undo:'Reversão'})[key]+' • '+receipt.log.length);return receipt
 }
 })
}
