// RIP · VISÃO DE EXTENSÕES — abre as telas reais de uma extensão num Chromium de verdade, aperta os botões
// e registra o que aparece (componentes, textos lidos na imagem, movimento entre quadros = componentes em ação).
import fs from 'fs'; import path from 'path'; import {execFileSync} from 'child_process'; import {servir} from './serve.mjs';

// ação canônica a partir do que o componente "diz" (classe, rótulo, ícone, texto)
export const ACOES=[
 ['pausar',/pause|pausar|⏸/],['progresso',/progress|seek|slider|range|barra de (tempo|progresso)/],['reproduzir',/\bplay\b|play-button|play-accent|reproduzir(?! na)|▶/],['anterior',/previous|anterior|⏮|⏪/],['proximo',/forward|avan[cç]ar|next|pr[oó]xim|⏭|⏩/],
 ['volume',/volume-(up|down)|volume\b|🔊|🔉/],['mudo',/mute|mudo|volume-off|🔇/],['tela-cheia',/full-?screen|tela cheia|⛶/],['pip',/picture|pictute|\bpip\b|janela flutuante/],
 ['velocidade',/playback-?rate|velocidade|speed|\b\d(\.\d+)?x\b/],['tv',/cast|chromecast|na sua tv|\btv\b|📺/],['qr',/\bqr\b|qrcode/],['link',/\blink\b|c[oó]pia|copiar|copy/],
 ['abrir',/\bout\b|abrir|open|↗/],['baixar',/download|baixar|⬇/],['fechar',/close|fechar|cancel|perto|✕|×/],['recarregar',/reload|recarregar|↻/],
 ['limpar',/clear|trash|limpar|apagar|excluir/],['buscar',/search|procurar|buscar|pesquisar/],['tema',/moon|sun|tema|theme/],['ajuda',/help|ajuda|info/],
 ['progresso',/progress|seek|slider|range|barra de tempo/],['tempo',/\d+:\d\d/],['avaliar',/rate-us|\bstar\b|avalie/],['selecionar',/select|selecionar/]];
export function canonica(txt){const t=String(txt||'').toLowerCase();for(const [k,re] of ACOES)if(re.test(t))return k;return null}

const INVENTARIO=`(()=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth};
 const icone=e=>[...e.querySelectorAll('img,use,svg')].map(i=>(i.getAttribute('src')||i.getAttribute('href')||i.getAttribute('xlink:href')||i.getAttribute('aria-label')||'').split('/').pop()).concat([getComputedStyle(e).backgroundImage,getComputedStyle(e).maskImage||'',getComputedStyle(e).webkitMaskImage||''].map(u=>(u.match(/url\\("?([^")]+)/)||[])[1]||'').filter(Boolean).map(u=>u.split('/').pop())).join(' ');
 const out=[];const vistos=new Set();
 for(const e of document.querySelectorAll('button,a[href],input,select,textarea,video,audio,[role=button],[role=slider],[role=menuitem],[onclick],[title],[aria-label],div,span,img')){
  if(!vis(e))continue;const tag=e.tagName.toLowerCase();const s=getComputedStyle(e);
  const clic=['button','a','input','select','textarea','video'].includes(tag)||e.getAttribute('role')||s.cursor==='pointer'||e.onclick;
  const relogio=!e.children.length&&/^\\s*\\d{1,2}:\\d\\d(\\s*\\/\\s*\\d{1,2}:\\d\\d)?\\s*$/.test(e.textContent||'');
  if(!clic&&!relogio&&!['video','audio'].includes(tag))continue;
  if([...vistos].some(v=>v.contains(e)&&v!==e&&!['video'].includes(tag)&&(v.tagName==='BUTTON'||v.tagName==='A')))continue;
  vistos.add(e);const r=e.getBoundingClientRect();
  const nome=e.getAttribute('aria-label')||e.title||e.getAttribute('alt')||(e.innerText||e.value||'').trim().slice(0,40);
  const item={tag,nome,classe:String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,80),icone:icone(e).slice(0,120),tipo:e.type||'',x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};
  if(tag==='video'||tag==='audio')Object.assign(item,{pausado:e.paused,tempo:+e.currentTime.toFixed(2),duracao:+(e.duration||0).toFixed(2),volume:e.volume,mudo:e.muted,velocidade:e.playbackRate,controlesNativos:e.controls,src:(e.currentSrc||'').slice(0,80)});
  if(tag==='input'&&e.type==='range')Object.assign(item,{valor:e.value,min:e.min,max:e.max});
  out.push(item);}
 return {titulo:document.title,texto:document.body.innerText.slice(0,1500),componentes:out,telaCheia:!!document.fullscreenElement,pip:!!document.pictureInPictureElement};})()`;

