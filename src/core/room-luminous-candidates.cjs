"use strict";
const fs=require("node:fs"),{bounds}=require("./room-bounds-observer.cjs");
function propose(model){
 const b=bounds(model),h=b.bounds.max[1]-b.bounds.min[1],x=b.bounds.max[0]-b.bounds.min[0],z=b.bounds.max[2]-b.bounds.min[2],side=Math.min(x,z); if(!(h>0&&side>0))return [];
 const mats=model.mats??[],groups=new Map(),rootClusters=new Map();
 const emit=id=>Array.isArray(mats[id]?.emissao)&&mats[id].emissao.length>=3&&mats[id].emissao.some(v=>Number.isFinite(v)&&v>0.05);
 for(const n of b.nodes){
  if(!n.mats.some(emit)||!n.mats.some(id=>!emit(id)))continue;
  const dims=[...n.extents].sort((a,b)=>a-b),y=(n.bounds.min[1]-b.bounds.min[1])/h;
  if(dims[0]<=0||dims[2]/dims[0]>2.2||dims[2]>side*.12||y<.65)continue;
  if(n.parent<0){
   const k=dims.map(v=>Math.round(1000*v/side)).join(",")+":"+n.mats.slice().sort().join(",");
   if(!rootClusters.has(k))rootClusters.set(k,[]);rootClusters.get(k).push(n);continue;
  }
  if(!groups.has(n.parent))groups.set(n.parent,[]);groups.get(n.parent).push(n);
 }
 for(const rows of rootClusters.values()){
  if(rows.length<3)continue;
  const centers=rows.map(r=>[0,2].map(k=>(r.bounds.min[k]+r.bounds.max[k])/2));
  const span=[0,1].map(k=>Math.max(...centers.map(v=>v[k]))-Math.min(...centers.map(v=>v[k])));
  if(Math.min(...span)<=side*.02&&Math.max(...span)>side*.2)groups.set("raízes-alinhadas:"+rows[0].id,rows);
 }
 return [...groups].filter(([,rows])=>rows.length>=3).map(([parent,rows])=>({parent,ids:rows.map(n=>n.id),status:"candidato apenas",basis:["geometria compacta","repete em grupo elevado","mescla material emissivo e não emissivo"],native:false,needs:["classificação visual independente","referência nativa com intensidade verificada","teste ligado/desligado"]}));
}
if(require.main===module){const m=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));console.log(JSON.stringify(propose(m),null,2));}
module.exports={propose};