'use strict';
const fs=require('fs'),D=require('./contrast.js');
const families=['radial-background','rounded-antialias','heavy-noise','border-touch','transparent-corners','near-zero'];
function make(f,seed){let s=seed>>>0;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};const width=180,height=128,rgba=new Uint8ClampedArray(width*height*4),boxes=[{x:15+Math.floor(random()*8),y:18,w:56,h:30},{x:98,y:71,w:58,h:28}];
 if(f==='border-touch')boxes[0].x=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const k=(y*width+x)*4;const bg=f==='radial-background'?26*Math.exp(-((x-100)**2+(y-60)**2)/2200):.12*x-.06*y;
  let amount=0;for(const q of boxes){if(x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h){let a=1;if(f==='rounded-antialias'){let dx=Math.max(q.x+6-x,0,x-(q.x+q.w-7)),dy=Math.max(q.y+6-y,0,y-(q.y+q.h-7));a=Math.max(0,Math.min(1,6.5-Math.hypot(dx,dy)));}amount=(f==='near-zero'?1:10)*a;}}
  const noise=f==='heavy-noise'?Math.round((random()-.5)*12):f==='near-zero'?Math.round((random()-.5)*8):0;
  for(let c=0;c<3;c++)rgba[k+c]=Math.max(0,Math.min(255,Math.round(63+c*20+bg+amount+noise)));
  rgba[k+3]=f==='transparent-corners'&&(x<3||x>=width-3)&&(y<3||y>=height-3)?0:255;
 }
 return {frame:{width,height,rgba},truth:boxes.map(q=>({x:q.x/width*100,y:q.y/height*100,w:q.w/width*100,h:q.h/height*100}))};}
function iou(a,b){let t=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return t/(a.w*a.h+b.w*b.h-t||1);}
const records=[];
for(let j=0;j<families.length;j++)for(let i=0;i<4;i++){const family=families[j],seed=4017337+j*100003+i*127,q=make(family,seed),d=D.detect(q.frame),matched=new Set();let tp=0;
 for(const r of d.regions){let best=-1,v=.75;for(let k=0;k<q.truth.length;k++){let x=iou(r,q.truth[k]);if(!matched.has(k)&&x>=v){best=k;v=x;}}if(best>=0){matched.add(best);tp++;}}
 records.push({family,seed,state:d.state,tp,fp:d.regions.length-tp,fn:q.truth.length-tp,threshold:d.threshold??null});}
const byFamily=Object.fromEntries(families.map(f=>{const rows=records.filter(x=>x.family===f);return [f,{tp:rows.reduce((s,x)=>s+x.tp,0),fp:rows.reduce((s,x)=>s+x.fp,0),fn:rows.reduce((s,x)=>s+x.fn,0),abstained:rows.filter(r=>r.state.startsWith('abstain')).length}]}));
const report={scope:'24 additional stress images outside preregistered clean rectangular domain, no tuning or promotion; near-zero still has latent contrast and false negatives counted; transparency and border contact outside scope.',byFamily,records};
fs.writeFileSync(__dirname+'/stress-proof.json',JSON.stringify(report,null,2));console.log(JSON.stringify(byFamily,null,2));