export function rotular(c){return canonica([c.classe,c.nome,c.icone,c.tag==='input'&&c.tipo==='range'?'range':''].join(' '))||(c.tag==='video'?'video':null)}

function ocr(png){try{return execFileSync('tesseract',[png,'-','-l','por+eng','--psm','11'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).split(/\s+/).filter(w=>w.length>1)}catch{try{return execFileSync('tesseract',[png,'-','--psm','11'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).split(/\s+/).filter(w=>w.length>1)}catch{return null}}}
function observar(png,motores){if(!motores)return null;try{return JSON.parse(execFileSync('python3',[path.join(motores,'observar.py')],{input:fs.readFileSync(png),cwd:motores,encoding:'utf8',maxBuffer:64e6,stdio:['pipe','pipe','ignore']}))}catch(e){return {erro:String(e.message).slice(0,120)}}}

// OTA: quadros seguidos; conta o quanto a imagem muda (movimento = algo tocando/animando)
async function movimento(pg,n=5,ms=300){const q=[];for(let i=0;i<n;i++){q.push(await pg.screenshot({encoding:'base64',type:'jpeg',quality:60}));await new Promise(r=>setTimeout(r,ms))}
 let mudou=0;for(let i=1;i<q.length;i++)if(q[i]!==q[i-1])mudou++;return {quadros:n,mudaram:mudou}}

export async function abrirNavegador({executavel,args=[]}){let pp;try{pp=(await import('puppeteer-core')).default}catch{throw Error('Falta o pacote puppeteer-core: rode  npm install  na pasta do RIP (uma vez).')}return pp.launch({executablePath:executavel,args:[...args,'--autoplay-policy=no-user-gesture-required','--mute-audio'],headless:true})}

export async function sessao(nav,{raiz,prefixo,manifest,local={},tab,msgs,saida,motores,fundo}){
 const store={local:{...local},session:{},sync:{}};const paginas=[];const log=[];
 const fire=async(area,ch)=>{for(const p of paginas)try{await p.evaluate((a,c)=>window.__ripFire&&window.__ripFire(a,c),area,ch)}catch{}};
 const storeFn=async(op,area,arg)=>{const s=store[area];const k=JSON.parse(arg);
  if(op==='get'){let r={};if(k==null)r={...s};else if(typeof k==='string'){if(k in s)r[k]=s[k]}else if(Array.isArray(k))k.forEach(x=>{if(x in s)r[x]=s[x]});else Object.keys(k).forEach(x=>r[x]=x in s?s[x]:k[x]);return JSON.stringify(r)}
  const ch={};if(op==='set')for(const x in k){ch[x]={oldValue:s[x],newValue:k[x]};s[x]=k[x]}if(op==='remove')[].concat(k).forEach(x=>{ch[x]={oldValue:s[x]};delete s[x]});fire(area,ch);return 'null'};
 let bg=null;const abertas=[];
 const cfg={base:`http://127.0.0.1:8765/${prefixo}/`,local:{},tab,msgs,manifest};
 async function pagina(url,vw={width:600,height:640},semFundoMsg){const pg=await nav.newPage();await pg.setViewport(vw);paginas.push(pg);
  pg.on('pageerror',e=>log.push('erro na página: '+e.message.slice(0,160)));
  await pg.exposeFunction('__ripStore',storeFn);await pg.exposeFunction('__ripLog',m=>log.push(m));
  await pg.exposeFunction('__ripAbrir',u=>{abertas.push(u);log.push('abriu aba: '+u)});
  if(!semFundoMsg)await pg.exposeFunction('__ripMsg',async m=>{if(!bg)return null;return await bg.evaluate(async mm=>{const msg=JSON.parse(mm);const L=chrome.runtime.onMessage._L||[];for(const f of L){let res;const p=new Promise(r=>res=r);const v=f(msg,{id:'ripvisao',url:location.href,tab:undefined},x=>res(x));if(v===true||v instanceof Promise){const x=await Promise.race([v instanceof Promise?v:p,new Promise(r=>setTimeout(()=>r(undefined),8000))]);if(x!==undefined)return JSON.stringify(x)}}return null},m)});
  await pg.evaluateOnNewDocument(`window.__RIP_CFG=${JSON.stringify(cfg)};`+fs.readFileSync(new URL('./shim.js',import.meta.url),'utf8'));
  await pg.goto(url,{waitUntil:'networkidle0',timeout:30000}).catch(e=>log.push('carregar: '+e.message));await new Promise(r=>setTimeout(r,800));return pg}
 // o "service worker" da extensão roda numa página escondida com as mesmas APIs
 if(fundo){bg=await pagina(`http://127.0.0.1:8765/${prefixo}/__fundo.html`,undefined,true)}
 const estados=[];let n=0;
 async function capturar(pg,nome,{animar=false}={}){const arq=path.join(saida,`${prefixo}-${String(++n).padStart(2,'0')}-${nome}.png`);await pg.screenshot({path:arq});
  const inv=await pg.evaluate(INVENTARIO);inv.componentes.forEach(c=>c.acao=rotular(c));
  const e={nome,imagem:path.basename(arq),...inv,ocr:ocr(arq),observar:observar(arq,motores),movimento:animar?await movimento(pg):null};estados.push(e);return e}
 return {pagina,capturar,estados,log,abertas,store,get bg(){return bg}}
}

export async function clicarAcao(pg,acao,{indice=0,dentro=null,hover=null}={}){
 if(hover){const h=await pg.$$(hover);if(h[0])await h[0].hover()}
 const r=await pg.evaluate((acao,indice,dentro,ACS)=>{const ac=ACS.map(([k,s])=>[k,new RegExp(s.slice(1,s.lastIndexOf('/')),s.slice(s.lastIndexOf('/')+1))]);
  const can=t=>{t=String(t||'').toLowerCase();for(const [k,re] of ac)if(re.test(t))return k;return null};
  const raiz=dentro?document.querySelector(dentro):document;if(!raiz)return null;
  const cands=[...raiz.querySelectorAll('button,a,[role=button],input,div,span')].filter(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&(['BUTTON','A','INPUT'].includes(e.tagName)||e.getAttribute('role')||getComputedStyle(e).cursor==='pointer')});
  const icone=e=>[...e.querySelectorAll('img,use')].map(i=>(i.getAttribute('src')||i.getAttribute('href')||'').split('/').pop()).join(' ');
  const hits=cands.filter(e=>can([String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className),e.getAttribute('aria-label')||e.title||(e.innerText||'').trim().slice(0,40),icone(e)].join(' '))===acao);
  const e=hits[indice];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,quantos:hits.length}},acao,indice,dentro,ACOES.map(([k,re])=>[k,String(re)]));
 if(!r)return false;await pg.mouse.click(r.x,r.y);await new Promise(x=>setTimeout(x,700));return true}
