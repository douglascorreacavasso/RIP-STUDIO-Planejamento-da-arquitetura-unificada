'use strict'
/* RIP · MESAS — as PROVAS que um programa precisa passar, sem executar o código dele:
   sintaxe (JS, JSON, CSS, Python, C#), nomes que não existem, arquivos citados que sumiram, ids trocados na página.
   A execução de verdade (página escondida, script Python) fica em execucao.cjs e só roda com a permissão da pessoa. */
const fs=require('fs'),p=require('path'),{spawn}=require('child_process'),acorn=require('acorn'),T=require('./texto.cjs')
const WEB=JSON.parse(fs.readFileSync(p.join(__dirname,'nomes-web.json'),'utf8')),GLOBAIS=new Set(WEB.globais.filter(x=>!/^(fs|path|os|crypto2|util)$/.test(x))),MEMBROS=new Set(WEB.membros)
const PULAR=/^(?:\..*|node_modules|bower_components|dist|build|out|vendor|vendors|bin|obj|venv|env|__pycache__|site-packages|_to_delete|_terceiros|RIP_arena|BepInEx|credentials.*|secrets?)$/i
const FONTE=/\.(js|cjs|mjs|json|css|html?|py|pyw|cs|webmanifest|ini|bat|cmd|ps1|vb|ts|tsx|jsx|md|txt|csproj)$/i
const lingua=n=>{const e=p.extname(n).toLowerCase();return {'.js':'js','.cjs':'js','.mjs':'js','.json':'json','.webmanifest':'json','.css':'css','.html':'html','.htm':'html','.py':'py','.pyw':'py','.cs':'cs'}[e]||'outro'}
for(const k of 'describe it test expect beforeEach afterEach beforeAll afterAll before after suite jest vi chrome browser define GM_getValue GM_setValue GM_addStyle GM_xmlhttpRequest unsafeWindow jQuery $'.split(' '))GLOBAIS.add(k)
const STD_PY=new Set('os sys re json math random time datetime threading subprocess shutil pathlib collections itertools functools csv sqlite3 socket urllib logging copy struct hashlib base64 tempfile glob queue uuid traceback argparse statistics dataclasses asyncio platform ctypes webbrowser io configparser textwrap'.split(' '))
const NODE_FALTA=new Set('fs path os http https crypto child_process util url assert readline zlib'.split(' '))
const NOME={js:'JavaScript',json:'JSON',css:'CSS',html:'HTML',py:'Python',cs:'C#',outro:'outros'}
/* lê os fontes; guarda também a lista de TODOS os arquivos (imagens, sons…) para conferir referências */
function carregar(raiz,{maxArquivos=2500,maxBytes=25e6}={}){
 const arquivos=new Map(),todos=[],avisos=[];let bytes=0,vistos=0
 const fila=['']
 while(fila.length){
  const d=fila.shift();let itens;try{itens=fs.readdirSync(p.join(raiz,d),{withFileTypes:true})}catch{continue}
  for(const e of itens){
   if(++vistos>40000){avisos.push('Pasta muito grande: conferi os primeiros 40 mil itens.');fila.length=0;break}
   if(e.isSymbolicLink())continue
   const n=d?d+'/'+e.name:e.name
   if(e.isDirectory()){if(!PULAR.test(e.name))fila.push(n);else if(/^(dist|build|vendor|bin|out)$/i.test(e.name))try{for(const x of fs.readdirSync(p.join(raiz,n)))todos.push(n+'/'+x)}catch{};continue}
   if(!e.isFile())continue
   todos.push(n)
   if(!FONTE.test(e.name)||/\.min\.(js|css)$/i.test(e.name)||/^(package-lock|\.eslintrc)/.test(e.name))continue
   let st;try{st=fs.statSync(p.join(raiz,n))}catch{continue}
   if(st.size>2e6||arquivos.size>=maxArquivos||bytes+st.size>maxBytes)continue
   let b;try{b=fs.readFileSync(p.join(raiz,n))}catch{continue}
   const s=b.toString('utf8');if(s.includes('\0')||!b.equals(Buffer.from(s)))continue
   bytes+=st.size;arquivos.set(n,s)
  }
 }
 return {raiz,arquivos,todos:new Set(todos),avisos}
}
function lerJS(s){
 const o={ecmaVersion:'latest',allowHashBang:true,locations:true,allowReturnOutsideFunction:true,allowAwaitOutsideFunction:true};let e1
 s=s.replace(/^\uFEFF/,' ')
 try{return acorn.parse(s,{...o,sourceType:'script'})}catch(e){e1=e}
 try{return acorn.parse(s,{...o,sourceType:'module'})}catch(e){throw (/import|export/.test(e1.message)?e:e1.pos>=e.pos?e1:e)}
}
/* nomes declarados e usados num arquivo JS (sem separar escopos: só interessa o nome que não existe em LUGAR NENHUM) */
function nomesJS(ast){
 const decl=new Set(['arguments','undefined','NaN','Infinity']),usos=[],membros=[],props=new Set(),ids=[],constantes=new Map(),reatrib=[]
 const alvo=n=>{if(!n)return;if(n.type==='Identifier')decl.add(n.name);else if(n.type==='ObjectPattern')n.properties.forEach(x=>alvo(x.value||x.argument));else if(n.type==='ArrayPattern')n.elements.forEach(alvo);else if(n.type==='AssignmentPattern'){alvo(n.left);ver(n.right)}else if(n.type==='RestElement')alvo(n.argument);else ver(n)}
 function ver(n,seguro){
  if(!n||typeof n.type!=='string')return
  switch(n.type){
   case 'Identifier':usos.push({nome:n.name,pos:n.start,linha:n.loc.start.line,seguro});return
   case 'VariableDeclaration':for(const d of n.declarations){alvo(d.id);if(n.kind==='const'&&d.id.type==='Identifier')constantes.set(d.id.name,(constantes.has(d.id.name)?null:{pos:n.start}));else if(d.id.type==='Identifier')constantes.set(d.id.name,null);ver(d.init)}return
   case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':if(n.id)alvo(n.id);n.params.forEach(x=>{alvo(x);const nm=x.name||x.left?.name;if(nm)constantes.set(nm,null)});ver(n.body);return
   case 'ClassDeclaration':case 'ClassExpression':if(n.id)alvo(n.id);ver(n.superClass);n.body.body.forEach(m=>{if(m.key){if(m.computed)ver(m.key);else props.add(m.key.name||m.key.value)}ver(m.value||m.body)});return
   case 'StaticBlock':n.body.forEach(x=>ver(x));return
   case 'ImportDeclaration':n.specifiers.forEach(x=>alvo(x.local));return
   case 'ExportNamedDeclaration':ver(n.declaration);if(!n.source)n.specifiers.forEach(x=>ver(x.local));return
   case 'CatchClause':alvo(n.param);ver(n.body);return
   case 'LabeledStatement':ver(n.body);return
   case 'BreakStatement':case 'ContinueStatement':case 'MetaProperty':return
   case 'ForInStatement':case 'ForOfStatement':if(n.left.type==='VariableDeclaration')ver(n.left);else ver(n.left);ver(n.right);ver(n.body);return
   case 'MemberExpression':ver(n.object);if(n.computed)ver(n.property);else if(n.property.type==='Identifier')membros.push({nome:n.property.name,pos:n.property.start,linha:n.property.loc.start.line,obj:n.object.type==='Identifier'?n.object.name:''});return
   case 'Property':if(n.computed)ver(n.key);else props.add(n.key.name||n.key.value);if(n.shorthand&&n.value.type==='Identifier')usos.push({nome:n.value.name,pos:n.value.start,linha:n.loc.start.line});else ver(n.value);return
   case 'UnaryExpression':ver(n.argument,n.operator==='typeof'||seguro);return
   case 'AssignmentExpression':
    if(n.left.type==='Identifier'){reatrib.push({nome:n.left.name,pos:n.left.start,linha:n.loc.start.line});if(n.operator==='=')decl.add('='+n.left.name);usos.push({nome:n.left.name,pos:n.left.start,linha:n.loc.start.line,escrita:n.operator==='='})}
    else{if(n.left.type==='MemberExpression'&&!n.left.computed)props.add('='+n.left.property.name);if(/Pattern/.test(n.left.type)){}else ver(n.left)}
    ver(n.right);return
   case 'UpdateExpression':if(n.argument.type==='Identifier')reatrib.push({nome:n.argument.name,pos:n.argument.start,linha:n.loc.start.line});ver(n.argument);return
   case 'CallExpression':{
    const a=n.arguments[0],m=n.callee.type==='MemberExpression'&&!n.callee.computed&&n.callee.property.name
    if(a&&a.type==='Literal'&&typeof a.value==='string'){
     if(m==='getElementById')ids.push({id:a.value,pos:a.start+1,linha:a.loc.start.line})
     else if((m==='querySelector'||m==='querySelectorAll')&&/^#[\w-]+$/.test(a.value))ids.push({id:a.value.slice(1),pos:a.start+2,linha:a.loc.start.line})
    }
   }
  }
  for(const k in n){if(k==='loc'||k==='start'||k==='end'||k==='type')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&ver(x));else if(v&&typeof v.type==='string')ver(v)}
 }
 ver(ast)
 return {decl,usos,membros,props,ids,constantes,reatrib}
}
function erroJSON(s){
 try{JSON.parse(s.replace(/^\uFEFF/,''));return null}catch(e){
  let pos=+(/position (\d+)/.exec(e.message)||[])[1];if(!Number.isFinite(pos)){const m=/line (\d+) column (\d+)/.exec(e.message);pos=m?T.posDe(s,+m[1],+m[2]-1):s.length}
  return {tipo:'sintaxe',pos:Math.min(pos,s.length),msg:e.message.replace(/ in JSON at.*/,'')}
 }
}
function erroCSS(s){
 let i=0,pilha=[],n=s.length
 while(i<n){
  const c=s[i]
  if(c==='/'&&s[i+1]==='*'){const f=s.indexOf('*/',i+2);if(f<0)return {tipo:'sintaxe',pos:i,msg:'comentário sem fim'};i=f+2;continue}
  if(c==='"'||c==="'"){let j=i+1;while(j<n&&s[j]!==c&&s[j]!=='\n'){if(s[j]==='\\')j++;j++}if(s[j]!==c)return {tipo:'sintaxe',pos:i,msg:'aspas sem fim'};i=j+1;continue}
  if(c==='{'){
   const ini=Math.max(s.lastIndexOf('}',i-1),s.lastIndexOf('{',i-1),s.lastIndexOf(';',i-1))+1,sel=s.slice(ini,i).replace(/\/\*[\s\S]*?\*\//g,'').trim()
   if(pilha.length&&!pilha.at(-1).at&&!/^[&@.:#>+~*\[]/.test(sel)&&!pilha.at(-1).kf)return {tipo:'sintaxe',pos:i,msg:'faltou fechar o bloco "'+pilha.at(-1).sel.slice(0,40)+'"',abre:pilha.at(-1).pos}
   if(pilha.length&&!pilha.at(-1).at&&/^@media|^[.#][\w-]+\s*$/.test(sel)&&/\n[.#@]/.test(s.slice(ini-1,i)))return {tipo:'sintaxe',pos:i,msg:'faltou fechar o bloco "'+pilha.at(-1).sel.slice(0,40)+'"',abre:pilha.at(-1).pos}
   pilha.push({pos:i,sel,at:/^@(media|supports|layer|container|keyframes|-webkit-keyframes|scope)/.test(sel)})
  }
  if(c==='}'){if(!pilha.length)return {tipo:'sintaxe',pos:i,msg:'chave } sobrando'};pilha.pop()}
  i++
 }
 return pilha.length?{tipo:'sintaxe',pos:n,msg:'faltou fechar o bloco "'+pilha.at(-1).sel.slice(0,40)+'"',abre:pilha.at(-1).pos}:null
}
const erroJS=s=>{try{lerJS(s);return null}catch(e){return {tipo:'sintaxe',pos:Math.min(e.pos??s.length,s.length),msg:String(e.message).replace(/ \(\d+:\d+\)$/,'')}}}
/* ---- processos externos (Python e C#) ---- */
function rodar(exe,args,{entrada,cwd,ms=60000,env}={}){
 return new Promise(res=>{let o='',e='',fim=false,pr;const f=(code,erro)=>{if(fim)return;fim=true;clearTimeout(t);res({code,saida:o,erros:e,erro})}
  try{pr=spawn(exe,args,{cwd,windowsHide:true,env:env||process.env})}catch(x){return res({code:-1,saida:'',erros:'',erro:x})}
  const t=setTimeout(()=>{try{pr.kill()}catch{};f(-2,Error('tempo esgotado'))},ms)
  pr.stdout.on('data',d=>{o+=d;if(o.length>8e6)pr.kill()});pr.stderr.on('data',d=>{if(e.length<2e5)e+=d})
  pr.on('error',x=>f(-1,x));pr.on('close',c=>f(c));pr.stdin.on('error',()=>{});if(entrada!=null)pr.stdin.end(entrada);else pr.stdin.end()})
}
let PY
async function python(){
 if(PY!==undefined)return PY
 const cand=process.platform==='win32'?[['py',['-3']],['python',[]],['python3',[]]]:[['python3',[]],['python',[]]]
 for(const [exe,a] of cand){const r=await rodar(exe,[...a,'-c','import sys;print(sys.version_info[0]*100+sys.version_info[1])'],{ms:15000});if(r.code===0&&+r.saida>=310){PY={exe,args:a};return PY}}
 return PY=null
}
async function conferirPy(lotes){
 const y=await python();if(!y)return null
 // o script vai por -c para funcionar também de dentro do pacote (asar) e com -I para não importar nada da pasta do programa
 const r=await rodar(y.exe,[...y.args,'-I','-c',fs.readFileSync(p.join(__dirname,'conferir.py'),'utf8')],{entrada:JSON.stringify({lotes}),ms:90000,env:{...process.env,PYTHONIOENCODING:'utf-8'}})
 try{return JSON.parse(r.saida)}catch{throw Error('O conferidor de Python não respondeu: '+(r.erros||r.erro||'').toString().slice(0,200))}
}
/* ---- a conferência completa do projeto ---- */
const externo=u=>/^(?:[a-z]+:|\/\/|#|data:|\{|\$|<)/i.test(u)||/[{}$<>]/.test(u)
function conferirHTML(nome,s,P,js){
 const out=[],dir=p.posix.dirname(nome)
 for(const m of s.matchAll(/<(script|link|img|audio|video|source|iframe)\b[^>]*?\b(src|href)\s*=\s*(["'])([^"']*)\3/gi)){
  const u=m[4].split(/[?#]/)[0].trim();if(!u||externo(m[4])||u.startsWith('/'))continue
  if(/^link$/i.test(m[1])&&!/stylesheet|icon|manifest/i.test(m[0]))continue
  let alvo;try{alvo=p.posix.normalize(p.posix.join(dir,decodeURIComponent(u)))}catch{continue}
  if(alvo.startsWith('..')||/(^|\/)(node_modules|vendor|dist|build)\//.test(alvo))continue
  if(!P.todos.has(alvo)&&!fs.existsSync(p.join(P.raiz,alvo)))out.push({tipo:'arquivo',arquivo:nome,pos:m.index+m[0].lastIndexOf(m[4]),tam:u.length,nome:u,alvo,tag:m[1].toLowerCase(),msg:'a página pede "'+u+'", que não existe'})
 }
 for(const m of s.matchAll(/\son[a-z]+\s*=\s*(["'])\s*(?:return\s+)?([A-Za-z_$][\w$]*)\s*\(/gi)){
  const f=m[2];if(GLOBAIS.has(f)||js.decl.has(f)||/^(if|for|while|this)$/.test(f))continue
  if(js.completo)out.push({tipo:'nome',arquivo:nome,pos:m.index+m[0].lastIndexOf(f),nome:f,msg:'o botão chama '+f+'(), que não existe',perto:T.parecidos(f,js.decl)})
 }
 return out
}
/* scripts embutidos no HTML, com a posição deles no arquivo */
function embutidos(s){const out=[];for(const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(/\bsrc\s*=/.test(m[1])||/type\s*=\s*["'](?!module|text\/javascript|application\/javascript)/i.test(m[1])||!m[2].trim())continue;out.push({ini:m.index+m[0].indexOf('>',7+m[1].length)+1,texto:m[2]})}return out}
async function conferir(P,{so,csharp}={}){
 const erros=[],arqs=[...P.arquivos].filter(([n])=>!so||so.has(n)),porLingua={}
 const G={decl:new Set(),props:new Set(),ids:new Set(),completo:true,gravados:new Set(),vezes:new Map(),lidos:new Set(),usos:new Map()},porArq=new Map(),linhaE=(s,e,n,base=0)=>({...e,arquivo:n,pos:e.pos+base,linha:T.linhaDe(s,e.pos+base)})
 // 1) sintaxe e nomes de cada fonte JS (o que a página usa conta para o projeto inteiro)
 for(const [n,s] of P.arquivos){
  const L=lingua(n);porLingua[L]=(porLingua[L]||0)+1
  if(L==='html'){for(const m of s.matchAll(/\bid\s*=\s*["']?([\w-]+)/gi))G.ids.add(m[1]);for(const m of s.matchAll(/\b(?:name)\s*=\s*["']([\w-]+)/gi))G.decl.add(m[1])}
  if(L!=='js'&&L!=='html')continue
  const partes=L==='js'?[{ini:0,texto:s}]:embutidos(s);const lista=[]
  for(const q of partes){
   let a;try{a=lerJS(q.texto)}catch(e){G.completo=false;if(!so||so.has(n))erros.push(linhaE(s,{tipo:'sintaxe',lingua:'js',pos:Math.min(e.pos??q.texto.length,q.texto.length),msg:String(e.message).replace(/ \(\d+:\d+\)$/,''),bloco:q.ini},n,q.ini));continue}
   const x=nomesJS(a);lista.push({q,x});x.decl.forEach(k=>{if(k[0]==='=')G.escrita=(G.escrita||new Set()).add(k.slice(1));else G.decl.add(k)});x.props.forEach(k=>{k=String(k);if(k[0]==='=')G.gravados.add(k.slice(1));else G.props.add(k)});x.membros.forEach(m=>{G.vezes.set(m.nome,(G.vezes.get(m.nome)||0)+1);if(/^(window|globalThis|self|global)$/.test(m.obj))G.lidos.add(m.nome)});x.usos.forEach(u=>G.usos.set(u.nome,(G.usos.get(u.nome)||0)+1))
   for(const m of q.texto.matchAll(/\bid\s*=\s*\\?["'`]?([\w-]+)|\.id\s*=\s*["'`]([\w-]+)|setAttribute\(\s*["']id["']\s*,\s*["'`]([\w-]+)/g))G.ids.add(m[1]||m[2]||m[3])
   if(/\.id\s*=\s*[^"'`\s]|id\s*=\s*\\?["']?\$\{|id=["']?['"]\s*\+/.test(q.texto))G.idsDinamicos=true
   if(/(?:window|globalThis|self|global)\s*\[|\beval\(|importScripts|with\s*\(/.test(q.texto))G.dinamico=true
   for(const m of q.texto.matchAll(/(?:window|globalThis|self|global)\.([A-Za-z_$][\w$]*)\s*=/g))G.decl.add(m[1])
   if(/exposeInMainWorld\(\s*["'](\w+)/.test(q.texto))for(const m of q.texto.matchAll(/exposeInMainWorld\(\s*["'](\w+)/g))G.decl.add(m[1])
  }
  porArq.set(n,lista)
 }
 const temHTML=[...P.arquivos.keys()].some(n=>lingua(n)==='html'),todosNomes=new Set([...G.decl,...GLOBAIS])
 const bibliotecas=[...P.arquivos].some(([n,s])=>lingua(n)==='html'&&/<script[^>]+src=["'](?:https?:)?\/\//i.test(s))||[...P.todos].some(n=>/\.min\.js$/i.test(n))
 for(const [n,lista] of porArq){
  if(so&&!so.has(n))continue
  const s=P.arquivos.get(n)
  for(const {q,x} of lista){
   const cont=new Map();x.usos.forEach(u=>cont.set(u.nome,(cont.get(u.nome)||0)+1))
   const vistos=new Set()
   for(const u of x.usos){
    if(u.seguro||G.lidos.has(u.nome)||todosNomes.has(u.nome)||vistos.has(u.pos))continue
    if(G.escrita&&G.escrita.has(u.nome)&&x.usos.some(z=>z.nome===u.nome&&z.escrita)){const pr=T.parecidos(u.nome,G.decl,2);if(!(u.escrita&&pr.length&&cont.get(u.nome)===1))continue}
    vistos.add(u.pos)
    const perto=(G.usos.get(u.nome)||0)>3?[]:T.parecidos(u.nome,todosNomes);if(!perto.length&&(bibliotecas||G.dinamico||!G.completo))continue
    if(!perto.length&&new RegExp('typeof\\s+'+u.nome.replace(/\$/g,'\\$')+'\\b').test(q.texto))continue
    erros.push({tipo:'nome',lingua:'js',arquivo:n,pos:u.pos+q.ini,linha:T.linhaDe(s,u.pos+q.ini),nome:u.nome,msg:'"'+u.nome+'" nunca foi criado',perto:perto,fraco:!perto.length&&!NODE_FALTA.has(u.nome)})
   }
   const conhecidos=k=>MEMBROS.has(k)||G.props.has(k)||G.decl.has(k)||G.gravados.has(k)&&(G.vezes.get(k)||0)>1
   for(const m of x.membros){
    if(m.nome.length<4||/^(window|globalThis|self|global)$/.test(m.obj)||conhecidos(m.nome)||/^[A-Z_]+$/.test(m.nome))continue
    const global=['document','console','Math','JSON','localStorage','sessionStorage','navigator','Object','Array','Number'].includes(m.obj),n1=m.nome.length
    if(!global&&n1<9||x.props.has('='+m.nome)&&n1<9)continue
    const perto=T.parecidos(m.nome,MEMBROS,3).filter(z=>z.nome.length>=(global?3:8)&&z.d<=(global&&n1>=6?2:1)&&!(z.d<1&&z.nome.toLowerCase()===m.nome.toLowerCase()&&!global&&n1<10)&&z.nome[0]===m.nome[0]&&(global||z.nome+'s'!==m.nome&&m.nome+'s'!==z.nome))
    if(perto.length)erros.push({tipo:'membro',lingua:'js',arquivo:n,pos:m.pos+q.ini,linha:T.linhaDe(s,m.pos+q.ini),nome:m.nome,obj:m.obj,msg:'"'+(m.obj?m.obj+'.':'.')+m.nome+'" não existe; o parecido é "'+perto[0].nome+'"',perto,suspeita:!GLOBAIS.has(m.obj)})
   }
   if(temHTML&&!G.idsDinamicos)for(const i of x.ids)if(!G.ids.has(i.id)){const perto=T.parecidos(i.id,G.ids);if(perto.length)erros.push({tipo:'id',lingua:'js',arquivo:n,pos:i.pos+q.ini,linha:T.linhaDe(s,i.pos+q.ini),nome:i.id,msg:'o código procura o id "'+i.id+'", que não está na página',perto})}
   for(const r of x.reatrib){const c=x.constantes.get(r.nome);if(c)erros.push({tipo:'constante',lingua:'js',arquivo:n,pos:c.pos+q.ini,linha:T.linhaDe(s,r.pos+q.ini),nome:r.nome,msg:'"'+r.nome+'" é const, mas o código muda o valor dele'})}
  }
 }
 // 2) o resto
 const py=[]
 for(const [n,s] of arqs){
  const L=lingua(n);let e=null
  if(L==='json'&&!/(^|\/)(tsconfig|jsconfig|\.vscode)/.test(n)&&s.trim())e=erroJSON(s)
  if(L==='css')e=erroCSS(s)
  if(e)erros.push({lingua:L,...linhaE(s,e,n)})
  if(L==='html')for(const x of conferirHTML(n,s,P,{...G,completo:G.completo&&!bibliotecas}))erros.push({lingua:'html',linha:T.linhaDe(s,x.pos),...x})
  if(L==='py')py.push({nome:n,texto:s})
 }
 const avisos=[...P.avisos]
 if([...P.arquivos.keys()].some(n=>lingua(n)==='py')){
  const lista=[...P.arquivos].filter(([n])=>lingua(n)==='py').map(([nome,texto])=>({nome,texto})),r=py.length?await conferirPy([lista]):[[]]
  if(!r)avisos.push('Python 3.10 ou mais novo não está instalado: não conferi os arquivos .py.')
  else if(py.length)r[0].forEach((l,i)=>{const a=lista[i];if(so&&!so.has(a.nome))return;for(const e of l){const base=T.posDe(a.texto,e.linha,0);const col=e.col<0?Math.max(0,a.texto.slice(base,base+400).split('\n')[0].search(new RegExp('\\b'+String(e.nome).replace(/\W/g,'\\$&')+'\\b'))):e.col;erros.push({...e,lingua:'py',arquivo:a.nome,pos:Math.min(a.texto.length,base+col),perto:(e.perto||[]).map((nome,k)=>({nome,d:1+k*.2})),fraco:e.tipo==='nome'&&!(e.perto||[]).length&&!STD_PY.has(e.nome)})}})
 }
 if([...P.arquivos.keys()].some(n=>lingua(n)==='cs')){
  if(csharp){const r=await csharp(P);if(r===null)avisos.push('Não achei o compilador C# neste PC: não conferi os arquivos .cs.');else for(const e of r)if(!so||so.has(e.arquivo))erros.push({lingua:'cs',...e})}
 }
 return {erros:erros.filter(e=>!e.fraco),suspeitas:erros.filter(e=>e.fraco),avisos,porLingua,arquivos:P.arquivos.size}
}
/* confere só a sintaxe de vários textos do mesmo tipo (usado para escolher entre consertos) */
async function sintaxe(L,textos){
 if(L==='js')return textos.map(erroJS);if(L==='json')return textos.map(erroJSON);if(L==='css')return textos.map(erroCSS)
 if(L==='py'){const r=await conferirPy(textos.map(t=>[{nome:'x.py',texto:t}]));return r?r.map((l,i)=>{const e=l[0].find(x=>x.tipo==='sintaxe');return e?{...e,pos:T.posDe(textos[i],e.linha,e.col)}:null}):textos.map(()=>null)}
 return textos.map(()=>null)
}
module.exports={carregar,conferir,sintaxe,lingua,NOME,rodar,python,embutidos,lerJS,nomesJS,erroJS,erroJSON,erroCSS,GLOBAIS,MEMBROS,PULAR}
