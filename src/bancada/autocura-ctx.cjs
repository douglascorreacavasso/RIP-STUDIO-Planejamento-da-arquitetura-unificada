'use strict'
/* RIP · AUTOCURA — "ctx" real (PC) e "ctx" virtual (simulador). As estratégias só usam estas funções. */
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto'),{spawn,execFileSync}=require('child_process')

function ctxReal({log=()=>{},raizes=[],ferramentas={},regenerar=null,redirecionar=null,temporarios=[],fecharQuemUsa=null}={}){
 const usar={}
 const ctx={log,tentativa:1,usar,
  locais:s=>[...new Set([path.dirname(s.alvo||''),...raizes,path.join(os.homedir(),'Downloads'),path.join(os.homedir(),'Documents'),path.join(os.homedir(),'Desktop'),os.tmpdir()].filter(d=>d&&fs.existsSync(d)))],
  async procurar(dir,nome,prof){const fila=[[dir,0]];let vistos=0;while(fila.length&&vistos<4000){const [d,n]=fila.shift();let it;try{it=fs.readdirSync(d,{withFileTypes:true})}catch{continue}
   for(const e of it){vistos++;const f=path.join(d,e.name);if(e.isFile()&&e.name.toLowerCase()===nome.toLowerCase())return f;if(e.isDirectory()&&n<prof&&!/^(node_modules|\.git|AppData|\$Recycle)/i.test(e.name))fila.push([f,n+1])}}return null},
  async copiar(a,b){fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b)},
  async mover(a,b){fs.renameSync(a,b)},async apagar(a){try{fs.unlinkSync(a)}catch{}},
  async existe(f){return fs.existsSync(f)},
  async sha256(f){return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')},
  async repoDe(f){let d=path.dirname(f);for(let i=0;i<12&&d&&d!==path.dirname(d);i++){if(fs.existsSync(path.join(d,'.git')))return d;d=path.dirname(d)}return null},
  async git(repo,args){try{return execFileSync('git',['-C',repo,...args],{encoding:'utf8',windowsHide:true,timeout:30000}).trim()}catch{return ''}},
  async gitShow(repo,commit,rel,dest){try{const b=execFileSync('git',['-C',repo,'show',commit+':'+rel],{windowsHide:true,maxBuffer:1<<30,timeout:60000});fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);return true}catch{return false}},
  async online(){return await new Promise(ok=>{require('dns').lookup('github.com',e=>ok(!e))})},
  async baixar(url,dest,red=0){return await new Promise(ok=>{const h=require('https');h.get(url,{headers:{'user-agent':'RIP'}},r=>{if([301,302,303,307,308].includes(r.statusCode)&&r.headers.location&&red<6){r.resume();return ctx.baixar(r.headers.location,dest,red+1).then(ok)}if(r.statusCode!==200){r.resume();return ok(false)}const o=fs.createWriteStream(dest);r.pipe(o);o.on('finish',()=>o.close(()=>ok(true)));o.on('error',()=>ok(false))}).on('error',()=>ok(false)).setTimeout(120000,function(){this.destroy();ok(false)})})},
  async esperar(ms){await new Promise(r=>setTimeout(r,ms))},
  async acharLocks(s){const repo=s.alvo?await ctx.repoDe(s.alvo):null;const g=repo&&path.join(repo,'.git');if(!g)return [];return ['index.lock','HEAD.lock','config.lock'].map(n=>path.join(g,n)).filter(f=>fs.existsSync(f))},
  async processoAtivo(nome){try{const out=process.platform==='win32'?execFileSync('tasklist',['/FI','IMAGENAME eq '+nome+'.exe'],{encoding:'utf8',windowsHide:true}):execFileSync('pgrep',['-x',nome],{encoding:'utf8'});return new RegExp(nome,'i').test(out)}catch{return false}},
  async idadeMin(f){try{return (Date.now()-fs.statSync(f).mtimeMs)/60000}catch{return 0}},
  instalacoes(nome){const pf=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'Programs')].filter(Boolean);
   const m={dotnet:pf.map(p=>path.join(p,'dotnet','dotnet.exe')),python:pf.flatMap(p=>['Python313','Python312','Python311','Python310'].map(v=>path.join(p,'Python',v,'python.exe'))),py:[path.join(process.env.SystemRoot||'C:\\Windows','py.exe')],git:pf.map(p=>path.join(p,'Git','cmd','git.exe')),powershell:[path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')]};return m[nome]||[]},
  async naPath(n){try{execFileSync(process.platform==='win32'?'where':'which',[n],{windowsHide:true,stdio:'ignore'});return true}catch{return false}},
  usarFerramenta(n,c){usar[n]=c;ferramentas[n]=c},
  async tirarSomenteLeitura(f){try{fs.chmodSync(f,0o666);return true}catch{return false}},
  async redirecionar(s){return redirecionar?redirecionar(s):null},
  async caminhoCurto(s){return false},
  async limparTemporariosRIP(){let mb=0;for(const d of temporarios){try{for(const f of fs.readdirSync(d)){const p=path.join(d,f);const st=fs.statSync(p);mb+=st.size/1048576;fs.rmSync(p,{recursive:true,force:true})}}catch{}}return Math.round(mb)},
  async regenerar(s){return regenerar?regenerar(s):false},
  async fecharQuemUsa(s){return fecharQuemUsa?fecharQuemUsa(s):0}
 }
 return ctx
}

