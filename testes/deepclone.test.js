"use strict";
/* Testes do Modo Pasta (dossiê profundo v2 + grafo) do clonador — core/cloner.js. Pasta sintética, sem disco. */
const C=require("../src/core/cloner.js")();
const LG=require("../src/core/learning-graph.js")();
const rows=[];const test=(name,fn)=>{try{if(fn()!==true)throw Error("resultado inesperado");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:String(e.message)});}};
const reject=fn=>{try{fn();return false;}catch{return true;}};
const enc=s=>new Uint8Array(Buffer.from(s,"latin1"));
function jogo(over={}){
 const bytes={"Jogo_Data/globalgamemanagers":enc("\x00\x00\x00\x002022.3.10f1\x00resto"),"Jogo.exe":enc("MZ...nada"),...over.bytes};
 const files=[{path:"Jogo.exe",size:650000},{path:"UnityPlayer.dll",size:30000000},{path:"Jogo_Data/globalgamemanagers",size:64},
  {path:"Jogo_Data/level0",size:100},{path:"Jogo_Data/level1",size:100},{path:"Jogo_Data/level2",size:100},
  {path:"Jogo_Data/Managed/Assembly-CSharp.dll",size:300},{path:"Jogo_Data/Managed/UnityEngine.dll",size:200},
  {path:"Jogo_Data/sharedassets0.assets",size:9000},{path:"Jogo_Data/resources.assets",size:5000},{path:"Jogo_Data/music.bank",size:4000},...(over.files||[])];
 const read=(p,max)=>{const b=bytes[p];if(!b)throw Error("sem bytes");return b.subarray(0,max);};
 return {files:over.semGgm?files.filter(f=>!/globalgamemanagers$/.test(f.path)):files,read};
}
const j=jogo(),d=C.deepDossier(j.files,j.read,{});
test("dossiê no esquema v2",()=>d.schema==="rip-clone-dossier/2");
test("plataforma Unity detectada",()=>/Unity/.test(d.platform));
test("versão lida do globalgamemanagers",()=>d.unityVersion==="2022.3.10f1"&&d.unityVersionSource==="globalgamemanagers");
test("cenas em ordem",()=>JSON.stringify(d.scenes)==='["level0","level1","level2"]');
test("assemblies Managed listados",()=>d.managed.length===2);
test("inventário 100% contado",()=>d.totals.files===j.files.length);
test("dados ordenados por tamanho",()=>d.dataAssets.length>=2&&d.dataAssets[0].size>=d.dataAssets[1].size);
test("categorias presentes",()=>Array.isArray(d.categories)&&d.categories.length>0&&d.categories.every(c=>c.grupo&&c.arquivos>=1));
test("receita gerada",()=>Array.isArray(d.recipe)&&d.recipe.length>=1);
test("assembly corrompido vira aviso, não erro",()=>Array.isArray(d.warnings));
const alt=jogo({bytes:{"Jogo_Data/globalgamemanagers":enc("lixo sem versao"),"Jogo_Data/app.info":enc("Empresa\nJogo 2021.3.33f1")},files:[{path:"Jogo_Data/app.info",size:30}]});
const da=C.deepDossier(alt.files,alt.read,{});
test("fonte alternativa app.info usada",()=>da.unityVersion==="2021.3.33f1"&&da.unityVersionSource==="app.info");
test("aviso quando cabeçalho não tem versão",()=>da.warnings.some(w=>/globalgamemanagers/.test(w)));
const bc=jogo({bytes:{"Jogo_Data/globalgamemanagers":enc("x"),"Jogo_Data/boot.config":enc("gfx-enable=1\nplayer-connection 2020.3.1f1")},files:[{path:"Jogo_Data/boot.config",size:40}]});
test("fonte alternativa boot.config usada",()=>C.deepDossier(bc.files,bc.read,{}).unityVersionSource==="boot.config");
const ex=jogo({semGgm:true,bytes:{"Jogo.exe":enc("MZ....2019.4.40f1....")}});
test("sem globalgamemanagers a versão vem do .exe",()=>C.deepDossier(ex.files,ex.read,{}).unityVersion==="2019.4.40f1");
test("readBytes ausente rejeitado",()=>reject(()=>C.deepDossier(j.files,null,{})));
test("inventário inválido rejeitado",()=>reject(()=>C.deepDossier("x",j.read,{})));
test("leitor que lança não derruba o dossiê",()=>C.deepDossier(j.files,()=>{throw Error("io");},{}).schema==="rip-clone-dossier/2");
const g=C.graphFrom(d,"Jogo Teste",1700000000000);
test("grafo tem nó projeto e aula",()=>g.nodes.some(n=>n.type==="projeto")&&g.nodes.some(n=>n.type==="aula"));
test("grafo liga cenas ao projeto",()=>g.edges.filter(e=>e.type==="cena").length===3);
test("grafo aceito pelo restore do grafo de aprendizado",()=>{const r=LG.restore(g);return r.nodes.length===g.nodes.length;});
test("graphFrom exige dossiê v2",()=>reject(()=>C.graphFrom({schema:"x"},"a",1)));
test("nativo C/C++ com .sln não vira .NET",()=>C.detect([{path:"httrack.exe",size:1},{path:"mfc90.dll",size:1},{path:"src_win/WinHTTrack.sln",size:1},...["a","b","c","d","e"].map(x=>({path:"src/"+x+".c",size:1}))]).platform==="Nativo C/C++ (Win32)");
test(".sln com .cs continua .NET",()=>C.detect([{path:"App.sln",size:1},{path:"Program.cs",size:1}]).platform===".NET");
test("binário MFC sem fonte é nativo",()=>C.detect([{path:"app.exe",size:1},{path:"mfc140u.dll",size:1}]).platform==="Nativo C/C++ (Win32)");
const fails=rows.filter(r=>!r.ok);
for(const r of rows)console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.ok?"":" :: "+r.error));
console.log(rows.length-fails.length+" testes aprovados");
if(fails.length)process.exit(1);
