"use strict";
/* Testes do modo navegador/plugin do RIP (core/browser-ext.js). */
const BX=require("../src/core/browser-ext.js")();
const LG=require("../src/core/learning-graph.js")();
const rows=[];const test=(name,fn)=>{try{if(fn()!==true)throw Error("resultado inesperado");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:String(e.message)});}};
const reject=fn=>{try{fn();return false;}catch{return true;}};
/* .lnk sintético: cabeçalho 0x4C + flags (HasLinkInfo) + LinkInfo com caminho local ANSI */
function lnk(target,unicode){
 const head=Buffer.alloc(0x4C);head.writeUInt32LE(0x4C,0);head.writeUInt32LE(2,0x14);
 const hsz=unicode?0x24:0x1C;const a=Buffer.from(target+"\0","latin1");const w=Buffer.from(target+"\0","utf16le");
 const li=Buffer.alloc(hsz);li.writeUInt32LE(hsz+a.length+(unicode?w.length:0),0);li.writeUInt32LE(hsz,4);li.writeUInt32LE(1,8);li.writeUInt32LE(hsz,0x10);
 if(unicode)li.writeUInt32LE(hsz+a.length,0x1C);
 return new Uint8Array(Buffer.concat([head,li,a,unicode?w:Buffer.alloc(0)]));
}
test("lnk ANSI lido",()=>BX.parseLnk(lnk("C:\\Programs\\Opera\\opera.exe")).target==="C:\\Programs\\Opera\\opera.exe");
test("lnk Unicode preferido (acentos)",()=>BX.parseLnk(lnk("C:\\Usuários\\Doug\\brave.exe",true)).target==="C:\\Usuários\\Doug\\brave.exe");
test("lnk curto rejeitado",()=>reject(()=>BX.parseLnk(new Uint8Array(10))));
test("lnk sem LinkInfo rejeitado",()=>{const b=Buffer.from(lnk("x"));b.writeUInt32LE(0,0x14);return reject(()=>BX.parseLnk(b));});
test("Opera reconhecido",()=>BX.browserFromExe("C:\\Users\\D\\AppData\\Local\\Programs\\Opera\\opera.exe").id==="opera");
test("Opera GX reconhecido antes do Opera",()=>BX.browserFromExe("C:\\Programs\\Opera GX\\opera.exe").id==="opera-gx");
test("Chrome, Edge, Brave",()=>BX.browserFromExe("chrome.exe").id==="chrome"&&BX.browserFromExe("x\\msedge.exe").id==="edge"&&BX.browserFromExe("brave.exe").id==="brave");
test("programa comum não é navegador",()=>BX.browserFromExe("C:\\WinHTTrack\\WinHTTrack.exe")===null);
test("raízes do Opera em Roaming",()=>BX.profileRoots("opera",{appdata:"A",localappdata:"L"})[0]==="A/Opera Software/Opera Stable");
test("raízes do Chrome em Local",()=>BX.profileRoots("chrome",{appdata:"A",localappdata:"L"})[0]==="L/Google/Chrome/User Data");
test("perfis do Local State",()=>BX.profilesFromLocalState({profile:{info_cache:{Default:{name:"Doug"},"Profile 1":{name:"Trab"}}}}).length===2);
test("sem Local State assume Default",()=>BX.profilesFromLocalState(null)[0].dir==="Default");
const prefs={extensions:{settings:{
 aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa:{manifest:{name:"Video Teste",version:"1.0",manifest_version:3},path:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\\1.0_0",location:1},
 bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb:{manifest:{name:"Interno",version:"1"},path:"C:\\Opera\\resources\\x",location:5},
 cccccccccccccccccccccccccccccccc:{manifest:{name:"BAIXAR VIDEOS",version:"0.4.24"},path:"C:\\GitHub\\BAIXAR-VIDEOS\\extensao-navegadores",location:4,disable_reasons:[1]}}}};
const ext=BX.listExtensions([prefs]);
test("componentes escondidos por padrão",()=>ext.length===2&&!ext.some(e=>e.component));
test("componentes visíveis quando pedido",()=>BX.listExtensions([prefs],{includeComponents:true}).length===3);
const semMan=BX.listExtensions([{extensions:{settings:{dddddddddddddddddddddddddddddddd:{path:"C:\\GitHub\\X\\ext",location:4}}}}]);
test("sem pacote sem manifest nas preferências ainda aparece",()=>semMan.length===1&&semMan[0].needsDiskManifest===true&&semMan[0].locationLabel.startsWith("sem pacote"));
test("sem pacote rotulado",()=>ext.find(e=>e.name==="BAIXAR VIDEOS").locationLabel.startsWith("sem pacote"));
test("desativada detectada",()=>ext.find(e=>e.name==="BAIXAR VIDEOS").enabled===false);
test("pasta relativa vira Extensions/",()=>BX.extensionDir(ext.find(e=>e.name==="Video Teste"),"P/Default")==="P/Default/Extensions/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/1.0_0");
test("pasta absoluta preservada",()=>BX.extensionDir(ext.find(e=>e.name==="BAIXAR VIDEOS"),"P")==="C:\\GitHub\\BAIXAR-VIDEOS\\extensao-navegadores");
test("__MSG_ resolvido",()=>BX.msg("__MSG_app_name__",{app_name:{message:"Caçador"}})==="Caçador");
const man={manifest_version:3,name:"__MSG_n__",short_name:"VH",version:"1.0",permissions:["webRequest","downloads","offscreen","tabs"],host_permissions:["<all_urls>"],
 background:{service_worker:"js/bg.js"},content_scripts:[{js:["js/content.js"],matches:["<all_urls>"],all_frames:true}],action:{default_popup:"popup.html"},update_url:"https://extension-updates.opera.com/x"};
const code={"js/bg.js":"x.onHeadersReceived.addListener(f);y.onBeforeSendHeaders.addListener(g);'#EXTM3U' '#EXT-X-STREAM-INF' '#EXT-X-KEY' 'AES-128' 'application/dash+xml' createDocument offscreen 'https://www.google-analytics.com/collect?v=1' 'https://data.exemplo.com/win/config.json' vimeo tiktok",
 "js/content.js":"document.querySelectorAll('video') 'video/mp4'","js/video.js":"Transmuxer mux.js m3u8-parser videojs MediaSource"};
const files=Object.keys(code).map(p=>({path:p,size:code[p].length})).concat([{path:"_metadata/x.json",size:5}]);
const d=BX.extensionDossier({manifest:man,files,read:p=>code[p],messages:{n:{message:"Caçador de Vídeo"}}});
test("dossiê no esquema",()=>d.schema==="rip-extension-dossier/1");
test("nome traduzido do _locales",()=>d.nome==="Caçador de Vídeo");
test("todos os sites detectado",()=>d.todosOsSites===true);
test("permissão webRequest explicada",()=>d.permissoes.find(p=>p.perm==="webRequest").nota.includes("rede"));
test("motor: farejador de rede",()=>d.motor.some(x=>x.startsWith("Farejador de rede")));
test("motor: HLS com qualidades e AES-128",()=>d.motor.some(x=>x.includes("#EXT-X-STREAM-INF"))&&d.motor.some(x=>x.includes("AES-128")));
test("motor: DASH e mux.js",()=>d.motor.some(x=>x.includes("DASH"))&&d.motor.some(x=>x.includes("mux.js")));
test("bibliotecas reconhecidas",()=>d.bibliotecas.includes("mux.js (TS→MP4)")&&d.bibliotecas.includes("m3u8-parser"));
test("telemetria e config remota",()=>d.telemetria.some(x=>x.startsWith("Google Analytics"))&&d.telemetria.some(x=>x.includes("config.json")));
test("sites específicos",()=>d.sites.vimeo>=1&&d.sites.tiktok>=1);
test("papel dos módulos",()=>d.modulos.find(m=>m.arquivo==="js/bg.js").papel.startsWith("service worker")&&d.modulos.find(m=>m.arquivo==="js/content.js").papel.startsWith("script de conteúdo"));
test("_metadata ignorado",()=>!d.modulos.some(m=>m.arquivo.startsWith("_metadata")));
test("extensão de loja = só estudo",()=>d.licenca.includes("só estudo"));
test("aula com 8 passos",()=>d.aula.passos.length===8&&d.aula.passos[3].includes("Farejador"));
test("receita marca o que existe",()=>d.receita.find(r=>r.peca==="Parser DASH").presente===true);
test("leitor que lança não derruba",()=>BX.extensionDossier({manifest:man,files,read:()=>{throw Error("io");}}).modulos.length===3);
test("manifest inválido rejeitado",()=>reject(()=>BX.extensionDossier({manifest:{name:"x"},files:[]})));
const g=BX.graphFrom(d,1700000000000);
test("grafo aceito pelo restore do grafo de aprendizado",()=>LG.restore(g).nodes.length===g.nodes.length);
test("grafo liga aula às peças da receita",()=>g.edges.filter(e=>e.type==="ensina").length===d.receita.length);
test("graphFrom exige dossiê de extensão",()=>reject(()=>BX.graphFrom({schema:"x"})));
const fails=rows.filter(r=>!r.ok);
for(const r of rows)console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.ok?"":" :: "+r.error));
console.log(rows.length-fails.length+" testes aprovados");
if(fails.length)process.exit(1);
