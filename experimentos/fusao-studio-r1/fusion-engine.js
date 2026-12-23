'use strict';
(function(g){
const clone=x=>JSON.parse(JSON.stringify(x));
const textKey=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
function validateSource(s){
 if(!s||s.schema!=='fusion.source/1'||typeof s.id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(s.id)||typeof s.name!=='string'||s.name.length>80||!Array.isArray(s.nodes)||!s.nodes.length||s.nodes.length>80)throw Error('Referência JSON inválida.');
 const ids=new Set();return {schema:s.schema,id:s.id,name:s.name,nodes:s.nodes.map(n=>{
  if(!n||typeof n.id!=='string'||!/^[A-Za-z0-9_-]{1,60}$/.test(n.id)||ids.has(n.id)||typeof n.role!=='string'||!/^(?:acao|navegacao|controle|container|texto|campo:(?:email|password|tel|search|url|text)|imagem|outro)$/.test(n.role)||typeof n.text!=='string'||!textKey(n.text)||n.text.length>100||!Array.isArray(n.box)||n.box.length!==4||!n.box.every(finite)||n.box[0]<0||n.box[1]<0||n.box[2]<=0||n.box[3]<=0||n.box[0]+n.box[2]>1.000001||n.box[1]+n.box[3]>1.000001||!/^#[0-9a-f]{6}$/i.test(n.color)||(n.parent!=null&&(typeof n.parent!=='string'||n.parent.length>60)))throw Error('Elemento anotado inválido.');
  ids.add(n.id);return {id:n.id,role:n.role,text:n.text,box:n.box.slice(),color:n.color,parent:n.parent||null,source:s.id};
 })};
}
const nodeRef=n=>n.source+':'+n.id;
const chooseEqual=(a,b)=>a.text===b.text&&a.color===b.color&&a.box.every((v,i)=>Math.abs(v-b.box[i])<1e-8);
function analyse(inputs){
 if(!Array.isArray(inputs)||inputs.length<2||inputs.length>6)throw Error('Use 2–6 referências.');
 const src=inputs.map(validateSource),ids=src.map(s=>s.id);
 if(new Set(ids).size!==ids.length)throw Error('ID de referência repetido.');
 const all=src.flatMap(s=>s.nodes);if(all.length>240)throw Error('Limite de 240 elementos.');
 const groups=new Map(),roles=new Map();
 for(const n of all){const t=textKey(n.text),k=n.role+'|'+t;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);if(!roles.has(t))roles.set(t,new Set());roles.get(t).add(n.role)}
 const units=[],conflicts=[];
 for(const [k,ns] of [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0]))){
  const repeated=new Set(ns.map(n=>n.source)).size<ns.length;
  if(repeated){
    conflicts.push({id:'duplicate:'+k,kind:'ambiguous',label:ns[0].text,options:[{id:'keep_separate',name:'Preservar separadamente'}],refs:ns.map(nodeRef)});
    for(const n of ns)units.push({id:'unique:'+nodeRef(n),variants:[n],refs:[nodeRef(n)]});
  }else{
    const id='semantic:'+k;
    units.push({id,variants:ns,refs:ns.map(nodeRef)});
    if(ns.length>1&&!ns.every(n=>chooseEqual(n,ns[0])))conflicts.push({id,kind:'variant',label:ns[0].text,options:ns.map(n=>({id:nodeRef(n),name:'Usar '+n.source+' · '+n.color})),refs:ns.map(nodeRef)});
  }
 }
 for(const [t,r] of roles)if(r.size>1)conflicts.push({id:'role:'+t,kind:'semantic',label:t,options:[{id:'keep_separate',name:'Preservar papéis distintos'}],refs:all.filter(n=>textKey(n.text)===t).map(nodeRef)});
 return {schema:'fusion.analysis/1',sources:src,units,conflicts,readCount:all.length};
}
function resolve(analysis,choices={},edits={}){
 const nodes=[],issues=[];
 for(const c of analysis.conflicts)if(!c.options.some(o=>o.id===choices[c.id]))issues.push({code:'unresolved',id:c.id,message:'Resolver: '+c.label+' ('+c.kind+')'});
 for(const u of analysis.units){
  const v=u.variants.find(n=>nodeRef(n)===choices[u.id])||u.variants[0],n={id:u.id,role:v.role,text:v.text,box:v.box.slice(),color:v.color,refs:u.refs.slice(),selected:nodeRef(v)};
  if(edits[u.id]){
   const e=edits[u.id];
   if(typeof e.text!=='string'||!textKey(e.text)||e.text.length>100||!Array.isArray(e.box)||e.box.length!==4||!e.box.every(finite)||e.box[0]<0||e.box[1]<0||e.box[2]<=0||e.box[3]<=0||e.box[0]+e.box[2]>1.000001||e.box[1]+e.box[3]>1.000001||!/^#[0-9a-f]{6}$/i.test(e.color))issues.push({code:'invalid_edit',id:u.id,message:'Ajuste fora do quadro: '+n.text});
   else Object.assign(n,{text:e.text,box:e.box.slice(),color:e.color});
  }
  nodes.push(n);
 }
 function overlap(a,b){
  const [x,y,w,h]=a.box,[u,v,s,t]=b.box;const inter=Math.max(0,Math.min(x+w,u+s)-Math.max(x,u))*Math.max(0,Math.min(y+h,v+t)-Math.max(y,v));
  const min=Math.min(w*h,s*t);if(inter<=1e-7)return false;
  if((a.role==='container'||b.role==='container')&&inter/min>=.95&&(a.role==='container'?w*h>=s*t*1.25:s*t>=w*h*1.25))return false;
  return inter/min>.12;
 }
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)if(overlap(nodes[i],nodes[j]))issues.push({code:'overlap',id:nodes[i].id+'~'+nodes[j].id,first:nodes[i].id,second:nodes[j].id,message:'Sobreposição: '+nodes[i].text+' / '+nodes[j].text});
 return {schema:'fusion.proposal/1',nodes,issues,ready:issues.length===0,readCount:analysis.readCount,uniqueCount:nodes.length,sourceIds:analysis.sources.map(s=>s.id),scope:'declared_visual_layout_only_no_behavior'};
}
function attempt(history,result){
 if(!Array.isArray(history)||history.length>99)throw Error('Histórico no limite.');
 const snapshot={number:history.length+1,ready:result.ready,feedback:clone(result.issues),proposal:clone(result.nodes)};
 return [...clone(history),snapshot];
}
function retry(analysis,choices,edits,history){
 const before=resolve(analysis,choices,edits),log=attempt(history,before);
 if(before.ready)return {edits:clone(edits),history:log,proposal:before,state:'already_reviewable',feedback:'Nenhuma pendência geométrica.'};
 if(before.issues.some(i=>i.code!=='overlap'))return {edits:clone(edits),history:log,proposal:before,state:'abstain_semantic',feedback:'Resolva manualmente os conflitos/ajustes inválidos antes de reposicionar.'};
 // Deterministic bounded proposal: move one editable node, preserve labels/roles/provenance.
 if(before.nodes.length>40)return {edits:clone(edits),history:log,proposal:before,state:'abstain_budget',feedback:'Ajuste automático limitado a 40 elementos; revise manualmente.'};
 const first=before.issues[0],pair=before.nodes.filter(n=>[first.first,first.second].includes(n.id));
 pair.sort((a,b)=>a.refs.length-b.refs.length||a.id.localeCompare(b.id));
 for(const n of pair){
  const [x,y,w,h]=n.box;let best=null;
  for(let iy=0;iy<=50;iy++)for(let ix=0;ix<=50;ix++){
   const nx=ix/50,ny=iy/50;if(nx+w>1.000001||ny+h>1.000001)continue;
   const dist=Math.abs(nx-x)+Math.abs(ny-y);if(dist<1e-9||best&&dist>=best.dist)continue;
   const next={...clone(edits),[n.id]:{text:n.text,color:n.color,box:[nx,ny,w,h]}},p=resolve(analysis,choices,next);
   if(p.issues.length<before.issues.length&&p.issues.every(q=>q.code==='overlap'))best={dist,next,p};
  }
  if(best)return {edits:best.next,history:log,proposal:best.p,state:'geometry_candidate',feedback:'Proposta de ajuste: '+n.text+'; '+before.issues.length+' → '+best.p.issues.length+' pendências. Confira antes de exportar.'};
 }
 return {edits:clone(edits),history:log,proposal:before,state:'abstain_geometry',feedback:'Não foi encontrado ajuste menor no quadro. Escolha posição manualmente.'};
}
function exportContract(r,rip){
 if(!r.ready||!rip)throw Error('Resolva os conflitos e valide antes de exportar.');
 const cells=r.nodes.map(n=>rip.cell({x:n.box[0]*100,y:n.box[1]*100,w:n.box[2]*100,h:n.box[3]*100,text:n.text,color:n.color}));
 const project=rip.project({schema:'rip-project/1',graph:{nodes:[],edges:[]},cells,code:''});
 return {schema:'fusion.rip-review/1',semantic:clone(r),ripProject:project,htmlPreview:rip.exportHtml(cells),executed:false,homologated:false};
}
const api={validateSource,analyse,resolve,attempt,retry,exportContract,textKey};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.FusionEngine=api;
})(globalThis);
