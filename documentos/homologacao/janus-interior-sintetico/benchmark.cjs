"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const root=process.env.RIP_REPO||path.resolve(__dirname,".."),D=__dirname;
const V=require(path.join(root,"src/core/vision.js")),{runJanus}=require(path.join(root,"src/janus-transport.cjs"));
let Prev;
const prevPath=path.join(root,"src/core/vision-prev.js");
if(fs.existsSync(prevPath))Prev=require(prevPath);else{
 const vm=require("node:vm"),src=cp.execFileSync("git",["-C",root,"show","65e900f201258813a15a00aaedb1fbb2df5365ec:src/core/vision.js"],{encoding:"utf8"}),mod={exports:{}};
 const Context=require("node:module").createRequire(path.join(root,"src/core/vision.js"));
 vm.runInNewContext(src,{module:mod,require:Context,Uint8Array,Uint8ClampedArray,Float64Array,Math,Array,Number,Error,globalThis:{}});
 Prev=mod.exports;
}
const seeds=[119,217,431,607],families=["interior6","interior10","strong","tiny","noise","block_quant","stripe_shift","texture_shift","alpha","identical"];
function frame(seed){
 const width=96,height=96,rgba=new Uint8ClampedArray(width*height*4),dx=seed%4,dy=seed%3;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4;let c=x>=14+dx&&x<79+dx&&y>=14+dy&&y<80+dy?[70,94,116,255]:[220,225,232,255];if(x>=4&&x<89&&y>=4&&y<10)c=[34,52,70,255];rgba.set(c,p);}
 return {width,height,rgba};
}
function pair(seed,f){
 const a=frame(seed),b={...a,rgba:a.rgba.slice()},x0=30+seed%5,y0=33+seed%7;
 const put=(fr,x,y,c)=>fr.rgba.set(c,(y*fr.width+x)*4);
 const shift=(fr,x,y,val)=>{const p=(y*fr.width+x)*4;for(let k=0;k<3;k++)fr.rgba[p+k]=Math.max(0,Math.min(255,fr.rgba[p+k]+val));};
 let state=seed*117+723;
 function rand(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n;}
 if(f==="interior6"||f==="interior10"){const ww=f==="interior6"?8:10,hh=f==="interior6"?10:8;for(let y=y0;y<y0+hh;y++)for(let x=x0;x<x0+ww;x++)shift(b,x,y,f==="interior6"?6:-10);}
 else if(f==="strong"){for(let y=y0;y<y0+12;y++)for(let x=x0;x<x0+14;x++)shift(b,x,y,65);}
 else if(f==="tiny")shift(b,x0,y0,12);
 else if(f==="noise"){for(let p=0;p<b.rgba.length;p+=4)for(let k=0;k<3;k++)b.rgba[p+k]=Math.max(0,Math.min(255,b.rgba[p+k]+rand(5)-2));}
 else if(f==="block_quant"){for(let y=0;y<96;y+=8)for(let x=0;x<96;x+=8){const d=rand(2)?2:-2;for(let yy=y;yy<y+8;yy++)for(let xx=x;xx<x+8;xx++)shift(b,xx,yy,d);}}
 else if(f==="stripe_shift"){for(let y=30;y<62;y++)for(let x=45;x<53;x++)shift(a,x,y,8);for(let y=30;y<62;y++)for(let x=46;x<54;x++)shift(b,x,y,8);}
 else if(f==="texture_shift"){for(let y=32;y<64;y++)for(let x=32;x<64;x++){shift(a,x,y,(x%4<2)?8:-8);shift(b,x,y,((x+1)%4<2)?8:-8);}}
 else if(f==="alpha"){for(let y=31;y<41;y++)for(let x=31;x<41;x++){put(a,x,y,[10,20,30,0]);put(b,x,y,[210,220,230,0]);}}
 return [a,b];
}
(async()=>{
 const cases=[];let parity=0;
 for(let i=0;i<4;i++)for(const family of families){
  const [a,b]=pair(seeds[i],family),truth=["interior6","interior10","strong","tiny"].includes(family),before=Buffer.from(a.rgba);
  const curr=await V.reviewVisual(a,b,{janusRunner:runJanus}),old=await Prev.reviewVisual(a,b,{janusRunner:runJanus});
  assert.deepEqual(JSON.parse(JSON.stringify(curr)),JSON.parse(JSON.stringify(old)));parity++;
  const cand=await V.reviewVisual(a,b,{janusRunner:runJanus,interiorReview:true,synthetic:true});assert.deepEqual(cand.baseline,curr.baseline);assert.equal(cand.homologated,false);assert.deepEqual(Buffer.from(a.rgba),before);
  if(curr.status==="review_required")assert.equal(cand.status,"review_required");
  cases.push({i,seed:seeds[i],split:i>=2?"holdout":"calib",family,truth,old:curr.status,new:cand.status,interior:cand.interior,prior:curr.reason});
 }
 const h=cases.filter(v=>v.split==="holdout");
 const summary={};for(const key of ["old","new"]){const s={tp:0,fp:0,fn:0,tn:0};for(const v of h){const yes=v[key]==="review_required";s[yes?(v.truth?"tp":"fp"):(v.truth?"fn":"tn")]++;}s.recall=s.tp/(s.tp+s.fn);s.abstentions=h.filter(v=>v[key]==="abstain").length;summary[key]=s;}
 // Counterexample: same synthetic matrix, different cause/explanation, no inference.
 const [a,b]=pair(seeds[2],"interior6");
 const counter=await V.reviewVisual(a,b,{janusRunner:runJanus,interiorReview:true,synthetic:true});
 const noMotor=await V.reviewVisual(a,b,{interiorReview:true,synthetic:true});assert.equal(noMotor.status,"abstain");
 let originGuard=false;try{await V.reviewVisual(a,b,{janusRunner:runJanus,interiorReview:true});}catch{originGuard=true;}
 const small={width:8,height:8,rgba:new Uint8Array(256)};const smallRes=await V.reviewVisual(small,small,{janusRunner:runJanus,interiorReview:true,synthetic:true});
 const [da,db]=V.interiorSample(),demo=await V.reviewVisual(da,db,{janusRunner:runJanus,interiorReview:true,synthetic:true});
 const regression={};for(const n of ["vision.test.js","tracking.test.js"])regression[n]=JSON.parse(cp.execFileSync(process.execPath,[path.join(root,"testes",n)],{encoding:"utf8"}));
 const ok=Object.values(regression).every(v=>!v.failed.length);
 const checks={gain:summary.new.recall-summary.old.recall>=.25,no_extra_fp:summary.new.fp<=summary.old.fp,no_loss_tp:summary.new.tp>=summary.old.tp,originGuard,regression:ok,demo:demo.status==="review_required"&&demo.interior.state==="coherent_interior",small:smallRes.status==="abstain"};
 const receipt={summary,checks,cases,old_api_parity:parity,regression,indistinguishable_cause_counterexample:counter.status,demo,scope:"synthetic static paired frames only; no semantic inference",transport:"actual JANUS child"};
 fs.writeFileSync(path.join(D,"receipt.json"),JSON.stringify(receipt,null,2));console.log(JSON.stringify({summary,checks,old_api_parity:parity,regression,indistinguishable_cause_counterexample:counter.status},null,2));
 if(!Object.values(checks).every(Boolean))process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=1;});
