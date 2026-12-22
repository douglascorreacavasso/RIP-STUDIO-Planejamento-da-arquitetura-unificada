'use strict'
/* RIP · MESAS — testa o programa RODANDO, sempre numa cópia temporária e escondida (só com a permissão da pessoa).
   Página: janela invisível sem internet, cada botão clicado uma vez. Python: ver rodar.py. C#: só compila. */
const fs=require('fs'),p=require('path'),os=require('os'),{pathToFileURL,fileURLToPath}=require('url'),V=require('./provas.cjs'),T=require('./texto.cjs')
function copia(P,{maxMB=250}={}){
 const dir=fs.realpathSync(fs.mkdtempSync(p.join(os.tmpdir(),'rip-mesa-')));let n=0
 for(const f of P.todos){if(P.arquivos.has(f))continue;try{const a=p.join(P.raiz,f),t=fs.statSync(a).size;if((n+=t)>maxMB*1e6)break;fs.mkdirSync(p.dirname(p.join(dir,f)),{recursive:true});fs.copyFileSync(a,p.join(dir,f))}catch{}}
 gravar(dir,P);return dir
}
function gravar(dir,P,anterior){for(const [f,s] of P.arquivos)if(!anterior||anterior.arquivos.get(f)!==s){fs.mkdirSync(p.dirname(p.join(dir,f)),{recursive:true});fs.writeFileSync(p.join(dir,f),s)}
 if(anterior)for(const f of anterior.arquivos.keys())if(!P.arquivos.has(f))require('../pastas.cjs').apagar(p.join(dir,f))}
