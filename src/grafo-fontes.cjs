"use strict";
/* Fontes de conhecimento do RIP para o grafo (sem Electron; testável).
   1) grafos que o próprio RIP gerou em disco (dossiês de extensão, mimetismo, comparações, mods);
   2) os repositórios do Doug em Documentos\GitHub (um nó por repositório + tecnologia + desafio ligado);
   3) pacote de intercâmbio para o cérebro NERAEL (arquivo JSON numa pasta de entrada, nunca o .ngb direto). */
const fs=require("node:fs"),path=require("node:path");
const slug=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"").slice(0,60)||"x";
const ler=p=>{try{return JSON.parse(fs.readFileSync(p,"utf8"));}catch{return null;}};
function grafosDoRIP(raiz){
 const out=[],pastas=[path.join(raiz,"documentos","dossies")];
 try{for(const m of fs.readdirSync(path.join(raiz,"mods")))pastas.push(path.join(raiz,"mods",m,"gerado"));}catch{}
 for(const p of pastas){let l=[];try{l=fs.readdirSync(p);}catch{}for(const f of l){if(!/grafo\.json$/i.test(f))continue;const g=ler(path.join(p,f));if(g&&g.schema==="rip-learning-graph/1")out.push({arquivo:path.join(p,f),grafo:g});}}
 return out;
}
const TEC=[["package.json","Node/JavaScript"],["requirements.txt","Python"],["pyproject.toml","Python"],["Cargo.toml","Rust"],["go.mod","Go"],["pom.xml","Java"],[".csproj","C#/.NET"],["index.html","Web estático"],["manifest.json","Extensão de navegador"],["Assets","Unity"]];
function grafoRepos(base,at,ligacoes){
 const t=at||Date.now(),nodes=[{id:"projeto:rip-studio",type:"projeto",label:"RIP Studio",count:1,last:t}],edges=[],nos=new Set(["projeto:rip-studio"]);
 const add=(id,type,label)=>{if(!nos.has(id)){nodes.push({id,type,label:String(label).slice(0,100),count:1,last:t});nos.add(id);}return id;};
 let repos=[];try{repos=fs.readdirSync(base,{withFileTypes:true}).filter(d=>{if(d.name.startsWith(".")||d.name.startsWith("_"))return false;try{return fs.statSync(path.join(base,d.name)).isDirectory();}catch{return false;}});}catch{}
 for(const d of repos.slice(0,400)){
  const dir=path.join(base,d.name);let itens=[];try{itens=fs.readdirSync(dir);}catch{continue;}
  if(!itens.length)continue;
  const P=add("projeto:repo-"+slug(d.name),"projeto",d.name);
  edges.push({from:"projeto:rip-studio",to:P,type:"conhece-repositorio",count:1,last:t});
  for(const [arq,tec] of TEC)if(itens.some(i=>i===arq||(arq.startsWith(".")&&i.endsWith(arq)))){const T=add("tema:tecnologia/"+slug(tec),"tema",tec);edges.push({from:P,to:T,type:"usa",count:1,last:t});}
  if(itens.includes(".git"))edges.push({from:P,to:add("tema:git","tema","Repositório git"),type:"versionado-em",count:1,last:t});
 }
 for(const [repo,alvo,tipo] of ligacoes||[]){const P="projeto:repo-"+slug(repo);if(nos.has(P))add(alvo,"projeto",alvo.slice(8));if(nos.has(P)&&nos.has(alvo))edges.push({from:alvo,to:P,type:tipo,count:1,last:t});}
 return {schema:"rip-learning-graph/1",version:1,enabled:true,nodes,edges,events:[{id:"ev-repos-"+t.toString(36),kind:"evidence",at:t,nodes:["projeto:rip-studio"],outcome:repos.length+" repositórios lidos",source:"rip:repositorios"}]};
}
/* Pacote para o NERAEL: nós e arestas com rótulos legíveis, no formato de intercâmbio (não é o GEP/.ngb nativo). */
function pacoteNerael(grafo,origem){
 return {formato:"rip-intercambio-nerael/1",gerado_em:new Date().toISOString(),origem:origem||"RIP Studio",
  aviso:"Pacote de intercâmbio: não altera o cérebro sozinho. O NERAEL importa quando o Douglas mandar (área sugerida: 'conhecimento RIP').",
  area_sugerida:"conhecimento_rip",
  nos:grafo.nodes.map(n=>({id:"RIP_"+n.id.replace(/[^A-Za-z0-9_]/g,"_").toUpperCase().slice(0,120),tipo:n.type,rotulo:n.label,vezes:n.count})),
  arestas:grafo.edges.map(e=>({de:"RIP_"+e.from.replace(/[^A-Za-z0-9_]/g,"_").toUpperCase().slice(0,120),para:"RIP_"+e.to.replace(/[^A-Za-z0-9_]/g,"_").toUpperCase().slice(0,120),tipo:e.type,peso:e.count})),
  contagem:{nos:grafo.nodes.length,arestas:grafo.edges.length,eventos:grafo.events.length}};
}
module.exports={grafosDoRIP,grafoRepos,pacoteNerael,slug};
