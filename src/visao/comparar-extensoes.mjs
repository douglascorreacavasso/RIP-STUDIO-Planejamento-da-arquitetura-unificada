// RIP · VISÃO — compara a TELA e o COMPORTAMENTO de duas extensões (original × minha) num Chromium de verdade.
// node src/visao/comparar-extensoes.mjs <pasta-original> <pasta-minha> <armazenamento-da-original> [--saida pasta] [--hls-local pasta] [--navegador exe]
//  - original: abre o popup com o armazenamento REAL do seu navegador (o que ela achou na página);
//  - minha: liga o service worker do zero e entrega a MESMA rede (os mesmos endereços de vídeo);
//  - roteiro igual nas duas: lista → passar o mouse → reproduzir → cada controle (pausar, mudo, volume, tela cheia…) → QR;
//  - registra componentes visíveis, textos, movimento entre quadros (vídeo tocando) e o que cada controle muda.
import fs from 'fs'; import path from 'path'; import {createRequire} from 'module';
import {servir} from './serve.mjs'; import {abrirNavegador,sessao} from './visao.mjs'; import {explorar,comparar} from './roteiro.mjs';
const require=createRequire(import.meta.url);const {lerArmazenamento}=require('./lerlog.cjs');
const a=process.argv.slice(2),op=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
const [orig,minha,arm]=a.filter((x,i)=>!x.startsWith('--')&&!(i>0&&a[i-1].startsWith('--')));
if(!orig||!minha||!arm){console.error('uso: comparar-extensoes.mjs <original> <minha> <armazenamento-da-original> [--saida p] [--hls-local p]');process.exit(1)}
const motoresPadrao=path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')),'..','..','motores');
const motores=op('--motores')||(fs.existsSync(path.join(motoresPadrao,'observar.py'))?motoresPadrao:null);
const saida=op('--saida')||path.join(process.cwd(),'visao-'+Date.now());fs.mkdirSync(saida,{recursive:true});
function navegadorExe(){const c=[op('--navegador'),process.env.RIP_CHROME,'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'Programs','Opera','opera.exe')].filter(Boolean);return c.find(f=>fs.existsSync(f))}
let exe=navegadorExe(),args=[];if(!exe){try{const ch=(await import('@sparticuz/chromium')).default;exe=await ch.executablePath();args=ch.args}catch{}}
if(!exe){console.error('Nenhum navegador Chromium encontrado (Edge/Chrome/Opera). Use --navegador <exe>.');process.exit(2)}
const manifest=d=>JSON.parse(fs.readFileSync(path.join(d,'manifest.json'),'utf8').replace(/^\uFEFF/,''));
const mo=manifest(orig),mm=manifest(minha);
const msgs=d=>{for(const l of ['pt_BR','pt_PT','en']){const f=path.join(d,'_locales',l,'messages.json');if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f,'utf8'))}return {}};
// armazenamento real → itens; escolhe a lista (aba) com mais vídeos
const kv=lerArmazenamento(arm),local={};for(const k in kv){try{local[k]=JSON.parse(kv[k])}catch{}}
const listas=Object.entries(local).filter(([k,v])=>/^media_list_/.test(k)&&v&&v.mediaIds).sort((x,y)=>y[1].mediaIds.length-x[1].mediaIds.length);
if(!listas.length){console.error('O armazenamento não tem lista de mídias (abra a página na original antes).');process.exit(3)}
const [,lista]=listas[0];const itens=lista.mediaIds.map(id=>local['media_item_'+id]).filter(Boolean);
const hlsLocal=op('--hls-local');
if(hlsLocal){const vs=fs.readdirSync(hlsLocal).filter(f=>/^v\d+\.m3u8$/.test(f)).sort();itens.forEach((it,i)=>{it.url='http://127.0.0.1:8765/www/'+vs[Math.min(vs.length-1,Math.floor(i*vs.length/itens.length))]})}
const raizes={o:orig,m:minha};if(hlsLocal)raizes.www=hlsLocal;
const fundo='<!doctype html><meta charset=utf-8>'+[...(mm.background.scripts||[mm.background.service_worker])].map(s=>'<script src="'+s+'"></script>').join('');
const srv=await servir(raizes,8765,{'/m/__fundo.html':fundo});const nav=await abrirNavegador({executavel:exe,args});
try{
 const popupO=(mo.action&&mo.action.default_popup||'popup.html').replace(/^\//,''),popupM=(mm.action&&mm.action.default_popup||'popup.html').replace(/^\//,'');
 const SA=await sessao(nav,{prefixo:'o',manifest:mo,local,tab:{id:lista.tabId,url:lista.url,title:itens[0].title||'',active:true,windowId:1},msgs:msgs(orig),saida,motores});
 const A=await explorar(SA,await SA.pagina('http://127.0.0.1:8765/o/'+popupO));
 const tab={id:lista.tabId,url:lista.url,title:itens[0].title||'',active:true,windowId:1};
 const SB=await sessao(nav,{prefixo:'m',manifest:mm,local:{},tab,msgs:msgs(minha),saida,motores,fundo:true});
 await new Promise(r=>setTimeout(r,800));
 await SB.bg.evaluate((tab,its)=>{for(const it of its)for(const f of (chrome.webRequest.onHeadersReceived._L||[]))try{f({tabId:tab,frameId:it.frameId||5,type:it.type||'xmlhttprequest',url:it.url,statusCode:200,method:'GET',initiator:it.initiator||'',responseHeaders:[{name:'content-type',value:it.mimeType||(/m3u8/.test(it.url)?'application/vnd.apple.mpegurl':'video/mp4')}],timeStamp:Date.now()})}catch(e){}},tab.id,itens.map(i=>({url:i.url,frameId:i.frameId,type:i.type,mimeType:i.mimeType,initiator:i.initiator})));
 await new Promise(r=>setTimeout(r,3000));
 const B=await explorar(SB,await SB.pagina('http://127.0.0.1:8765/m/'+popupM));
 const lac=comparar(A,B);
 const resumo=e=>Object.fromEntries(Object.entries(e.estados).map(([k,v])=>[k,[...new Set(v.componentes.map(c=>c.acao).filter(Boolean))].sort()]));
 const rel={schema:'rip-visao-extensoes/1',original:mo.name,minha:mm.name,quando:new Date().toISOString(),pagina:lista.url,itens:itens.length,telasOriginal:resumo(A),telasMinha:resumo(B),comportamentoOriginal:A.comport,comportamentoMinha:B.comport,lacunas:lac};
 const visto=e=>Object.fromEntries(Object.entries(e.estados).map(([k,v])=>[k,{caixasOCROTA:v.observar&&v.observar.boxes?v.observar.boxes.length:null,palavrasLidas:(v.ocr||[]).filter(w=>/^[A-Za-zÀ-ÿ]{3,}$|^\d+:\d\d$|^\d+\/\d+$/.test(w)).slice(0,30),movimentoOTA:v.movimento}]));
 rel.motores={original:visto(A),minha:visto(B)};
 fs.writeFileSync(path.join(saida,'visao.json'),JSON.stringify(rel,null,1));
 const md=['# Visão do RIP: '+rel.original+' × '+rel.minha,'',rel.quando+' · página '+rel.pagina+' · '+rel.itens+' itens','','## Lacunas ('+lac.length+')',...lac.map(l=>'- **'+l.estado+'** · '+l.tipo+': '+l.falta+(l.exemplo?' (“'+l.exemplo+'”)':'')+(l.esperado?' — esperado '+JSON.stringify(l.esperado):'')),'','## Componentes por tela','| tela | original | minha |','|---|---|---|',...Object.keys(rel.telasOriginal).map(k=>'| '+k+' | '+rel.telasOriginal[k].join(', ')+' | '+(rel.telasMinha[k]||['(não abriu)']).join(', ')+' |'),'','## O que cada controle muda','| controle | original | minha |','|---|---|---|',...[...new Set([...A.comport,...B.comport].map(c=>c.controle))].map(c=>'| '+c+' | '+JSON.stringify((A.comport.find(x=>x.controle===c)||{}).efeito||'—')+' | '+JSON.stringify((B.comport.find(x=>x.controle===c)||{}).efeito||'—')+' |'),'','## O que os motores OTA/OCROTA viram em cada tela (caixas de componentes, palavras lidas na imagem, quadros que mudaram)','| tela | original | minha |','|---|---|---|',...Object.keys(rel.motores.original).map(k=>{const f=x=>x?('caixas '+x.caixasOCROTA+(x.movimentoOTA?' · OTA '+x.movimentoOTA.mudaram+'/'+x.movimentoOTA.quadros+' quadros mudaram':'')+' · lido: '+x.palavrasLidas.join(' ')):'—';return '| '+k+' | '+f(rel.motores.original[k])+' | '+f(rel.motores.minha[k])+' |'}),'','Capturas de cada tela nesta pasta (o-*.png = original, m-*.png = minha).'];
 fs.writeFileSync(path.join(saida,'VISAO.md'),md.join('\n'));
 console.log('VISÃO: '+lac.length+' lacunas · relatório '+path.join(saida,'VISAO.md'));
}finally{await nav.close();srv.close();}
