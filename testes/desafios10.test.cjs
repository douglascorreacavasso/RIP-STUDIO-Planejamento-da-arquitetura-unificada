"use strict";
/* Alpha 10 · desafios do Doug (21/12/2026): comparador de motores de extensão, mimetismo de extensões do
   VS Code, junção de grafos e pacote para o NERAEL. Tudo sintético (sem depender das pastas do PC). */
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const BX=require("../src/core/browser-ext.js")(),M=require("../src/core/mimetismo-vscode.js")(),LG=require("../src/core/learning-graph.js")(),F=require("../src/grafo-fontes.cjs");
let n=0;const t=(nome,fn)=>{fn();n++;};
const dos=(man,files)=>BX.extensionDossier({manifest:man,files:Object.keys(files).map(p=>({path:p,size:files[p].length})),read:p=>files[p]});
const vh=dos({manifest_version:3,name:"Video Hunter",version:"1.0",permissions:["webRequest","downloads","offscreen"],host_permissions:["<all_urls>"],background:{service_worker:"bg.js"},content_scripts:[{js:["c.js"],matches:["<all_urls>"],all_frames:true}]},
 {"bg.js":"chrome.webRequest.onHeadersReceived.addListener(f,{urls:['<all_urls>']},['responseHeaders']);'#EXT-X-STREAM-INF' BANDWIDTH #EXTINF fetch(u) offscreen createDocument '#EXT-X-KEY' AES-128","c.js":"x"});
const bv=dos({manifest_version:3,name:"BAIXAR VIDEOS",version:"0.5.0",permissions:["downloads"],optional_permissions:["webRequest"],optional_host_permissions:["https://*/*"],background:{service_worker:"b.js"},content_scripts:[{js:["c.js"],matches:["<all_urls>"]}]},
 {"b.js":"function networkObserve(d){const s=networkSession(d.tabId);if(d.frameId!==0)return;} NET_TTL permissions.request onHeadersReceived","c.js":"y"});
