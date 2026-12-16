"use strict";
function createWeb(C){
 const num=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
 const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
 const tags=t=>typeof t==="string"&&/^[a-z][a-z0-9-]{0,39}$/.test(t);
 function normalize(raw){
  if(!raw||raw.schema!=="rip-web-group/1"||!raw.viewport||!num(raw.viewport.width,1,20000)||!num(raw.viewport.height,1,20000)||!Array.isArray(raw.elements)||raw.elements.length<1||raw.elements.length>60)throw Error("Captura web inválida");
  const viewport={width:raw.viewport.width,height:raw.viewport.height},ids=new Set();
  const elements=raw.elements.map(e=>{
   if(!e||typeof e.id!=="string"||!/^e[1-9][0-9]{0,2}$/.test(e.id)||ids.has(e.id)||!tags(e.tag)||!e.rect)throw Error("Elemento inválido");
   ids.add(e.id);const {x,y,width,height}=e.rect;if(!num(x,-100000,100000)||!num(y,-100000,100000)||!num(width,0.01,100000)||!num(height,0.01,100000))throw Error("Geometria inválida");
   const styles=e.style??{};if(!styles||typeof styles!=="object"||Array.isArray(styles))throw Error("Estilo inválido");
   const style={};for(const k of ["background","foreground"])if(hex(styles[k]))style[k]=styles[k].toLowerCase();
   for(const [k,max] of [["fontSize",200],["radius",1000],["borderWidth",100]])if(num(styles[k],0,max))style[k]=styles[k];
   if(["block","inline","inline-block","flex","inline-flex","grid","inline-grid","table","list-item","contents"].includes(styles.display))style.display=styles.display;
   if(e.parent!==null&&typeof e.parent!=="string")throw Error("Pai inválido");
   return {id:e.id,parent:e.parent,tag:e.tag,rect:{x,y,width,height},style};
  });
  const map=new Map(elements.map(e=>[e.id,e]));
  for(const e of elements){let parent=e.parent;const seen=new Set([e.id]);while(parent!==null){if(!map.has(parent)||seen.has(parent))throw Error("Hierarquia inválida ou cíclica");seen.add(parent);parent=map.get(parent).parent;}}
  return {schema:"rip-web-group/1",viewport,elements};
 }
 function preview(raw){
  if(raw?.schema==="rip-web-cell/1")return {schema:"rip-web-preview/1",cells:[C.importCell(raw)],report:[{tag:String(raw.tag??"elemento").slice(0,40),status:"captura v1"}],skipped:0};
  const capture=normalize(raw),cells=[],report=[];let skipped=0;
  for(const e of capture.elements){
   const r=e.rect,v=capture.viewport;
   const clipped={x:Math.max(0,r.x),y:Math.max(0,r.y),right:Math.min(v.width,r.x+r.width),bottom:Math.min(v.height,r.y+r.height)};
   if(clipped.right<=clipped.x||clipped.bottom<=clipped.y){skipped++;report.push({id:e.id,tag:e.tag,parent:e.parent,status:"fora da área visível",style:e.style});continue;}
   const c=C.cell({x:clipped.x/v.width*100,y:clipped.y/v.height*100,w:(clipped.right-clipped.x)/v.width*100,h:(clipped.bottom-clipped.y)/v.height*100,text:e.tag,color:e.style.background??"#227cbd"});cells.push(c);
   report.push({id:e.id,tag:e.tag,parent:e.parent,status:"célula proposta",style:e.style,cellIndex:cells.length-1});
  }
  return {schema:"rip-web-preview/1",cells,report,skipped};
 }
 function insert(existing,raw){
  if(!Array.isArray(existing)||existing.length>500)throw Error("Células inválidas");const p=preview(raw);
  if(!p.cells.length)throw Error("Nenhuma célula visível");
  if(existing.length+p.cells.length>500)throw Error("Limite de 500 células; nenhuma importada");
  return {cells:[...existing.map(C.cell),...p.cells],added:p.cells.length,skipped:p.skipped};
 }
 const sample=()=>({schema:"rip-web-group/1",viewport:{width:1000,height:600},elements:[
 {id:"e1",parent:null,tag:"section",rect:{x:100,y:100,width:800,height:400},style:{background:"#26354c",display:"flex",radius:10}},
 {id:"e2",parent:"e1",tag:"button",rect:{x:140,y:140,width:240,height:60},style:{background:"#227cbd",foreground:"#ffffff",fontSize:16}},
 {id:"e3",parent:"e1",tag:"article",rect:{x:140,y:240,width:660,height:180},style:{background:"#344661",display:"block"}}]});
 return {normalize,preview,insert,sample};
}
const RIPWebCapture=createWeb(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPWebCapture;else globalThis.RIPWebCapture=RIPWebCapture;
