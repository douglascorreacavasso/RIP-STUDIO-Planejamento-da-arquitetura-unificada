"use strict";
function createAdvanced(C){
 // Demand-driven mode is separate from the original eager executor; all structural checks remain mandatory.
 function executeDemand(graph){
  const {nodes,incoming,order}=C.validate(graph),memo=new Map(),trace=[],decisions=[];
  const roots=order.filter(id=>nodes.get(id).kind==="output");if(!roots.length)throw Error("Fluxo sob demanda exige saída explícita");
  function visit(id){
   if(memo.has(id))return memo.get(id);
   const n=nodes.get(id),dep=p=>visit(incoming.get(id).get(p));let value;
   if(n.kind==="constant")value=n.value;
   else if(n.kind==="choose"){const a=dep("a");if(typeof a!=="boolean")throw Error("Seleção exige condição booleana");const port=a?"b":"c";decisions.push({id,port});value=dep(port);}
   else {
    const ports=C.kinds[n.kind],inputs=ports.map((p,i)=>({id:"p"+i,kind:"constant",value:dep(p)}));
    value=C.execute({nodes:[...inputs,{id:"f",kind:n.kind}],edges:ports.map((p,i)=>({from:"p"+i,to:"f",port:p}))}).trace.at(-1).value;
   }
   memo.set(id,value);trace.push({id,kind:n.kind,value});return value;
  }
  roots.forEach(visit);
  return {outputs:trace.filter(x=>x.kind==="output"),trace,decisions,skipped:order.filter(id=>!memo.has(id))};
 }
 function compareModes(graph){
  const run=fn=>{try{const r=fn(graph);return {ok:true,outputs:r.outputs,executed:r.trace.length,skipped:r.skipped||[]};}catch(e){return {ok:false,error:e.message};}};
  const eager=run(C.execute),demand=run(executeDemand);
  const comparable=eager.ok&&demand.ok;
  const equivalent=comparable?eager.outputs.length===demand.outputs.length&&eager.outputs.every(x=>demand.outputs.some(y=>y.id===x.id&&Object.is(y.value,x.value))):null;
  return {eager,demand,equivalent,verdict:equivalent===true?"equivalente nesta entrada":equivalent===false?"divergência":"não comparável"};
 }
 // Local image hypothesis: connected foreground regions over a nearly uniform background.
 function detectRegions(width,height,rgba,options={}){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||width*height>1024*1024||!(rgba instanceof Uint8Array||rgba instanceof Uint8ClampedArray)||rgba.length!==width*height*4)throw Error("Imagem RGBA inválida ou acima do limite");
  const threshold=options.threshold??45,minArea=options.minArea??24,limit=options.limit??80;
  if(!Number.isFinite(threshold)||threshold<5||threshold>255||!Number.isInteger(minArea)||minArea<4||!Number.isInteger(limit)||limit<1||limit>200)throw Error("Parâmetros inválidos");
  const corners=[0,width-1,(height-1)*width,height*width-1].map(i=>Array.from(rgba.subarray(i*4,i*4+3)));
  const bg=options.background??[0,1,2].map(c=>{const a=corners.map(x=>x[c]).sort((a,b)=>a-b);return Math.round((a[1]+a[2])/2);});
  if(!Array.isArray(bg)||bg.length!==3||!bg.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error("Fundo RGB inválido");
  const n=width*height,mask=new Uint8Array(n),q=new Int32Array(n),regions=[];
  for(let i=0;i<n;i++){const k=i*4;mask[i]=rgba[k+3]>=128&&Math.max(...bg.map((v,j)=>Math.abs(v-rgba[k+j])))>=threshold?1:0;}
  for(let i=0;i<n;i++){
   if(mask[i]!==1)continue;let head=0,tail=0,x0=width,y0=height,x1=0,y1=0,r=0,g=0,b=0;
   const push=j=>{if(mask[j]===1){mask[j]=2;q[tail++]=j;}};push(i);
   while(head<tail){const j=q[head++],x=j%width,y=Math.floor(j/width),k=j*4;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);r+=rgba[k];g+=rgba[k+1];b+=rgba[k+2];if(x>0)push(j-1);if(x+1<width)push(j+1);if(y>0)push(j-width);if(y+1<height)push(j+width);}
   const w=x1-x0+1,h=y1-y0+1;if(tail<minArea||w<3||h<3||w*h>n*.9)continue;
   const color="#"+[r,g,b].map(v=>Math.round(v/tail).toString(16).padStart(2,"0")).join("");
   regions.push({x:x0/width*100,y:y0/height*100,w:w/width*100,h:h/height*100,color,pixels:tail,fill:tail/(w*h),status:"hipótese visual"});
  }
  return {background:bg,regions:regions.sort((a,b)=>b.pixels-a.pixels||a.y-b.y||a.x-b.x).slice(0,limit),totalCandidates:regions.length};
 }
 function overlap(a,b){const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),i=w*h;return i/(a.w*a.h+b.w*b.h-i||1);}
 function mergeRegions(existing,regions){
  if(!Array.isArray(existing)||!Array.isArray(regions)||existing.length>500||regions.length>200)throw Error("Limite de células");
  const cells=existing.map(C.cell);let added=0;
  for(const r of regions){if(cells.length>=500)break;const c=C.cell({...r,text:"Região sugerida"});if(cells.some(x=>overlap(x,c)>.75))continue;cells.push(c);added++;}
  return {cells,added};
 }
 // A typed evidence graph, scoped to the currently inspected workflow. No user values in the graph.
 function evidenceGraph(graph){
  const {nodes,incoming}=C.validate(graph),vertices=[],edges=[];
  const add=(id,type,label)=>vertices.push({id,type,label});
  for(const [id,n] of nodes){add("node:"+id,"component",n.kind);for(const [port,from] of incoming.get(id))edges.push({from:"node:"+from,to:"node:"+id,type:"feeds",port});}
  const cmp=compareModes(graph);add("exp:eager","experiment","execução integral");add("exp:demand","experiment","execução sob demanda");add("claim:equivalence","hypothesis","saídas equivalentes na entrada atual");
  for(const k of ["eager","demand"]){const r=cmp[k];add("evidence:"+k,"evidence",r.ok?"execução concluída":"execução rejeitada");edges.push({from:"exp:"+k,to:"evidence:"+k,type:"produces"});edges.push({from:"evidence:"+k,to:"claim:equivalence",type:"informs"});}
  if(cmp.equivalent!==null)edges.push({from:"exp:demand",to:"claim:equivalence",type:cmp.equivalent?"supports":"contradicts"});
  const isolated=vertices.filter(v=>!edges.some(e=>e.from===v.id||e.to===v.id)).map(v=>v.id);
  return {schema:"rip-evidence/1",vertices,edges,isolated,verdict:cmp.verdict,scope:"uma entrada; sem generalização"};
 }
 function classifyFiles(entries){
  if(!Array.isArray(entries)||entries.length>5000)throw Error("Inventário inválido");
  const out={source:0,tests:0,docs:0,config:0,assets:0,binary:0,other:0},languages=Object.create(null);
  const extMap={js:"JavaScript",mjs:"JavaScript",cjs:"JavaScript",ts:"TypeScript",tsx:"TypeScript",jsx:"JavaScript",py:"Python",cs:"C#",java:"Java",rs:"Rust",go:"Go",cpp:"C++",c:"C",html:"HTML",css:"CSS",sql:"SQL",dart:"Dart",gd:"GDScript"};
  for(const e of entries){if(!e||typeof e.path!=="string"||e.path.length>2048||!Number.isSafeInteger(e.size)||e.size<0)throw Error("Metadados inválidos");const p=e.path.toLowerCase(),name=p.split("/").at(-1),ext=name.split(".").at(-1);
   if(/(^|\/)(tests?|testes|spec)(\/|$)/.test(p)||/\.(test|spec)\./.test(name))out.tests++;
   else if(/^(readme|changelog|license)/.test(name)||["md","rst","docx","pdf"].includes(ext))out.docs++;
   else if(["json","toml","yaml","yml","ini","lock","xml"].includes(ext))out.config++;
   else if(Object.hasOwn(extMap,ext)){out.source++;const l=extMap[ext];languages[l]=(languages[l]||0)+1;}
   else if(["png","jpg","jpeg","svg","webp","wav","mp3","mp4","ttf","woff2","obj","stl"].includes(ext))out.assets++;
   else if(["exe","dll","so","dylib","bin","msi","apk"].includes(ext))out.binary++;
   else out.other++;
  }
  return {total:entries.length,categories:out,languages,scope:"classificação por nome/extensão, não análise de código"};
 }
 return {executeDemand,compareModes,detectRegions,mergeRegions,evidenceGraph,classifyFiles};
}
const RIPAdvanced=createAdvanced(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPAdvanced;else globalThis.RIPAdvanced=RIPAdvanced;
