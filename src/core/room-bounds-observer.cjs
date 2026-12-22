"use strict";
const fs=require("node:fs");
function bounds(model){
if(!Array.isArray(model.nos)||!Array.isArray(model.malhas)||model.nos.length>10000)throw Error("Modelo sem contrato rmodelo.");
const vectors=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const ms=model.nos.map(n=>{const q=n.r;if(!vectors(n.t)||!vectors(n.s)||!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.abs(Math.hypot(...q)-1)>1e-3)throw Error("TRS inválida");
const [x,y,z,w]=q;const A=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];
return {a:A.map(row=>row.map((v,i)=>v*n.s[i])),t:n.t,p:n.pai};});
function mul(A,v){return A.map(r=>r.reduce((s,x,i)=>s+x*v[i],0));}
const memo=new Map(),active=new Set();
function world(i){if(memo.has(i))return memo.get(i);if(active.has(i)||!ms[i])throw Error("Hierarquia inválida.");active.add(i);const m=ms[i];let r=m;if(m.p!==-1){const p=world(m.p);const t=mul(p.a,m.t).map((v,k)=>v+p.t[k]);const cols=[0,1,2].map(k=>mul(p.a,m.a.map(r=>r[k])));r={a:cols[0].map((_,k)=>cols.map(c=>c[k])),t};}active.delete(i);memo.set(i,r);return r;}
const global={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
function update(obj,x){for(let i=0;i<3;i++){obj.min[i]=Math.min(obj.min[i],x[i]);obj.max[i]=Math.max(obj.max[i],x[i]);}}
let nverts=0;
const nodes=model.nos.map((n,id)=>{const w=world(id),m=model.malhas[n.malha];if(!Array.isArray(m)||m.length===0)return null;const b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};const mats=new Set();
for(const p of m){if(!Array.isArray(p.v)||p.v.length%3)throw Error("Primitiva inválida");if((nverts+=p.v.length/3)>1e6)throw Error("Limite de geometria");mats.add(p.mat);for(let k=0;k<p.v.length;k+=3){const v=p.v.slice(k,k+3);if(!vectors(v))throw Error("Vértice inválido");const x=mul(w.a,v).map((s,j)=>s+w.t[j]);update(b,x);update(global,x);}}
if(!vectors(b.min))return null;return {id,parent:n.pai,bounds:b,mats:[...mats]};}).filter(Boolean);
if(!nodes.length)throw Error("Sem geometria.");
return {schema:"rip-room-bounds/1",unit:"asset-unit-unverified",meshNodes:nodes.length,nverts,bounds:global,nodes:nodes.map(n=>({...n,extents:n.bounds.max.map((x,i)=>x-n.bounds.min[i]),floorGap:n.bounds.min[1]-global.min[1]}))};
}
if(require.main===module){const b=bounds(JSON.parse(fs.readFileSync(process.argv[2],"utf8")));console.log(JSON.stringify({...b,nodes:undefined},null,2));}
module.exports={bounds};