/* ---------- mundo virtual para o simulador: arquivos, rede, git, processos ---------- */
function ctxVirtual(mundo,rnd){
 /* Windows: tanto faz \\ ou /, e maiúsculas/minúsculas não importam */
 const N=f=>f==null?f:String(f).replace(/\\/g,'/').replace(/\/+/g,'/').toLowerCase()
 const fs0=mundo.fs;mundo.fs=new Proxy({},{get:(t,k)=>typeof k==='string'?t[N(k)]:t[k],set:(t,k,v)=>{t[N(k)]=v;return true},deleteProperty:(t,k)=>{delete t[N(k)];return true},has:(t,k)=>N(k) in t,ownKeys:t=>Reflect.ownKeys(t),getOwnPropertyDescriptor:(t,k)=>Reflect.getOwnPropertyDescriptor(t,k)});for(const k of Object.keys(fs0))mundo.fs[k]=fs0[k]
 const hist0=mundo.historico;mundo.historico={};for(const k of Object.keys(hist0))mundo.historico[N(k)]=hist0[k];mundo.repos=mundo.repos.map(N);mundo.locais=mundo.locais.map(N);mundo.semEscrita=new Set([...mundo.semEscrita].map(N))
 const ctx={tentativa:1,log:()=>{},usar:{},
  locais:s=>mundo.locais,
  async procurar(dir,nome){dir=N(dir);const f=Object.keys(mundo.fs).find(f=>f.startsWith(dir+'/')&&f.split('/').pop().toLowerCase()===String(nome).toLowerCase()&&f.split('/').length-dir.split('/').length<=4);return f||null},
  async copiar(a,b){if(mundo.semEscrita.has(dirDe(b)))throw Error('EPERM: operation not permitted, copyfile '+b);mundo.fs[b]={...mundo.fs[a]}},
  async mover(a,b){if(!mundo.fs[a])throw Error('ENOENT '+a);mundo.fs[b]=mundo.fs[a];delete mundo.fs[a]},
  async apagar(a){delete mundo.fs[a]},async existe(f){return !!mundo.fs[f]},
  async sha256(f){return mundo.fs[f]?mundo.fs[f].sha:null},
  async repoDe(f){f=N(f);return mundo.repos.find(r=>f.startsWith(r+'/'))||null},
  async git(repo,args){const rel=args[args.length-1];const h=mundo.historico[N(repo+'/'+rel)];return h?h.commit:''},
  async gitShow(repo,commit,rel,dest){const h=mundo.historico[N(repo+'/'+rel)];if(!h||mundo.semEscrita.has(dirDe(dest)))return false;mundo.fs[dest]={sha:h.sha,ro:false};return true},
  async online(){return mundo.online&&(mundo.redeInstavel?rnd()>0.5:true)},
  async baixar(url,dest){if(!mundo.online||(mundo.redeInstavel&&rnd()<0.5))return false;mundo.fs[dest]={sha:mundo.downloadCorrompido?'xx':mundo.shaOficial[url]||'xx',ro:false};return true},
  async esperar(){mundo.tempo+=1;if(mundo.travadoAte&&mundo.tempo>=mundo.travadoAte)mundo.travado=false},
  async fecharQuemUsa(){if(!mundo.presoPorNos)return 0;mundo.presoPorNos=false;mundo.travadoAte=0;return 1},
  async acharLocks(){return Object.keys(mundo.fs).filter(f=>/\.lock$/.test(f))},
  async processoAtivo(n){return !!mundo.processos[n]},
  async idadeMin(f){return mundo.fs[f]?(mundo.fs[f].idade||0)+mundo.tempo*1.5:0},
  instalacoes(n){return mundo.instalacoes[n]||[]},
  async naPath(n){return !!mundo.path[n]},
  usarFerramenta(n,c){mundo.ferramentaUsada[n]=c},
  async tirarSomenteLeitura(f){if(!mundo.fs[f])return false;if(mundo.roTeimoso)return false;mundo.fs[f].ro=false;return true},
  async redirecionar(s){if(!mundo.pastaAlternativa)return null;mundo.redirecionado=true;return mundo.pastaAlternativa},
  async caminhoCurto(){if(!mundo.encurtavel)return false;mundo.encurtado=true;return true},
  async limparTemporariosRIP(){const mb=mundo.tempRIP;mundo.tempRIP=0;if(mb>=mundo.faltaMB)mundo.discoCheio=false;return mb},
  async regenerar(s){if(!mundo.temGerador)return false;mundo.regenerado=true;if(s.tipo==='arquivo-ausente'){if(!s.alvo||!/\.(cs|csproj|json|bat|md)$/i.test(s.alvo))return false;mundo.fs[s.alvo]={sha:mundo.shaGerado||'gerado',ro:false}}return true}
 }
 return ctx
}
function dirDe(f){return String(f).replace(/\\/g,'/').toLowerCase().split('/').slice(0,-1).join('/')}
module.exports={ctxReal,ctxVirtual}
