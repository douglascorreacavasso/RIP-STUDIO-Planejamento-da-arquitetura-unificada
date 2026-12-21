'use strict'
const {ipcMain,dialog,app,shell,Menu}=require('electron'),fs=require('fs'),p=require('path'),o=require('./oficina.cjs'),photo=require('./foto.cjs'),{spawn}=require('child_process')
const study=require("./estudo.cjs"),casos=require("./casos.cjs")
module.exports=win=>{
 const logoSessions=new Map(),sessions=new Map(),events=p.join(app.getPath('userData'),'oficina.json')
 function history(){return fs.existsSync(events)?JSON.parse(fs.readFileSync(events,'utf8')):[]}
 function record(root,op){fs.writeFileSync(events,JSON.stringify([{root,op,at:Date.now()},...history()].slice(0,200)))}
 const choose=async title=>(await dialog.showOpenDialog(win,{title,properties:['openDirectory','createDirectory']})).filePaths[0]
 const target=async name=>(await dialog.showSaveDialog(win,{title:'Escolha o nome da NOVA pasta',defaultPath:name,buttonLabel:'Criar pasta'})).filePath
 const open=(root,op)=>{const list=o.list(root),id=require('crypto').randomUUID();sessions.set(id,{root,undo:[]});record(root,op);return {root,list,id}}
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
 if((await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Integrar'],defaultId:0,cancelId:0,message:'Integrar o logotipo ao projeto?',detail:a.root+'\n\nO RIP salvará PNG e ICO com backup e atualizará a imagem reconhecida. Recompile para atualizar o executável.'})).response!==1)return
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
 if(key==='library7')return library()
 if(key==='study7'){
  const root=d.project?(library().includes(d.project)?p.join(base,d.project):null):d.session?sessions.get(d.session)?.root:await choose('Escolha o programa para estudar')
  if(!root)return
  const map=study.inspect(root),id=require('crypto').randomUUID()
  sessions.set(id,{root,map,readOnly:true})
  return {root,id,...map}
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
 if(key==='continuarCaso7'){
  const o={httrack:'testar o espelho no CIS e gerar o instalador do CIS',videohunter:'testar o BAIXAR VIDEOS e gerar o instalador da versão total',dungeon:'compilar o mod, criar uma CÓPIA do jogo em Documentos\\RIP\\Clones, instalar nela o BepInEx e o mod, e abrir a cópia do jogo para conferir se o mod carregou (o jogo original não é alterado)'}
  if(!o[d.id])throw Error('Caso desconhecido')
  if((await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Continuar'],defaultId:1,cancelId:0,message:'Continuar até terminar?',detail:'O RIP vai '+o[d.id]+'. Só faz os passos que ainda faltam e mostra tudo no registro.'})).response!==1)return null
  return casos.continuar(app,d.id,t=>{if(!win.isDestroyed())win.webContents.send('rip:caso-log',t)})
 }
 if(key==='decidirCaso7'){
  if(!['sim','nao'].includes(d.resp))throw Error('Resposta inválida')
  if(d.resp==='sim'&&(await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Subir'],defaultId:1,cancelId:0,message:'Subir para o GitHub?',detail:'O RIP vai rodar "git push origin HEAD" no repositório deste caso.'})).response!==1)return null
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
 const dest=await target(key==='video'?'BAIXAR-VIDEOS-051':'Replica')
 if(!dest)return
 if(key==='video')require('./transferir.cjs')(a,dest);else o.replicate(a,dest)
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
 if(key==='apply'&&(await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Melhorar'],message:'Alterar '+changes.length+' arquivos com backup?',detail:changes.slice(0,20).map(f=>f.name).join('\n')})).response!==1)return
 receipt=o.transaction(root,changes);undo.push(receipt)
 if(key==='apply')fs.writeFileSync(p.join(receipt.dir,'analise.json'),JSON.stringify(session.plan.findings,null,2))
 }
 session.plan=null;record(root,({save:'Edição',apply:'Melhoria em lote',undo:'Reversão'})[key]+' • '+receipt.log.length);return receipt
 }
 })
}
