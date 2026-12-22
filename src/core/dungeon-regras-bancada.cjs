"use strict";
const MAX_G=3, MAX=15;
const idSafe=x=>typeof x==="string"&&/^[a-z0-9_-]{1,40}$/i.test(x);
function policyMonsters({template,root="nova",xp=10,gold=10}={}){
 if(!idSafe(template)||!template.startsWith("novo-")||!idSafe(root)||!Number.isSafeInteger(xp)||!Number.isSafeInteger(gold)||xp<1||xp>10000||gold<1||gold>10000)throw Error("Somente arquetipo de monstro novo, legado intocado.");
 const nodes=new Map(),received=new Set();
 const add=(key,stage)=>{if(nodes.size>=MAX||nodes.has(key))throw Error("Orcamento ou ID divergente.");const unit={id:key,stage,scale:3*Math.pow(0.75,stage),xp:xp+stage*Math.max(1,Math.ceil(xp/5)),gold:gold+stage*Math.max(1,Math.ceil(gold*0.3))};nodes.set(key,unit);return unit;};
 const first=add(root,0);
 function death(key){
  const v=nodes.get(key);
  if(!v||received.has(key))return {ignored:true,spawn:[],reward:null};
  received.add(key);
  const reward={xp:v.xp,gold:v.gold};
  return {ignored:false,reward,spawn:v.stage<MAX_G?[add(key+"0",v.stage+1),add(key+"1",v.stage+1)]:[]};
 }
 return {first,death,stats:()=>({registered:nodes.size,defeated:received.size,pending:nodes.size-received.size})};
}
function coord(x){return Array.isArray(x)&&x.length===2&&x.every(n=>Number.isInteger(n)&&n>=0&&n<1024)}
const key=x=>x.join(":");
function corridors(defs){
 if(!Array.isArray(defs)||defs.length!==6)throw Error("Um corredor especial e cinco conectaveis.");
 const seen=new Set(),ports=new Map(),occupancy=new Map();
 for(const r of defs){
  if(!idSafe(r.id)||seen.has(r.id)||r.roof!==false||typeof r.special!=="boolean"||typeof r.linkable!=="boolean"||!Array.isArray(r.ports)||r.ports.length!==2||r.special&&r.price!==50||!r.special&&(!r.linkable||r.price===50))throw Error("Forma, teto, preco ou identidade nao conferem.");
  seen.add(r.id);
  for(const o of r.ports){
   if(!idSafe(o.id)||ports.has(o.id)||!coord(o.cell)||!Number.isInteger(o.direction)||o.direction<0||o.direction>3||o.external!==true||o.adjustable!==true||o.deletable!==false)throw Error("Porta externa invalida.");
   ports.set(o.id,{r,o});const k=key(o.cell);occupancy.set(k,(occupancy.get(k)||0)+1);
  }
 }
 if(defs.filter(r=>r.special).length!==1)throw Error("Exatamente um especial.");
 function ruta(from){
  const f=ports.get(from);
  if(!f||!f.r.special)return {automatic:false,reason:"sem transporte neste corredor"};
  const t=f.r.ports.find(x=>x.id!==from);
  if([f.o,t].some(x=>occupancy.get(key(x.cell))!==1))return {automatic:false,reason:"portas sobrepostas"};
  return {automatic:true,source:from,destination:t.id,within:f.r.id};
 }
 function connect(x,y){
  const a=ports.get(x),b=ports.get(y);
  if(!a||!b||a.r.id===b.r.id||a.r.special||b.r.special||!a.r.linkable||!b.r.linkable)return false;
  if([a.o,b.o].some(x=>occupancy.get(key(x.cell))!==1))return false;
  const [x0,y0]=a.o.cell,[x1,y1]=b.o.cell;
  const dir=[[1,0],[0,1],[-1,0],[0,-1]][a.o.direction];
  return x1-x0===dir[0]&&y1-y0===dir[1]&&(a.o.direction+2)%4===b.o.direction;
 }
 return {ruta,connect};
}
module.exports={policyMonsters,corridors};
