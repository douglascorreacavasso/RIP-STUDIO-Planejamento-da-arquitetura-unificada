"use strict";
/* RIP · ARENA DE EXTENSÕES (21/12/2026) — prova de verdade, não só leitura de código.
   1. Gabarito: lê o que a extensão ORIGINAL gravou no perfil do navegador numa página real
      (ex.: Video Hunter na aula da Rocketseat: CDN, frameId do iframe, tipo da requisição, duração, tamanho por qualidade).
   2. Liga a MINHA extensão do zero, como o navegador faz (service worker novo, só com as permissões do manifest,
      ninguém abre popup nem clica em nada), dentro de um chrome.* falso.
   3. Reproduz o tráfego daquela página (mesmos endereços, quadro e tipo) e serve playlists coerentes com o gabarito.
   4. Confere no armazenamento da minha extensão: achou sozinha? leu cada qualidade? tamanho perto do original? em quanto tempo?
   Reprovou → diz em qual etapa. É isso que faltou na rodada anterior (só comparação estática). */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");

/* ---------- 1. gabarito a partir do perfil do navegador ---------- */
function lerGabarito(pastaStorage,filtroHost){
 // LevelDB do chrome.storage.local da extensão: os registros são JSON legível dentro do .log/.ldb
 const itens=new Map();
 let arqs=[];try{arqs=fs.readdirSync(pastaStorage).filter(f=>/\.(log|ldb)$/.test(f));}catch{}
 for(const f of arqs){
  const t=fs.readFileSync(path.join(pastaStorage,f)).toString("latin1");
  for(const m of t.matchAll(/\{"details":\{[^\n]{0,1500}?"url":"(https?:[^"]+)"[^\n]{0,400}?\}/g)){
   let o=null;try{o=JSON.parse(Buffer.from(m[0],"latin1").toString("utf8"));}catch{continue;}
   if(!o||!o.url||!/m3u8|mpd|mp4|webm/i.test(o.url))continue;
   if(filtroHost&&!o.url.includes(filtroHost))continue;
   itens.set(o.url,{url:o.url,frameId:o.frameId,type:o.type||"xmlhttprequest",duration:o.duration||null,filesize:o.filesize||null,width:o.width||null,height:o.height||null,title:o.title||"",groupId:o.groupId||0,provider:o.provider||""});
  }
 }
 // fica só o grupo (vídeo) mais recente
 const lista=[...itens.values()];if(!lista.length)return {itens:[],pagina:null};
 const g=Math.max(...lista.map(x=>x.groupId||0));
 const grupo=lista.filter(x=>(x.groupId||0)===g);
 return {itens:grupo,titulo:grupo[0].title,cdn:new URL(grupo[0].url).hostname};
}

/* ---------- 2. chrome.* falso, só com as permissões do manifest ---------- */
function criarNavegador(dir,manifest,relogio){
 const ouvintes={},armaz={local:{},session:{}},badges=[];
 const perms=new Set([...(manifest.permissions||[])]),hosts=[...(manifest.host_permissions||[])];
 const temHost=u=>hosts.some(h=>h==="<all_urls>"||h==="*://*/*"||(h.endsWith("/*")&&u.startsWith(h.slice(0,-2)))||/^https?:\/\/\*\/\*$/.test(h)&&u.startsWith(h.split("*")[0]));
 const evento=nome=>({addListener(fn){(ouvintes[nome]=ouvintes[nome]||[]).push(fn);},removeListener(fn){ouvintes[nome]=(ouvintes[nome]||[]).filter(x=>x!==fn);},hasListener(fn){return (ouvintes[nome]||[]).includes(fn);}});
 const area=nome=>({get:async k=>{const a=armaz[nome];if(k==null)return {...a};const ks=Array.isArray(k)?k:typeof k==="string"?[k]:Object.keys(k);const o={};for(const x of ks)if(x in a)o[x]=a[x];return o;},
  set:async o=>{Object.assign(armaz[nome],JSON.parse(JSON.stringify(o)));},remove:async k=>{for(const x of [].concat(k))delete armaz[nome][x];},clear:async()=>{armaz[nome]={};}});
 // tudo que a extensão chamar e não estiver modelado responde "vazio" sem quebrar
 const vazio=caminho=>new Proxy(function(){},{get(_,p){if(p==="then")return undefined;if(/^on[A-Z]/.test(String(p)))return evento(caminho+"."+String(p));return vazio(caminho+"."+String(p));},apply(){return Promise.resolve(undefined);}});
 const webRequestOk=perms.has("webRequest");
 const api={
  runtime:{id:"minha",getURL:p=>"chrome-extension://minha/"+(p||"").replace(/^\//,""),getManifest:()=>manifest,lastError:undefined,onMessage:evento("runtime.onMessage"),onInstalled:evento("runtime.onInstalled"),onStartup:evento("runtime.onStartup"),sendMessage:async()=>undefined},
  storage:{local:area("local"),session:area("session"),sync:area("local"),onChanged:evento("storage.onChanged")},
  permissions:{contains:async q=>((q.permissions||[]).every(p=>perms.has(p)))&&((q.origins||[]).every(o=>hosts.includes(o)||hosts.includes("<all_urls>"))),request:async()=>false,onAdded:evento("permissions.onAdded"),onRemoved:evento("permissions.onRemoved")},
  action:{setBadgeText:async o=>{badges.push(o);},setBadgeBackgroundColor:async()=>{}},
  tabs:{onRemoved:evento("tabs.onRemoved"),onUpdated:evento("tabs.onUpdated"),onActivated:evento("tabs.onActivated"),get:async id=>({id,url:"https://pagina/",title:""}),query:async()=>[],sendMessage:async()=>undefined}
 };
 if(webRequestOk)api.webRequest={onHeadersReceived:evento("webRequest.onHeadersReceived"),onBeforeRequest:evento("webRequest.onBeforeRequest"),onCompleted:evento("webRequest.onCompleted"),onBeforeSendHeaders:evento("webRequest.onBeforeSendHeaders")};
 const chromeFalso=new Proxy(api,{get(t,p){return p in t?t[p]:vazio("chrome."+String(p));}});
 return {chromeFalso,ouvintes,armaz,badges,temHost,webRequestOk};
}

/* ---------- 3. servidor falso coerente com o gabarito ---------- */
function servidor(gab,registro){
 const porUrl=new Map(gab.itens.map(x=>[x.url,x])),dirs=new Map();
 for(const x of gab.itens){const d=x.url.replace(/[^/]+\/[^/]+$/,"");(dirs.get(d)||dirs.set(d,[]).get(d)).push(x);}
 const mestres=[...dirs].map(([d,vs])=>({url:d+"playlist.m3u8",variantes:vs}));
 const seg=10;
 const midia=x=>{const n=Math.max(1,Math.ceil((x.duration||60)/seg));let s="#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:"+seg+"\n#EXT-X-PLAYLIST-TYPE:VOD\n";let resto=x.duration||60;for(let i=0;i<n;i++){const d=Math.min(seg,resto);resto-=d;s+="#EXTINF:"+d.toFixed(3)+",\nvideo"+i+".ts\n";}return s+"#EXT-X-ENDLIST\n";};
 const bw=x=>x.filesize&&x.duration?Math.round(x.filesize*8/x.duration):800000;
 const mestre=m=>"#EXTM3U\n"+m.variantes.map(v=>"#EXT-X-STREAM-INF:BANDWIDTH="+bw(v)+(v.width?",RESOLUTION="+v.width+"x"+v.height:"")+"\n"+v.url.split("/").slice(-2).join("/")).join("\n")+"\n";
 const fetchFalso=async(url,op={})=>{
  registro.push({url,metodo:op.method||"GET",referer:(op.headers&&(op.headers.Referer||op.headers.referer))||null});
  const resp=(status,body,ct)=>({ok:status>=200&&status<300,status,headers:{get:k=>String(k).toLowerCase()==="content-type"?ct:String(k).toLowerCase()==="content-length"?String(body.length):null},text:async()=>body,arrayBuffer:async()=>new TextEncoder().encode(body).buffer});
  const u=String(url);
  const m=mestres.find(x=>x.url===u);if(m)return resp(200,mestre(m),"application/vnd.apple.mpegurl");
  const v=porUrl.get(u);if(v)return resp(200,midia(v),"application/vnd.apple.mpegurl");
  if(/\.ts$/.test(u)){const dono=gab.itens.find(x=>u.startsWith(x.url.replace(/[^/]+$/,"")));const n=dono?Math.round((dono.filesize||1e6)/Math.max(1,Math.ceil((dono.duration||60)/seg))):1000;return {ok:true,status:200,headers:{get:k=>String(k).toLowerCase()==="content-length"?String(n):"video/mp2t"},text:async()=>"",arrayBuffer:async()=>new ArrayBuffer(8)};}
  return resp(404,"","text/plain");
 };
 return {fetchFalso,mestres};
}

/* ---------- 4. arena ---------- */
async function arena({pastaMinha,gabarito,tolerancia=0.12,prazoMs=30000,acoes=[]}){const opcoes={acoes};
 const manifest=JSON.parse(fs.readFileSync(path.join(pastaMinha,"manifest.json"),"utf8").replace(/^\uFEFF/,""));
 const nav=criarNavegador(pastaMinha,manifest);
 const registro=[],srv=servidor(gabarito,registro);
 const ctx={console:{log(){},warn(){},error(){},info(){}},setTimeout:(f,ms)=>setTimeout(f,Math.min(ms||0,50)),clearTimeout,setInterval:(f,ms)=>setInterval(f,Math.max(ms||0,50)),clearInterval,
  URL,URLSearchParams,TextEncoder,TextDecoder,AbortController,Promise,JSON,Math,Date,Map,Set,Array,Object,String,Number,Boolean,RegExp,Error,Symbol,Uint8Array,ArrayBuffer,DataView,Blob:globalThis.Blob,crypto:globalThis.crypto,structuredClone,
  fetch:srv.fetchFalso,chrome:nav.chromeFalso,browser:undefined,self:null,globalThis:null};
 ctx.self=ctx;ctx.globalThis=ctx;
 ctx.importScripts=(...fs2)=>{for(const f of fs2)vm.runInContext(fs.readFileSync(path.join(pastaMinha,f),"utf8"),ctx,{filename:f});};
 vm.createContext(ctx);
 const passos=[],ok=(nome,cond,det)=>passos.push({nome,ok:!!cond,detalhe:det||""});
 const sw=manifest.background&&manifest.background.service_worker;
 try{vm.runInContext(fs.readFileSync(path.join(pastaMinha,sw),"utf8"),ctx,{filename:sw});ok("service worker liga sem erro",true);}
 catch(e){ok("service worker liga sem erro",false,String(e.message||e));return {aprovado:false,passos,registro};}
 await new Promise(r=>setTimeout(r,60));
 const ouv=nav.ouvintes["webRequest.onHeadersReceived"]||[];
 ok("permissão de rede desde a instalação (sem pedir nada)",nav.webRequestOk,nav.webRequestOk?"":"webRequest não está nas permissões obrigatórias do manifest");
 ok("acesso ao domínio do vídeo ("+gabarito.cdn+")",nav.temHost("https://"+gabarito.cdn+"/x"),"");
 ok("farejador ligado ao iniciar, sem popup e sem clique",ouv.length>0,ouv.length?"":"nenhum ouvinte de rede registrado ao iniciar");
 const t0=Date.now(),tab=7;
 const eventos=[...srv.mestres.map(m=>({url:m.url,frameId:gabarito.itens[0].frameId||5,type:gabarito.itens[0].type})),...gabarito.itens.map(x=>({url:x.url,frameId:x.frameId||5,type:x.type}))];
 for(const ev of eventos)for(const fn of ouv)try{fn({tabId:tab,frameId:ev.frameId,type:ev.type,method:"GET",statusCode:200,url:ev.url,initiator:"https://player.exemplo",responseHeaders:[{name:"content-type",value:"application/vnd.apple.mpegurl"}],timeStamp:Date.now()});}catch(e){}
 // espera a extensão terminar de ler (procura no armazenamento dela os endereços e tamanhos do gabarito)
 const tudo=()=>JSON.stringify(nav.armaz);
 const achou=()=>gabarito.itens.filter(x=>tudo().includes(x.url)).length;
 const tamanhoPerto=x=>{const alvo=x.filesize;if(!alvo)return true;const re=new RegExp('"url":"'+x.url.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+'"[^}]*?"bytes":(\\d+)|"bytes":(\\d+)[^}]*?"url":"'+x.url.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+'"',"g");let m;const s=tudo();while((m=re.exec(s))){const b=+(m[1]||m[2]);if(Math.abs(b-alvo)/alvo<=tolerancia)return true;}return false;};
 let fim=Date.now()+prazoMs;
 while(Date.now()<fim){if(gabarito.itens.every(tamanhoPerto)&&achou()===gabarito.itens.length)break;await new Promise(r=>setTimeout(r,40));}
 const ms=Date.now()-t0;
 ok("achou as "+gabarito.itens.length+" qualidades da página",achou()===gabarito.itens.length,achou()+"/"+gabarito.itens.length);
 const ruins=gabarito.itens.filter(x=>!tamanhoPerto(x));
 ok("leu cada qualidade e o tamanho bate com o original (±"+Math.round(tolerancia*100)+"%)",!ruins.length,ruins.map(x=>x.url.split("/").slice(-2)[0]+" esperado "+(x.filesize/1048576).toFixed(1)+" MB").join("; "));
 ok("terminou dentro do prazo",ms<prazoMs,ms+" ms");
 const contador=nav.badges.filter(b=>b.tabId===tab&&b.text).pop();
 ok("número no ícone",!!contador,contador?contador.text:"sem número no ícone");
 ok("não forçou Referer de outro site",!registro.some(r=>r.referer),"");
 // a tela: abre o popup da minha extensão com o que ela guardou e confere o contador e as ações de cada item
 let JSDOM=null;try{({JSDOM}=require("jsdom"));}catch{}
 const popupArq=manifest.action&&manifest.action.default_popup;
 if(JSDOM&&popupArq&&fs.existsSync(path.join(pastaMinha,popupArq))){
  try{
   const html=fs.readFileSync(path.join(pastaMinha,popupArq),"utf8").replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g,"");
   const dom=new JSDOM(html,{runScripts:"outside-only",url:"chrome-extension://minha/"+popupArq}),w=dom.window;
   w.HTMLMediaElement.prototype.play=function(){return Promise.resolve();};w.HTMLMediaElement.prototype.pause=function(){};
   const nav2=criarNavegador(pastaMinha,manifest);nav2.armaz.session=JSON.parse(JSON.stringify(nav.armaz.session));nav2.armaz.local=JSON.parse(JSON.stringify(nav.armaz.local));
   const ch=nav2.chromeFalso;ch.tabs.query=async()=>[{id:tab,title:gabarito.titulo||"Vídeo",url:"https://pagina/"}];ch.tabs.get=async id=>({id,title:gabarito.titulo,url:"https://pagina/"});
   // o popup conversa com o service worker por mensagem: entrega aos ouvintes do worker já carregado
   ch.runtime.sendMessage=m=>new Promise(res=>{let respondeu=false;for(const fn of nav.ouvintes["runtime.onMessage"]||[]){const r=fn(m,{id:"minha",url:"chrome-extension://minha/"+popupArq,tab:{id:tab}},v=>{respondeu=true;res(v);});if(r===true||respondeu)return;}if(!respondeu)res(undefined);});
   w.chrome=ch;
   const scripts=[...fs.readFileSync(path.join(pastaMinha,popupArq),"utf8").matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1]);
   const erros=[];for(const sc of scripts){try{w.eval(fs.readFileSync(path.join(pastaMinha,sc),"utf8"));}catch(e){erros.push(sc+": "+String(e.message||e).slice(0,80));}}
   await new Promise(r=>setTimeout(r,1500));
   const txt=w.document.body.textContent||"";
   const qtdVideos=gabarito.itens.length?1:0;
   const cont=/v[ií]deos?\s*([1-9]\d*)/i.exec(txt);
   ok("popup: contador de vídeos subiu",!!cont,cont?cont[0]:"o contador continua 0 (ou não aparece)");
   const titulos=[...w.document.querySelectorAll("button")].map(b=>(b.title||b.getAttribute("aria-label")||b.textContent||"").trim().toLowerCase());
   const precisa=(opcoes.acoes||[]);
   const falta=precisa.filter(a=>!titulos.some(t=>t.includes(a.toLowerCase())));
   if(precisa.length)ok("popup: ações de cada item ("+precisa.join(", ")+")",!falta.length,falta.length?"faltam: "+falta.join(", "):"");
   if(erros.length)ok("popup carrega sem erro de script",false,erros.join(" | "));
  }catch(e){ok("popup abre",false,String(e.message||e));}
 }
 return {aprovado:passos.every(p=>p.ok),passos,ms,requisicoes:registro.length,armazenamento:nav.armaz};
}
module.exports={lerGabarito,arena,criarNavegador,servidor};
