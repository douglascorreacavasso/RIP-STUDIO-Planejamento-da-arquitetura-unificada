'use strict';
(function(root){
const V=typeof module!=='undefined'?require('../../src/core/vision.js'):root.RIPVision;
const F=typeof module!=='undefined'?require('../fusao-studio-r1/fusion-engine.js'):root.FusionEngine;
const quant=(xs,p)=>{const a=Array.from(xs).sort((x,y)=>x-y);return a[Math.floor((a.length-1)*p)]||0;};
const clip=x=>Math.max(0,Math.min(255,x));
function baseline(frame,threshold=45){return V.regions(frame,{threshold,minArea:24,limit:80}).regions;}
function detect(frame){
 V.frame(frame);const {width:w,height:h,rgba}=frame,n=w*h;
 if(w<24||h<24||n>512*512)return {state:'abstain_scope',regions:[],reason:'24..512px dimensions / bounded area'};
 const p=3;
 const corner=(sx,sy)=>[0,1,2].map(c=>{const v=[];for(let y=sy;y<sy+p;y++)for(let x=sx;x<sx+p;x++){let i=(y*w+x)*4;if(rgba[i+3]<250)return NaN;v.push(rgba[i+c]);}return quant(v,.5);});
 const cs=[corner(0,0),corner(w-p,0),corner(0,h-p),corner(w-p,h-p)];
 if(cs.flat().some(x=>!Number.isFinite(x)))return {state:'abstain_background',regions:[],reason:'corners need opaque matte'};
 const bg=(x,y,c)=>{let u=(x-1)/(w-3),v=(y-1)/(h-3);return clip((1-v)*((1-u)*cs[0][c]+u*cs[1][c])+v*((1-u)*cs[2][c]+u*cs[3][c]));};
 const residual=new Float32Array(n),border=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=i*4;residual[i]=rgba[k+3]>=250?Math.max(...[0,1,2].map(c=>Math.abs(rgba[k+c]-bg(x,y,c)))):0;
  if(x<2||x>=w-2||y<2||y>=h-2)border.push(residual[i]);
 }
 const noise=quant(border,.9),threshold=Math.max(3.5,noise*1.5+1.25);
 if(noise>18)return {state:'abstain_background',regions:[],noise,threshold,reason:'border inconsistent with bounded background model'};
 const mask=new Uint8Array(n),q=new Int32Array(n),regions=[];
 for(let i=0;i<n;i++)if(residual[i]>=threshold)mask[i]=1;
 for(let i=0;i<n;i++){
  if(mask[i]!==1)continue;
  let head=0,tail=0,x0=w,y0=h,x1=0,y1=0,r=0,g=0,b=0;
  const push=j=>{if(mask[j]===1){mask[j]=2;q[tail++]=j;}};push(i);
  while(head<tail){const j=q[head++],x=j%w,y=Math.floor(j/w),k=j*4;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);r+=rgba[k];g+=rgba[k+1];b+=rgba[k+2];if(x>0)push(j-1);if(x<w-1)push(j+1);if(y>0)push(j-w);if(y<h-1)push(j+w);}
  const bw=x1-x0+1,bh=y1-y0+1,area=bw*bh,fill=tail/area;
  if(tail<32||bw<8||bh<8||area>n*.45||x0<2||y0<2||x1>=w-2||y1>=h-2)continue;
  const edge=[new Set(),new Set(),new Set(),new Set()],contrast=[];
  for(let j=0;j<tail;j++){const t=q[j],x=t%w,y=Math.floor(t/w);contrast.push(residual[t]);if(y-y0<=1)edge[0].add(x);if(y1-y<=1)edge[1].add(x);if(x-x0<=1)edge[2].add(y);if(x1-x<=1)edge[3].add(y);}
  const support=Math.min(edge[0].size/bw,edge[1].size/bw,edge[2].size/bh,edge[3].size/bh),signal=quant(contrast,.5);
  if(signal<threshold+.5||!((fill>=.60&&support>=.50)||(fill>=.10&&support>=.70)))continue;
  const color='#'+[r,g,b].map(v=>Math.round(v/tail).toString(16).padStart(2,'0')).join('');
  regions.push({x:x0/w*100,y:y0/h*100,w:bw/w*100,h:bh/h*100,color,pixels:tail,fill,support,signal,kind:fill>=.60?'filled':'outline',status:'hypothesis_only'});
 }
 regions.sort((a,b)=>a.y-b.y||a.x-b.x);if(regions.length>80)return {state:'abstain_budget',regions:[],noise,threshold,reason:'region limit'};
 return {state:regions.length?'review_required':'abstain_signal',regions,noise,threshold,reason:regions.length?'geometry hypotheses; no OCR/action inference':'no coherent contour above noise'};
}
function annotate(result,meta){
 if(!result||result.state!=='review_required'||!Array.isArray(result.regions)||!meta||!Array.isArray(meta.annotations)||meta.annotations.length!==result.regions.length)throw Error('All accepted visual hypotheses require explicit annotation');
 const ids=new Set(),nodes=meta.annotations.map(a=>{if(!Number.isInteger(a.index)||a.index<0||a.index>=result.regions.length||ids.has(a.index)||typeof a.id!=='string'||typeof a.text!=='string'||typeof a.role!=='string')throw Error('Explicit role/text/region needed');ids.add(a.index);const r=result.regions[a.index];return {id:a.id,text:a.text,role:a.role,box:[r.x/100,r.y/100,r.w/100,r.h/100],color:r.color};});
 return F.validateSource({schema:'fusion.source/1',id:meta.id,name:meta.name,nodes});
}
const api={baseline,detect,annotate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FusionContrastR3=api;
})(globalThis);

