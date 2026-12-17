"use strict";
function createTracking(V){
 function associate(a,b,options={}){
  const max=options.maxDistance??30,margin=options.margin??0.04;
  if(!Number.isFinite(max)||max<1||max>100||!Number.isFinite(margin)||margin<0||margin>1)throw Error("Parâmetros de rastreamento inválidos");
  const valid=r=>r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=100.000001&&r.y+r.h<=100.000001&&/^#[0-9a-f]{6}$/i.test(r.color);
  if(!Array.isArray(a)||!Array.isArray(b)||a.length>80||b.length>80||!a.every(valid)||!b.every(valid))throw Error("Regiões inválidas");
  const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
  const score=(x,y)=>{
   const d=Math.hypot(x.x+x.w/2-y.x-y.w/2,x.y+x.h/2-y.y-y.h/2);
   const size=Math.min(x.w*x.h,y.w*y.h)/Math.max(x.w*x.h,y.w*y.h);
   const c=rgb(x.color),e=rgb(y.color),color=Math.max(...c.map((v,i)=>Math.abs(v-e[i])));
   if(d>max||size<0.5||color>80)return null;
   return d/max+0.5*(1-size)+0.5*color/255;
  };
  const matrix=a.map(x=>b.map(y=>score(x,y)));
  function best(xs){const ranked=xs.map((v,i)=>({v,i})).filter(x=>x.v!==null).sort((x,y)=>x.v-y.v||x.i-y.i);return ranked.length&&(!ranked[1]||ranked[1].v-ranked[0].v>margin)?ranked[0].i:null;}
  const forward=matrix.map(best),back=b.map((_,j)=>best(matrix.map(row=>row[j])));
  const matches=forward.flatMap((j,i)=>j!==null&&back[j]===i?[{from:i,to:j,cost:matrix[i][j]}]:[]);
  const usedA=new Set(matches.map(x=>x.from)),usedB=new Set(matches.map(x=>x.to));
  return {matches,unmatchedA:a.map((_,i)=>i).filter(i=>!usedA.has(i)),unmatchedB:b.map((_,i)=>i).filter(i=>!usedB.has(i))};
 }
 function track(frames,options={}){
  if(!Array.isArray(frames)||frames.length<2||frames.length>12)throw Error("Use 2–12 quadros");
  const first=V.frame(frames[0]);if(first.width*first.height*frames.length>4000000)throw Error("Orçamento de pixels excedido");
  let last=-1;const regions=frames.map(f=>{V.frame(f);if(f.width!==first.width||f.height!==first.height||!Number.isFinite(f.time)||f.time<0||f.time<=last)throw Error("Quadros incompatíveis ou fora de ordem");last=f.time;const r=V.regions(f,{threshold:options.threshold??45,minArea:options.minArea??24,limit:80});if(r.totalCandidates>80)throw Error("Mais de 80 regiões em um quadro; ajuste o limiar");return r.regions.map(({x,y,w,h,color,pixels})=>({x,y,w,h,color,pixels}));});
  let next=1,active=regions[0].map(r=>({id:next++,region:r}));const tracks=active.map(x=>({id:x.id,observations:[{frame:0,time:frames[0].time,...x.region}]})),transitions=[];
  for(let i=1;i<frames.length;i++){
   const result=associate(active.map(x=>x.region),regions[i],options),current=Array(regions[i].length),events=[];
   for(const m of result.matches){const old=active[m.from],r=regions[i][m.to];current[m.to]={id:old.id,region:r};tracks[old.id-1].observations.push({frame:i,time:frames[i].time,...r});events.push({id:old.id,event:"associação-hipotética",dx:r.x-old.region.x,dy:r.y-old.region.y,cost:m.cost});}
   for(const j of result.unmatchedA)events.push({id:active[j].id,event:"sem-correspondência"});
   for(const j of result.unmatchedB){const r=regions[i][j],id=next++;current[j]={id,region:r};tracks.push({id,observations:[{frame:i,time:frames[i].time,...r}]});events.push({id,event:"nova-região"});}
   transitions.push({from:frames[i-1].time,to:frames[i].time,events});active=current;
  }
  return {schema:"rip-region-tracks/1",frames:frames.length,tracks,transitions,scope:"Associação geométrica e cromática hipotética entre quadros consecutivos; fundo quase uniforme, sem reidentificação após oclusão, sem identidade semântica ou inferência de eventos reais."};
 }
 return {associate,track};
}
const RIPTracking=createTracking(typeof module!=="undefined"&&module.exports?require("./vision.js"):globalThis.RIPVision);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPTracking;else globalThis.RIPTracking=RIPTracking;