const limpar=dir=>{try{if(p.basename(dir).startsWith('rip-mesa-'))require('../pastas.cjs').apagar(dir)}catch{}}
/* que programa é este? */
function tipo(P){
 const tem=n=>P.arquivos.has(n),pk=(()=>{try{return JSON.parse(P.arquivos.get('package.json'))}catch{return null}})(),nomes=[...P.arquivos.keys()]
 const paginas=nomes.filter(n=>V.lingua(n)==='html').sort((a,b)=>(/(^|\/)index\.html?$/i.test(b)-/(^|\/)index\.html?$/i.test(a))||a.split('/').length-b.split('/').length||a.length-b.length)
 const electron=!!(pk&&{...pk.dependencies,...pk.devDependencies}.electron)||nomes.some(n=>/\.c?js$/.test(n)&&/require\(['"]electron['"]\)/.test(P.arquivos.get(n)))
 const extensao=tem('manifest.json')&&/"manifest_version"/.test(P.arquivos.get('manifest.json'))
 const py=nomes.filter(n=>V.lingua(n)==='py'),pyMain=py.filter(n=>/__name__\s*==\s*['"]__main__['"]|\.mainloop\(/.test(P.arquivos.get(n))).sort((a,b)=>a.split('/').length-b.split('/').length||(/main|app/.test(b)-/main|app/.test(a)))[0]||(py.length===1?py[0]:null)
 const cs=nomes.filter(n=>V.lingua(n)==='cs')
 const forma=electron?'electron':extensao?'extensao':pyMain||py.length&&!paginas.length?'python':cs.length&&!paginas.length?'csharp':paginas.length?'web':nomes.some(n=>/\.c?js$/.test(n))?'node':'outro'
 return {forma,paginas,pyMain,cs,rotulo:{electron:'Programa de janela (Electron)',extensao:'Extensão de navegador',python:'Programa Python',csharp:'Programa C#',web:'Página ou jogo web',node:'Programa Node.js',outro:'Pasta de arquivos'}[forma]}
}
/* ---- página numa janela invisível ---- */
async function pagina(dir,html,{cliques=true,foto=false,depois=null,ms=15000}={}){
 const {BrowserWindow,session}=require('electron'),ses=session.fromPartition('mesa-'+Date.now()+Math.random())
 const base=pathToFileURL(dir+p.sep).href
 ses.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!(d.url.startsWith(base)||/^(data|blob|devtools|about):/.test(d.url))}))
 ses.setPermissionRequestHandler((w,x,cb)=>cb(false));ses.on('will-download',e=>e.preventDefault())
 const win=new BrowserWindow({show:false,width:1200,height:800,skipTaskbar:true,webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,backgroundThrottling:false,offscreen:true}})
 const w=win.webContents,erros=[],d=w.debugger;let img=null,extra=null,botoes=0,travou=false
 w.setWindowOpenHandler(()=>({action:'deny'}));w.setAudioMuted(true);w.on('will-navigate',e=>e.preventDefault());w.on('will-prevent-unload',e=>e.preventDefault())
 const relogio=setTimeout(()=>{travou=true;try{w.forcefullyCrashRenderer()}catch{}},ms),pausa=t=>new Promise(r=>setTimeout(r,t))
 const local=u=>{try{return p.relative(dir,fileURLToPath(u.split(/[?#]/)[0])).split(p.sep).join('/')}catch{return ''}}
 try{
  await Promise.race([w.loadURL('about:blank').catch(()=>{}),pausa(4000)]);d.attach('1.3')
  d.on('message',(e,m,x)=>{
   if(m==='Runtime.exceptionThrown'){const t=x.exceptionDetails,ex=t.exception,q=t.stackTrace?.callFrames?.find(f=>f.url.startsWith(base)),msg=String(ex?.description||t.text).split('\n')[0];erros.push({msg,arquivo:local(q?.url||t.url||''),linha:(q?.lineNumber??t.lineNumber)+1,col:q?.columnNumber??t.columnNumber})}
   if(m==='Page.javascriptDialogOpening')d.sendCommand('Page.handleJavaScriptDialog',{accept:false}).catch(()=>{})
  })
  const cmd=(c,x,t=5000)=>Promise.race([d.sendCommand(c,x),pausa(t).then(()=>null)])
  await cmd('Runtime.enable');await cmd('Page.enable')
  await Promise.race([win.loadFile(p.join(dir,html)).catch(()=>{}),pausa(ms-2000)]);await pausa(500)
  const ev=async c=>{const r=await Promise.race([d.sendCommand('Runtime.evaluate',{expression:c,awaitPromise:true,returnByValue:true}),pausa(6000).then(()=>null)]);return r?.result?.value}
  if(foto)img=(await Promise.race([d.sendCommand('Page.captureScreenshot',{format:'png'}),pausa(5000)]))?.data||null
  if(cliques&&!travou)botoes=await ev(`(async()=>{const L=[...document.querySelectorAll('button,[onclick],input[type=button],input[type=submit],[role=button],[role=tab],summary,a[href^="#"]')].slice(0,60);let n=0;for(const x of L){if(!x.isConnected||x.disabled)continue;try{x.click();n++}catch(e){setTimeout(()=>{throw e})}await new Promise(r=>setTimeout(r,12))}return n})()`)||0
  await pausa(200)
  if(depois&&!travou)extra=await ev(depois)
  if(foto==='fim')img=(await Promise.race([d.sendCommand('Page.captureScreenshot',{format:'png'}),pausa(5000)]))?.data||img
 }catch(e){if(!travou)erros.push({msg:'O teste da página parou: '+e.message,arquivo:html,linha:1,col:0,fraco:true})}
 finally{clearTimeout(relogio);try{win.destroy()}catch{}}
 if(travou)erros.push({msg:'a página travou (não respondeu em '+Math.round(ms/1000)+' s)',arquivo:html,linha:1,col:0,fraco:true})
 const vistos=new Set();return {erros:erros.filter(e=>{const k=e.msg+e.arquivo+e.linha;return vistos.has(k)?false:vistos.add(k)}),foto:img,botoes,extra}
}
/* transforma um erro de execução em erro com conserto possível */
function traduzirWeb(x,P,html){
 const f=P.arquivos.has(x.arquivo)?x.arquivo:html,s=P.arquivos.get(f)||'',pos=T.posDe(s,x.linha,x.col||0),e={arquivo:f,linha:x.linha,pos,lingua:V.lingua(f)==='html'?'html':'js',msg:x.msg.replace(/^Uncaught (\(in promise\) )?/,''),execucao:true,tipo:'execucao'};let m
 const nomes=()=>{const d=new Set(V.GLOBAIS);for(const [n,t] of P.arquivos)if(V.lingua(n)==='js')try{V.nomesJS(V.lerJS(t)).decl.forEach(k=>d.add(k.replace(/^=/,'')))}catch{};for(const b of V.embutidos(P.arquivos.get(html)||''))try{V.nomesJS(V.lerJS(b.texto)).decl.forEach(k=>d.add(k.replace(/^=/,'')))}catch{};return d}
 const h=P.arquivos.get(html)||'',tags=[...h.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/script>/gi)]
 if((m=/([\w$]+) is not defined/.exec(x.msg))){
  const nome=m[1];e.nome=nome
  const dono=[...P.arquivos].find(([n,t])=>V.lingua(n)==='js'&&new RegExp('(?:function|class|const|let|var)\\s+'+nome.replace(/\$/g,'\\$')+'\\b').test(t))
  if(dono){
   const dir=p.posix.dirname(html),rel=p.posix.relative(dir==='.'?'':dir,dono[0]),ja=tags.find(t=>t[1].replace(/^\.\//,'')===rel),ini=tags[0]?tags[0].index:h.search(/<script\b/i)
   if(ini>=0){e.tipo='script-cedo';e.arquivo=html;e.consertos=ja?(ja.index===ini?[]:[{edicoes:[{ini,fim:ini,novo:ja[0]+'\n'},{ini:ja.index,fim:ja.index+ja[0].length,novo:''}],estrategia:'ordem-script',nota:'"'+rel+'" precisava carregar antes'}]):[{edicoes:[{ini,fim:ini,novo:'<script src="'+rel+'"></script>\n'}],estrategia:'falta-script',nota:'faltava carregar "'+rel+'" na página'}];return e}
  }
  e.tipo='nome';e.perto=T.parecidos(nome,nomes());return e
 }
 if((m=/\.([\w$]+) is not a function/.exec(x.msg))){const props=new Set(V.MEMBROS);for(const [n,t] of P.arquivos)if(V.lingua(n)==='js')try{V.nomesJS(V.lerJS(t)).props.forEach(k=>typeof k==='string'&&props.add(k.replace(/^=/,'')))}catch{};e.tipo='membro';e.nome=m[1];props.delete(m[1]);e.perto=T.parecidos(m[1],props);if(e.perto.length)return e;e.tipo='execucao'}
 if(/of null|null \(/.test(x.msg)){const t=tags.find(t=>!/\bdefer\b|\basync\b|type\s*=\s*["']module/i.test(t[0])&&t.index<h.search(/<\/body|$(?![\s\S])/i));if(t){const i=t.index+7;e.tipo='script-cedo';e.arquivo=html;e.consertos=[{edicoes:[{ini:i,fim:i,novo:' defer'}],estrategia:'esperar-pagina',nota:'o script rodava antes da página existir; agora espera (defer)'}]}}
 return e
}
/* ---- Python ---- */
async function python(dir,arq,ms=9000){
 const y=await V.python();if(!y)return null
 const r=await V.rodar(y.exe,[...y.args,'-c',fs.readFileSync(p.join(__dirname,'rodar.py'),'utf8'),arq,String(ms/1000)],{cwd:dir,ms:ms+8000,env:{...process.env,PYTHONIOENCODING:'utf-8',PYTHONDONTWRITEBYTECODE:'1',NO_PROXY:'*'}})
 const i=r.saida.lastIndexOf('@@RIP@@');if(i<0)return {erros:[{classe:'Falha',msg:(r.erros||r.erro?.message||'o programa fechou sozinho').slice(-300),linha:0,arquivo:arq,perto:[]}],saida:r.saida}
 return {...JSON.parse(r.saida.slice(i+7)),saida:r.saida.slice(0,i)}
}
function traduzirPy(x,P,arq){
 const f=P.arquivos.has(x.arquivo)?x.arquivo:arq,s=P.arquivos.get(f)||'',ini=T.posDe(s,x.linha||1),l=s.slice(ini).split('\n')[0],e={arquivo:f,linha:x.linha||1,pos:ini,lingua:'py',msg:x.classe+': '+x.msg,execucao:true,tipo:'execucao'}
 const perto=(x.perto||[]).map(nome=>({nome,d:1}));let m
 if(x.classe==='NameError'&&(m=/name '(\w+)'/.exec(x.msg))){e.tipo='nome';e.nome=m[1];e.perto=perto}
 if(x.classe==='AttributeError'&&(m=/attribute '(\w+)'/.exec(x.msg))&&perto.length){e.tipo='membro';e.nome=m[1];e.perto=perto}
 if(x.classe==='TypeError'&&(m=/unexpected keyword argument '(\w+)'(?:\. Did you mean '(\w+)')?/.exec(x.msg))&&m[2]){e.tipo='membro';e.nome=m[1];e.perto=[{nome:m[2],d:1}]}
 if(x.classe==='KeyError'&&(m=/^'(.+)'$/.exec(x.msg))){const ch=new Set([...s.matchAll(/["']([\w-]+)["']\s*:/g)].map(q=>q[1])),q=T.parecidos(m[1],ch);if(q.length){e.tipo='membro';e.nome=m[1];e.perto=q}}
 if(x.classe==='FileNotFoundError'&&(m=/'([^']+)'/.exec(x.msg))){const b=m[1].replace(/\\/g,'/').split('/').pop(),ext=p.extname(b),q=T.parecidos(b,[...P.todos].filter(n=>p.extname(n)===ext).map(n=>n.split('/').pop())),igual=[...P.todos].find(n=>n.split('/').pop()===b&&n!==m[1]);const i=s.indexOf(b);if(i>=0&&(q.length||igual)){e.tipo='membro';e.nome=b;e.pos=i;e.linha=T.linhaDe(s,i);e.perto=igual?[{nome:igual,d:0}]:q}}
 if(x.classe==='ModuleNotFoundError'){const mod=x.nome||(/'([^']+)'/.exec(x.msg)||[])[1];e.manual='Falta instalar o pacote "'+mod+'" do Python. Abra o Prompt de Comando e rode: py -m pip install '+mod}
 if(e.nome){const c=l.search(new RegExp('\\b'+e.nome.replace(/\W/g,'\\$&')+'\\b'));if(c>=0&&e.tipo!=='execucao'&&x.classe!=='FileNotFoundError')e.pos=ini+c}
 return e
}
/* ---- C# ---- */
function compilador(){if(process.platform!=='win32')return null;const w=process.env.SystemRoot||'C:\\Windows',csc=p.join(w,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),dn=p.join(process.env.ProgramFiles||'C:\\Program Files','dotnet','dotnet.exe');return {csc:fs.existsSync(csc)&&csc,dotnet:fs.existsSync(dn)&&dn}}
async function csharp(P){
 const c=compilador();if(!c)return null
 const proj=[...P.arquivos.keys()].find(n=>/\.csproj$/i.test(n)),moderno=proj&&/Sdk\s*=/.test(P.arquivos.get(proj)),dir=copia(P)
 try{
  let r;if(moderno){if(!c.dotnet)return null;r=await V.rodar(c.dotnet,['build',proj,'-nologo','-v:q','-clp:NoSummary'],{cwd:dir,ms:120000})}
  else{if(!c.csc)return null;const fontes=[...P.arquivos.keys()].filter(n=>V.lingua(n)==='cs'&&!/AssemblyAttributes/.test(n)),exe=fontes.some(n=>/static\s+(?:async\s+)?(?:void|int|Task)\s+Main\s*\(/.test(P.arquivos.get(n)));r=await V.rodar(c.csc,['/nologo','/utf8output','/codepage:65001','/target:'+(exe?'winexe':'library'),'/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/out:rip-teste.bin',...fontes],{cwd:dir,ms:60000})}
  const vistos=new Set(),out=[],ids=new Set();for(const [n,s] of P.arquivos)if(V.lingua(n)==='cs')T.fichas(s).forEach(f=>f.t==='ID'&&ids.add(f.v))
  for(const m of (r.saida+r.erros).matchAll(/^\s*(?:\d+>)?(.+?)\((\d+),(\d+)(?:,\d+,\d+)?\)\s*:\s*error\s+(CS\d+)\s*:\s*(.*?)(?:\s*\[[^\]]*\])?\s*$/gm)){
   let f=m[1].trim().replace(/\\/g,'/');const b=dir.replace(/\\/g,'/')+'/';if(f.toLowerCase().startsWith(b.toLowerCase()))f=f.slice(b.length);const arq=[...P.arquivos.keys()].find(n=>n.toLowerCase()===f.toLowerCase());if(!arq)continue
   const k=arq+m[2]+m[3]+m[4];if(vistos.has(k))continue;vistos.add(k)
   const s=P.arquivos.get(arq),e={arquivo:arq,linha:+m[2],pos:T.posDe(s,+m[2],+m[3]-1),codigo:m[4],msg:m[4]+': '+m[5],tipo:'compilacao'},nome=(/['"“‘]([A-Za-z_]\w*)['"”’](?!.*['"“‘][A-Za-z_]\w*['"”’])/.exec(m[5])||/['"“‘]([A-Za-z_]\w*)/.exec(m[5])||[])[1]
   if(/^CS(10\d\d|15\d\d|1[13]\d\d|1056|8\d\d\d)$/.test(m[4])&&!/CS1061|CS1501|CS1502|CS1503|CS1579/.test(m[4]))e.tipo='sintaxe'
   else if(m[4]==='CS0103'||m[4]==='CS0246'){e.nome=nome;const C=require('./consertos.cjs');if(C.USING[nome]&&!s.includes('using '+C.USING[nome]+';'))e.tipo='using';else{e.tipo='nome';ids.delete(nome);e.perto=T.parecidos(nome,new Set([...ids,...Object.keys(C.USING)]))}}
   else if(m[4]==='CS1061'||m[4]==='CS0117'){const q=[...m[5].matchAll(/['"“‘]([\w.<>]+)['"”’]/g)].map(z=>z[1]);e.nome=s.slice(e.pos).match(/^[A-Za-z_]\w*/)?.[0]||q[1];e.tipo='membro';ids.delete(e.nome);e.perto=T.parecidos(e.nome,new Set([...ids,...MEMB_CS]))}
   out.push(e)
  }
  if(out.some(e=>e.tipo==='sintaxe'))return out.filter(e=>e.tipo==='sintaxe').sort((a,b)=>a.arquivo<b.arquivo?-1:a.arquivo>b.arquivo?1:a.pos-b.pos)
  if(!out.length&&r.code!==0){const m=/error\s+\w+\s*:[^\n]*/.exec(r.saida+r.erros);if(m&&proj)out.push({arquivo:proj,linha:1,pos:0,tipo:'compilacao',msg:m[0].slice(0,200)})}
  return out
 }finally{limpar(dir)}
}
const MEMB_CS='Text Width Height Left Top Location Size Controls Add Remove Clear Count Length Click TextChanged Show ShowDialog Close Hide Enabled Visible BackColor ForeColor Font Dock Anchor Items SelectedIndex SelectedItem Checked Value Maximum Minimum Interval Start Stop Tick ToString Parse TryParse Substring Split Replace Trim ToUpper ToLower Contains StartsWith EndsWith IndexOf WriteLine ReadLine ReadAllText WriteAllText Exists Delete AddRange Insert Sort Where Select ToList ToArray FirstOrDefault Any Sum Max Min OrderBy Format Join IsNullOrEmpty Now AutoSize Padding Margin Icon Image'.split(' ')
module.exports={copia,gravar,limpar,tipo,pagina,traduzirWeb,python,traduzirPy,csharp,compilador}
