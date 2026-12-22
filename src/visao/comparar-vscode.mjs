// RIP · VISÃO de extensões do VS Code: abre o webview REAL de cada extensão (com um "VS Code" mínimo e o seu arquivo)
// e a página do seu programa no mesmo navegador; compara os controles por função (vista, cor, camada, reproduzir...).
// node src/visao/comparar-vscode.mjs <arquivo.gcode> <pasta-do-programa-web> <pagina.html[,outra.html]> <ext1> [ext2...] [--saida p]
import fs from 'fs'; import path from 'path'; import http from 'http'; import {createRequire} from 'module';
process.on('uncaughtException',e=>console.error('(uma extensão falhou fora da tela: '+String(e&&e.message).slice(0,120)+')'));process.on('unhandledRejection',e=>console.error('(promessa recusada numa extensão: '+String(e&&e.message).slice(0,120)+')'));
const require=createRequire(import.meta.url);const {criarHost}=require('./vscode-host.cjs');
const a=process.argv.slice(2),iS=a.indexOf('--saida'),saida=iS>=0?a.splice(iS,2)[1]:path.join(process.cwd(),'visao-vscode-'+Date.now());fs.mkdirSync(saida,{recursive:true});
const [arquivo,web,paginas,...exts]=a;if(!exts.length){console.error('uso: comparar-vscode.mjs <arquivo> <pasta-web> <pagina.html> <ext...>');process.exit(1)}
export const FUNCOES=[['vel-reproducao',/playback speed|velocidade de reprodu/],['vista-cima',/top|above|\(xy\)|de cima/],['vista-3d',/\b3d\b|angled|iso|orbit/],['vista-frente',/front|\(xz\)|frente/],['vista-lado',/side view|\(yz\)|lateral/],['ajustar',/fit|ajustar/],['zoom',/zoom/],
 ['cor-tipo',/move type|feature|tipo de movimento/],['cor-velocidade',/feed rate|heatmap|mapa de calor/],['cor-ferramenta',/color by tool|ferramenta \(t\)/],['cor-altura',/z height|altura z/],['cor-camada',/color by layer|cor por camada|^camada$/],['deslocamentos',/travel|rapid|deslocamento/],['so-camada',/only the current layer|single|só a camada/],['camada',/layer|camada/],['grade',/grid|grade/],
 ['estatisticas',/stat|estatístic/],['reproduzir',/play|reproduzir/],['busca-tempo',/seek|progress|ponto da impress/],['captura',/screenshot|png|captura/],['recarregar',/reload|recarregar/],['placa',/plate|placa/],['ler-como',/read as|ler como/],['comparar',/compare|comparar/],['relatorio',/job report|relatório/],['retomar-camada',/resume from a layer|retomar/],['fluxo',/flow check|fluxo/],['pasta',/folder summary|vários arquivos/]];
