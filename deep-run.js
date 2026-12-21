"use strict";
/* Runner do Modo Pasta: aponta a pasta do programa/jogo e gera o dossiê completo (v2) + grafo de aprendizado.
   Uso: node deep-run.js "<pasta do jogo>" <prefixo de saída>  → grava <prefixo>.json, <prefixo>.md e <prefixo>-grafo.json */
const fs=require("fs"),path=require("path");
const root=process.argv[2];
const outPrefix=process.argv[3]||path.join(__dirname,"rip-dossier");
if(!root||!fs.existsSync(root)){console.error("pasta não encontrada: "+root);process.exit(1);}
const C=require(path.join(__dirname,"src","core","cloner.js"))();
const inv=[];
(function walk(d,rel){
 let list;try{list=fs.readdirSync(d,{withFileTypes:true});}catch(e){return;}
 for(const e of list){
  const r=rel?rel+"/"+e.name:e.name;
  const full=path.join(d,e.name);
  if(e.isDirectory()){if(!/^(\.|node_modules$|__macosx$)/i.test(e.name))walk(full,r);}
  else{let sz=0;try{sz=fs.statSync(full).size;}catch(err){}inv.push({path:r,size:sz});}
 }
})(root,"");
function readBytes(rel,max){
 const full=path.join(root,rel.split("/").join(path.sep));
 const fd=fs.openSync(full,"r");
 try{
  const sz=Math.min(max,fs.fstatSync(fd).size);
  const b=Buffer.alloc(sz);
  fs.readSync(fd,b,0,sz,0);
  return new Uint8Array(b);
 }finally{fs.closeSync(fd);}
}
const doss=C.deepDossier(inv,readBytes,{});
const mb=x=>(x/1048576).toFixed(1)+" MB";
const md=[];
md.push("# Dossiê de clonagem — "+root);
md.push("");
md.push("- Plataforma: **"+doss.platform+"** (confiança "+Math.round(doss.confidence*100)+"%)");
if(doss.unityVersion)md.push("- Motor: Unity **"+doss.unityVersion+"** (lido de `"+doss.unityVersionSource+"`)");
else md.push("- Motor: versão do Unity não detectada");
md.push("- Inventário: **"+doss.totals.files+" arquivos** ("+mb(doss.totals.bytes)+") · dados: "+doss.totals.dataFiles+" · analisados de perto: "+doss.totals.analyzed+" ("+doss.totals.coveragePct+"%)");
md.push("- Cenas: "+(doss.scenes.length?doss.scenes.join(", "):"nenhuma"));
md.push("- Assemblies Managed: "+doss.managed.length);
for(const asm of doss.assemblies){
 md.push("  - `"+asm.name+"` ("+mb(asm.size)+"): **"+asm.identifiers+" identificadores** · classes: "+asm.classes+" · métodos/campos: "+asm.metodosECampos+" · "+asm.userStrings+" textos (urls: "+asm.tiposTexto.urls+" · caminhos: "+asm.tiposTexto.caminhos+" · interface: "+asm.tiposTexto.interface+")");
}
md.push("");
md.push("## Categorias de arquivos");
for(const c of doss.categories)md.push("- "+c.grupo+": "+c.arquivos+" arquivo(s) — "+mb(c.bytes));
md.push("");
md.push("## Maiores arquivos de dados");
for(const d of doss.dataAssets.slice(0,10))md.push("- `"+d.path+"` — "+mb(d.size));
md.push("");
md.push("## "+doss.recipe.length+" passos para réplica/edição");
for(const s of doss.recipe)md.push(s);
md.push("");
let grafo=null;
try{
 grafo=C.graphFrom(doss,path.basename(root),Date.now());
 fs.writeFileSync(outPrefix+"-grafo.json",JSON.stringify(grafo,null,1));
 md.push("## Grafo de aprendizado");
 md.push("- "+grafo.nodes.length+" nós · "+grafo.edges.length+" arestas · 1 evento de evidência (validado no esquema rip-learning-graph/1)");
}catch(e){md.push("## Grafo de aprendizado");md.push("- não gerado: "+e.message);}
if(doss.warnings.length){md.push("");md.push("## Avisos");for(const w of doss.warnings)md.push("- "+w);}
md.push("");
md.push("_Gerado pelo Modo Pasta do RIP Studio (dossiê "+doss.schema+") em "+new Date(doss.generatedAt).toLocaleString()+"_");
fs.writeFileSync(outPrefix+".json",JSON.stringify(doss,null,1));
fs.writeFileSync(outPrefix+".md",md.join("\n"));
const ids=doss.assemblies.reduce((s,a)=>s+a.identifiers,0);
console.log("OK "+outPrefix+".json | arquivos="+doss.totals.files+" plataforma="+doss.platform+" versao="+(doss.unityVersion?doss.unityVersion+" ("+doss.unityVersionSource+")":"?")+" identificadores="+ids+" grafo="+(grafo?grafo.nodes.length+" nos":"não"));