t("comparador aponta as 2 causas principais (acesso a todos os sites + farejador sempre ligado)",()=>{const c=BX.compararMotores(vh,bv);assert.equal(c.lacunas[0].peso,3);assert.match(c.resumo,/Acesso a todos os sites/);assert.match(c.resumo,/Farejador de rede sempre ligado/);assert(c.lacunas.some(l=>l.aspecto==="Players dentro de iframe"));assert(c.lacunas.some(l=>l.aspecto==="Script em todos os quadros"));});
t("AES-128 aparece como regra do projeto, não como defeito",()=>{const c=BX.compararMotores(vh,bv);const k=c.lacunas.find(l=>/AES/.test(l.aspecto));assert(k&&k.regra&&k.peso===0);assert(!c.aula.some(a=>/AES/.test(a)));});
t("comparar a extensão com ela mesma: sem lacunas",()=>{assert.equal(BX.compararMotores(vh,vh).lacunas.length,0);});
t("comparador recusa entrada que não é dossiê",()=>{assert.throws(()=>BX.compararMotores({},bv));});
// mimetismo VS Code
const ext=M.dossie({pkg:{publisher:"p",name:"gv",displayName:"G Viewer",version:"1",contributes:{commands:[{title:"Renumber Lines"}]}},files:[{path:"dist/w.js"},{path:"readme.md"}],read:p=>p==="readme.md"?"Arcs (G2/G3 with I J K). Renumber lines. canned cycles G81. thumbnail. compare two files":"HoverProvider PrusaSlicer OrcaSlicer Cura_SteamEngine"});
t("dossiê VS Code lê dist e readme e acha funcionalidades",()=>{for(const f of ["arcos","ciclos","renumerar","miniaturas","comparar","dicionario","fatiador"])assert(ext.funcionalidades.includes(f),f);assert.equal(ext.comandos[0],"Renumber Lines");});
t("mimetismo: alvo sem nada → lista o que falta",()=>{const r=M.comparar([ext],"function ler(){}");assert(r.faltam.length>=7);assert.match(r.resumo,/não tem/);});
t("mimetismo: alvo com as funções → coberto",()=>{const r=M.comparar([ext],"export function arco(){} ciclos fixos G81 ciclo RECEITAS renumerar thumbnail begin export function comparar DICIONARIO");assert.equal(r.faltam.length,0);});
t("grafo do mimetismo é válido para o grafo de aprendizado",()=>{const g=M.grafo(M.comparar([ext],""),"Mesa3D",5);LG.restore(g);assert(g.edges.some(e=>e.type==="falta"));});
// junção de grafos
t("merge junta sem duplicar e conta novos",()=>{const g=M.grafo(M.comparar([ext],""),"Mesa3D",5);let a=LG.empty();let m=LG.merge(a,g);assert(m.novos===g.nodes.length);m=LG.merge(m.grafo,g);assert.equal(m.novos,0);assert.equal(m.grafo.edges.length,g.edges.length);});
t("rótulo de tema e arquivo agora é legível (não mais 'Tema a1b2c3')",()=>{const g=LG.record(LG.empty(),{kind:"evidence",topic:"HLS com chave",file:"C:\\x\\streams.js",evidence:"ok"});assert(g.nodes.some(x=>x.label==="HLS com chave"));assert(g.nodes.some(x=>x.label==="streams.js"));});
// fontes em disco + repositórios + NERAEL
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"rip10-"));
fs.mkdirSync(path.join(tmp,"rip","documentos","dossies"),{recursive:true});fs.mkdirSync(path.join(tmp,"rip","mods","jogo","gerado"),{recursive:true});
fs.writeFileSync(path.join(tmp,"rip","documentos","dossies","a-grafo.json"),JSON.stringify(M.grafo(M.comparar([ext],""),"Mesa3D",5)));
fs.writeFileSync(path.join(tmp,"rip","mods","jogo","gerado","grafo.json"),JSON.stringify({schema:"rip-learning-graph/1",version:1,enabled:true,nodes:[{id:"projeto:jogo",type:"projeto",label:"Jogo",count:1,last:1}],edges:[],events:[]}));
fs.writeFileSync(path.join(tmp,"rip","documentos","dossies","lixo-grafo.json"),"{nao é json");
for(const r of ["Mesa3D","BAIXAR-VIDEOS","_privado"]){fs.mkdirSync(path.join(tmp,"gh",r,".git"),{recursive:true});fs.writeFileSync(path.join(tmp,"gh",r,"package.json"),"{}");}
t("acha grafos do RIP em dossiês e mods, ignora arquivo quebrado",()=>{assert.equal(F.grafosDoRIP(path.join(tmp,"rip")).length,2);});
t("repositórios viram nós com tecnologia; pasta _ fica de fora; ligação com estudo",()=>{const g=F.grafoRepos(path.join(tmp,"gh"),9,[["Mesa3D","projeto:mesa3d","e-o-mesmo"]]);LG.restore(g);const nomes=g.nodes.filter(x=>/repo-/.test(x.id)).map(x=>x.label).sort();assert.deepEqual(nomes,["BAIXAR-VIDEOS","Mesa3D"]);assert(g.edges.some(e=>e.type==="usa"));assert(g.edges.some(e=>e.type==="e-o-mesmo"));});
t("pacote NERAEL: ids próprios, rótulos legíveis e aviso de que não mexe no .ngb",()=>{const g=F.grafoRepos(path.join(tmp,"gh"),9,[]);const p=F.pacoteNerael(g);assert.equal(p.formato,"rip-intercambio-nerael/1");assert(p.nos.every(x=>/^RIP_[A-Z0-9_]+$/.test(x.id)));assert(p.nos.some(x=>x.rotulo==="Mesa3D"));assert.match(p.aviso,/não altera o cérebro/);assert.equal(p.contagem.nos,g.nodes.length);});
fs.rmSync(tmp,{recursive:true,force:true});
console.log(n+" testes da alpha 10 (comparador, mimetismo, grafo, NERAEL) aprovados");
