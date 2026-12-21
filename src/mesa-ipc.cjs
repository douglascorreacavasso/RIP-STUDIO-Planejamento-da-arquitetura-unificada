'use strict'
const {ipcMain,dialog,app,shell,Menu}=require('electron'),fs=require('fs'),p=require('path'),o=require('./oficina.cjs'),photo=require('./foto.cjs'),{spawn}=require('child_process')
module.exports=win=>{
 const sessions=new Map(),events=p.join(app.getPath('userData'),'oficina.json')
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
 if(key==='revealRoot'){
 if(typeof d.root!=='string'||!history().some(a=>a.root===d.root)||!p.isAbsolute(d.root)||!fs.statSync(d.root).isDirectory())throw Error('Pasta indisponível')
 const message=await shell.openPath(d.root);if(message)throw Error(message);return true
 }
 if(key==='history')return history()
 if(key==='doc'){const file=['documentos/dossies/httrack.md','documentos/dossies/video-hunter.md','mods/dungeon-tycoon/gerado/AULA.md'][d.i];return fs.readFileSync(p.join(__dirname,'..',file),'utf8')}
 if(key==='open'){let a=await choose('Abrir ou criar projeto');return a&&open(fs.realpathSync(a),'Projeto aberto')}
 if(key==='replica'||key==='video'){
 const a=d.file?(await dialog.showOpenDialog(win,{properties:['openFile']})).filePaths[0]:await choose(key==='video'?'BAIXAR-VIDEOS • selecione extensao-navegadores':'Origem autorizada')
 if(!a)return
 const dest=await target(key==='video'?'BAIXAR-VIDEOS-051':'Replica')
 if(!dest)return
 if(key==='video')require('./transferir.cjs')(a,dest);else o.replicate(a,dest)
 return open(dest,key==='video'?'Video Hunter → BAIXAR-VIDEOS 0.5.1':'Réplica local')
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
 if(!session)throw Error('Abra uma pasta')
 const {root,undo}=session
 if(key==='compile'){
 const files=o.list(root).filter(n=>/\.cs$/i.test(n)&&!/(^|\/)(bin|obj)\//i.test(n))
 if(!files.length||files.length>100)throw Error('Use de 1 a 100 arquivos C# com um método Main.')
 const out=await target('Programa-Windows');if(!out)return
 if(fs.existsSync(out))throw Error('Escolha uma pasta nova')
 fs.mkdirSync(out)
 const args=files.map((n,i)=>{let f='Fonte'+i+'.cs';fs.writeFileSync(p.join(out,f),'\uFEFF'+o.read(root,n).replace(/^\uFEFF/,''));return f})
 const log=fs.openSync(p.join(out,'compilacao.txt'),'w')
 try{require('child_process').execFileSync(p.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/target:winexe','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/out:Programa.exe',...args],{cwd:out,stdio:['ignore',log,log],windowsHide:true,timeout:60000})}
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