const fun=n=>{n=String(n).toLowerCase();return FUNCOES.filter(([k,re])=>re.test(n)).map(([k])=>k)};
let pp,exe,args=[];try{pp=(await import('puppeteer-core')).default}catch{console.error('Falta puppeteer-core: rode npm install na pasta do RIP.');process.exit(2)}
exe=[process.env.RIP_CHROME,'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean).find(f=>fs.existsSync(f));
if(!exe){try{const ch=(await import('@sparticuz/chromium')).default;exe=await ch.executablePath();args=ch.args}catch{}}
const nav=await pp.launch({executablePath:exe,args,headless:true});const MIME={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.html':'text/html'};
const texto=fs.readFileSync(arquivo,'utf8');const resultado={schema:'rip-visao-vscode/1',arquivo:path.basename(arquivo),quando:new Date().toISOString(),extensoes:{},programa:{}};
const inventario=async pg=>pg.evaluate(()=>[...document.querySelectorAll('button,input,select,[role=button],[title],a,summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1}).map(e=>({tag:e.tagName.toLowerCase(),nome:(e.getAttribute('aria-label')||e.title||e.innerText||e.value||'').trim().slice(0,120),id:e.id})).concat([{tag:'texto',nome:document.body.innerText.slice(0,20000)}]));
let porta=8790;
for(const ext of exts){const base='http://127.0.0.1:'+porta+'/ext';let srv;try{
 const H=criarHost({pasta:ext,gcode:texto,arquivo:path.resolve(arquivo),base});await H.ext.activate(H.ctx);let painel=H.paineis.find(p=>!/upgrade|pro/i.test(p.id));
 if(H.vscode.__custom){const p=H.vscode.window.createWebviewPanel('custom','G-code',1,{enableScripts:true});const prov=H.vscode.__custom;if(prov.resolveCustomTextEditor)await prov.resolveCustomTextEditor(H.doc,p,{});else if(prov.openCustomDocument){const d=await prov.openCustomDocument(H.doc.uri,{},{});await prov.resolveCustomEditor(d,p,{})}painel=p}
 for(const c of (H.pj.contributes.commands||[]).map(c=>c.command)){if(painel)break;if(/open|preview|show|view/i.test(c)){try{await H.comandos[c]?.(H.doc.uri)}catch{}painel=H.paineis[0]}}
 if(!painel){resultado.extensoes[path.basename(ext)]={semTela:true};continue}
 const html=painel.webview.html.replace(/<meta[^>]+Content-Security-Policy[^>]*>/i,'');
 srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/__webview.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(html)}if(u.startsWith('/ext/')){const f=path.join(ext,u.slice(5));if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r)}}r.writeHead(404);r.end()}).listen(porta);
 const pg=await nav.newPage();await pg.setViewport({width:1100,height:760});await pg.exposeFunction('__vsMsg',m=>painel.webview.onDidReceiveMessage.fire(JSON.parse(m)));
 await pg.evaluateOnNewDocument(()=>{let st={};window.acquireVsCodeApi=()=>({postMessage:m=>window.__vsMsg(JSON.stringify(m)),getState:()=>st,setState:s=>{st=s}})});
 painel.paraPagina=async m=>{try{await pg.evaluate(mm=>window.postMessage(mm,'*'),m)}catch{}};
 await pg.goto('http://127.0.0.1:'+porta+'/__webview.html',{waitUntil:'networkidle0'}).catch(()=>{});await new Promise(r=>setTimeout(r,1200));for(const m of painel.saida)await painel.paraPagina(m);await new Promise(r=>setTimeout(r,1800));
 await pg.screenshot({path:path.join(saida,path.basename(ext)+'.png')});const inv=await inventario(pg);
 resultado.extensoes[path.basename(ext)]={controles:inv.filter(x=>x.tag!=='texto').map(x=>x.nome).slice(0,80),funcoes:[...new Set(inv.filter(x=>x.tag!=='texto').flatMap(x=>fun(x.nome+' '+x.id)))]};await pg.close();
}catch(e){resultado.extensoes[path.basename(ext)]={erro:String(e.message).slice(0,200)}}finally{if(srv)srv.close();porta++}}
// o programa
const srv=http.createServer((q,r)=>{const f=path.join(web,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(r)}r.writeHead(404);r.end()}).listen(8799);
const funcProg=new Set();
for(const p of paginas.split(',')){const pg=await nav.newPage();await pg.setViewport({width:1200,height:900});await pg.goto('http://127.0.0.1:8799/'+p,{waitUntil:'networkidle0'}).catch(()=>{});const inp=await pg.$('input[type=file]');if(inp){await inp.uploadFile(arquivo);await new Promise(r=>setTimeout(r,3000))}
 await pg.screenshot({path:path.join(saida,'programa-'+p+'.png')});const inv=await inventario(pg);for(const x of inv)for(const k of fun(x.nome+' '+(x.id||'')))funcProg.add(k);await pg.close()}
srv.close();await nav.close();
resultado.programa={paginas:paginas.split(','),funcoes:[...funcProg].sort()};
const faltam={};for(const [e,v] of Object.entries(resultado.extensoes))for(const k of v.funcoes||[])if(!funcProg.has(k))(faltam[k]=faltam[k]||[]).push(e.split('.')[0]);resultado.faltam=faltam;
fs.writeFileSync(path.join(saida,'visao-vscode.json'),JSON.stringify(resultado,null,1));
fs.writeFileSync(path.join(saida,'VISAO-VSCODE.md'),['# Visão do RIP: extensões do VS Code × '+path.basename(web),'',resultado.quando+' · arquivo '+resultado.arquivo,'','## Funções que faltam no programa ('+Object.keys(faltam).length+')',...Object.entries(faltam).map(([k,e])=>'- **'+k+'** ← '+e.join(', ')),'','## O programa tem','',resultado.programa.funcoes.join(', '),'','## Cada extensão',...Object.entries(resultado.extensoes).map(([e,v])=>'- **'+e+'**: '+(v.semTela?'sem tela (só editor/comandos)':v.erro?'erro: '+v.erro:v.funcoes.join(', '))),'','Capturas nesta pasta.'].join('\n'));
console.log('VISÃO VS Code: faltam '+Object.keys(faltam).length+' funções · '+path.join(saida,'VISAO-VSCODE.md'));process.exit(0);
