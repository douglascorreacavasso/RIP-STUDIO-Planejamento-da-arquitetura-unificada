"use strict";
/* Arena de extensões do RIP: gabarito lido do perfil do navegador + extensão ligada do zero num chrome.* falso. */
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const A=require("../src/arena-extensao.cjs");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"rip-arena-"));
// gabarito: registros no formato que o Video Hunter grava no LevelDB (JSON legível dentro do .log)
const reg=q=>JSON.stringify({details:{extension:"m3u8",filesize:"x",format:q+"p"},duration:120,extension:"m3u8",filesize:q*20000,frameId:274,group:"video",groupId:5,height:q,id:"i"+q,method:"GET",provider:"hls",statusCode:200,tabId:1,title:"Aula X | Site",type:"other",url:"https://vz-9.b-cdn.net/vid/"+q+"p/video.m3u8",width:q*16/9|0});
fs.mkdirSync(path.join(tmp,"storage"));fs.writeFileSync(path.join(tmp,"storage","000003.log"),"lixo\u0000"+reg(720)+"\u0001\u0002"+reg(360)+"\u0000fim");
const gab=A.lerGabarito(path.join(tmp,"storage"),"b-cdn.net");
assert.equal(gab.itens.length,2);assert.equal(gab.cdn,"vz-9.b-cdn.net");assert.equal(gab.itens[0].type,"other");
// extensão BOA: rede desde a instalação, grava url e tamanho estimado lendo a playlist
const boa=path.join(tmp,"boa");fs.mkdirSync(boa);
fs.writeFileSync(path.join(boa,"manifest.json"),JSON.stringify({manifest_version:3,name:"boa",version:"1",permissions:["webRequest","storage"],host_permissions:["<all_urls>"],background:{service_worker:"bg.js"}}));
fs.writeFileSync(path.join(boa,"bg.js"),`const api=chrome;
api.webRequest.onHeadersReceived.addListener(async d=>{
 if(!/m3u8/.test(d.url))return;const t=await (await fetch(d.url)).text();
 const out=[];
 if(/STREAM-INF/.test(t)){const ls=t.split("\\n");for(let i=0;i<ls.length;i++)if(ls[i].startsWith("#EXT-X-STREAM-INF")){const bw=+/BANDWIDTH=(\\d+)/.exec(ls[i])[1];const u=new URL(ls[i+1],d.url).href;const m=await (await fetch(u)).text();const dur=[...m.matchAll(/#EXTINF:([\\d.]+)/g)].reduce((s,x)=>s+ +x[1],0);out.push({url:u,bytes:Math.round(bw*dur/8)});}}
 const cur=(await api.storage.session.get("l")).l||[];await api.storage.session.set({l:cur.concat(out)});api.action.setBadgeText({tabId:d.tabId,text:String(cur.length+out.length)});
},{urls:["<all_urls>"]},["responseHeaders"]);`);
// extensão RUIM: rede só opcional (como o BAIXAR VIDEOS 0.6.0)
const ruim=path.join(tmp,"ruim");fs.mkdirSync(ruim);
fs.writeFileSync(path.join(ruim,"manifest.json"),JSON.stringify({manifest_version:3,name:"ruim",version:"1",permissions:["storage"],optional_permissions:["webRequest"],background:{service_worker:"bg.js"}}));
fs.writeFileSync(path.join(ruim,"bg.js"),`const api=chrome;try{api.webRequest.onHeadersReceived.addListener(()=>{},{urls:["<all_urls>"]});}catch(e){}`);
(async()=>{
 const b=await A.arena({pastaMinha:boa,gabarito:gab,prazoMs:3000});
 assert.equal(b.aprovado,true,JSON.stringify(b.passos.filter(p=>!p.ok)));
 const r=await A.arena({pastaMinha:ruim,gabarito:gab,prazoMs:800});
 assert.equal(r.aprovado,false);
 assert(r.passos.find(p=>/permissão de rede/.test(p.nome)&&!p.ok));
 assert(r.passos.find(p=>/achou/.test(p.nome)&&!p.ok));
 fs.rmSync(tmp,{recursive:true,force:true});
 console.log("Arena: gabarito do perfil lido; extensão boa APROVADA; extensão só-opcional REPROVADA (como o 0.6.0)");
})().catch(e=>{console.error(e);process.exit(1);});
