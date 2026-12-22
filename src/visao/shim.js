// chrome.* falso para abrir as páginas de uma extensão fora do navegador (RIP · visão)
(function(){
const C=window.__RIP_CFG||{};const base=C.base;const store={local:Object.assign({},C.local||{}),sync:{},session:{}};
const ls={};const fire=(area,ch)=>ls.onChanged&&ls.onChanged.forEach(f=>{try{f(ch,area)}catch(e){}});
const ev=()=>{const L=[];return{addListener:f=>L.push(f),removeListener:f=>{const i=L.indexOf(f);if(i>=0)L.splice(i,1)},hasListener:f=>L.includes(f),_L:L}};
ls.onChanged=[];
const area=n=>({get(k,cb){if(window.__ripStore){return window.__ripStore('get',n,JSON.stringify(k===undefined?null:k)).then(x=>{const r=JSON.parse(x);if(cb)cb(r);return r})}const s=store[n];let r={};if(k==null)r=Object.assign({},s);else if(typeof k==='string'){if(k in s)r[k]=s[k]}else if(Array.isArray(k))k.forEach(x=>{if(x in s)r[x]=s[x]});else Object.keys(k).forEach(x=>r[x]=x in s?s[x]:k[x]);r=JSON.parse(JSON.stringify(r));if(cb)setTimeout(()=>cb(r));return Promise.resolve(r)},
 set(o,cb){if(window.__ripStore){return window.__ripStore('set',n,JSON.stringify(o)).then(()=>{if(cb)cb()})}const ch={};for(const k in o){ch[k]={oldValue:store[n][k],newValue:o[k]};store[n][k]=o[k]}fire(n,ch);if(cb)setTimeout(cb);return Promise.resolve()},
 remove(k,cb){if(window.__ripStore){return window.__ripStore('remove',n,JSON.stringify(k)).then(()=>{if(cb)cb()})}[].concat(k).forEach(x=>delete store[n][x]);if(cb)setTimeout(cb);return Promise.resolve()},clear(cb){store[n]={};if(cb)setTimeout(cb);return Promise.resolve()},
 getBytesInUse(k,cb){cb&&cb(0);return Promise.resolve(0)},setAccessLevel(){return Promise.resolve()},onChanged:ev()});
const onChanged={addListener:f=>ls.onChanged.push(f),removeListener:f=>{ls.onChanged=ls.onChanged.filter(x=>x!==f)},hasListener:()=>false};
const tab=C.tab||{id:1,url:'about:blank',title:'',active:true,windowId:1};
const msgs=C.msgs||{};
const reply=(m,cb)=>{const p=(window.__ripMsg?window.__ripMsg(JSON.stringify(m)).then(x=>x?JSON.parse(x):undefined):Promise.resolve(undefined));p.then(r=>cb&&cb(r));return p};
const port=()=>({name:'',postMessage(){},disconnect(){},onMessage:ev(),onDisconnect:ev()});
window.chrome={runtime:{id:'ripvisao',lastError:undefined,getURL:p=>base+String(p).replace(/^\//,''),getManifest:()=>C.manifest||{},sendMessage:(a,b,c)=>{const cb=[a,b,c].find(x=>typeof x==='function');const m=typeof a==='string'?b:a;return reply(m,cb)},
 onMessage:ev(),onInstalled:ev(),onStartup:ev(),onConnect:ev(),connect:port,getPlatformInfo:cb=>{const r={os:'win',arch:'x86-64'};cb&&cb(r);return Promise.resolve(r)},openOptionsPage(){},setUninstallURL(){},getContexts:()=>Promise.resolve([])},
 storage:{local:area('local'),sync:area('sync'),session:area('session'),onChanged},
 tabs:{query:(q,cb)=>{cb&&setTimeout(()=>cb([tab]));return Promise.resolve([tab])},get:(id,cb)=>{cb&&cb(tab);return Promise.resolve(tab)},getCurrent:cb=>{cb&&cb(undefined);return Promise.resolve()},
  create:(o,cb)=>{(window.__ripAbrir||(()=>{}))(o.url||'');const t={id:999,url:o.url};cb&&cb(t);return Promise.resolve(t)},update:(i,o,cb)=>{cb&&cb(tab);return Promise.resolve(tab)},sendMessage:(i,m,o,cb)=>{const f=[o,cb].find(x=>typeof x==='function');f&&f();return Promise.resolve()},connect:port,remove(){return Promise.resolve()},
  onUpdated:ev(),onRemoved:ev(),onCreated:ev(),onActivated:ev()},
 i18n:{getMessage:(k,s)=>{const m=msgs[k];if(!m)return '';let t=m.message;[].concat(s||[]).forEach((v,i)=>t=t.replace('$'+(i+1),v));return t.replace(/\$[A-Z_]+\$/g,x=>{const ph=m.placeholders&&m.placeholders[x.slice(1,-1).toLowerCase()];return ph?ph.content.replace(/\$(\d)/g,(_,i)=>[].concat(s||[])[i-1]||''):''})},getUILanguage:()=>'pt-BR',detectLanguage:(t,cb)=>cb&&cb({languages:[]})},
 downloads:{download:(o,cb)=>{(window.__ripLog||(()=>{}))('download '+JSON.stringify(o));cb&&cb(1);return Promise.resolve(1)},search:(q,cb)=>{cb&&cb([]);return Promise.resolve([])},onChanged:ev(),onCreated:ev(),showDefaultFolder(){},show(){}},
 action:{setBadgeText(){return Promise.resolve()},setBadgeBackgroundColor(){return Promise.resolve()},setIcon(){return Promise.resolve()},setTitle(){},openPopup(){}},
 permissions:{contains:(p,cb)=>{cb&&cb(true);return Promise.resolve(true)},request:(p,cb)=>{cb&&cb(true);return Promise.resolve(true)},onAdded:ev(),onRemoved:ev()},
 offscreen:{Reason:{BLOBS:'BLOBS',USER_MEDIA:'USER_MEDIA'},createDocument:()=>Promise.resolve(),hasDocument:()=>Promise.resolve(false),closeDocument:()=>Promise.resolve()},
 webRequest:{onHeadersReceived:ev(),onBeforeRequest:ev(),onCompleted:ev(),onBeforeSendHeaders:ev(),onErrorOccurred:ev()},
 scripting:{executeScript:()=>Promise.resolve([])},webNavigation:{getAllFrames:(o,cb)=>{cb&&cb([]);return Promise.resolve([])}},
 declarativeNetRequest:{updateSessionRules:()=>Promise.resolve(),getSessionRules:()=>Promise.resolve([])},
 windows:{getCurrent:(o,cb)=>{const f=[o,cb].find(x=>typeof x==='function');f&&f({id:1});return Promise.resolve({id:1})},create:o=>{(window.__ripAbrir||(()=>{}))(o.url);return Promise.resolve({id:2})}},
 contextMenus:{create(){},removeAll(){},onClicked:ev()},alarms:{create(){},onAlarm:ev(),clear(){}},notifications:{create(){}},cookies:{getAll:()=>Promise.resolve([])}};
window.__ripFire=(area,ch)=>fire(area,ch);window.browser=undefined;
})();
