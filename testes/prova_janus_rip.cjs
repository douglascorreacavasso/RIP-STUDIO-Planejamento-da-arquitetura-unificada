"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const V=require("../src/core/vision.js"),{runJanus,validPair}=require("../src/janus-transport.cjs");
function frame(seed){
 const width=96,height=96,rgba=new Uint8ClampedArray(width*height*4);let x0=18+(seed%4),y0=18+(seed%3);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4,inside=x>=x0&&x<x0+56&&y>=y0&&y<y0+56;rgba.set(inside?[55,85,100,255]:[235,239,242,255],p);}
 return {width,height,rgba};
}
function mutate(a,family,seed){
 const b={...a,rgba:a.rgba.slice()},shiftX=18+(seed%4),shiftY=18+(seed%3);
 function paint(x,y,vals){b.rgba.set(vals,(y*b.width+x)*4);}
 if(family==="shift"){
  for(let y=shiftY;y<shiftY+56;y++)for(let x=shiftX;x<shiftX+56;x++)paint(x,y,[235,239,242,255]);
  for(let y=shiftY;y<shiftY+56;y++)for(let x=shiftX+5;x<shiftX+61;x++)paint(x,y,[55,85,100,255]);
 }else if(family==="interior"){
  for(let y=shiftY+10;y<shiftY+42;y++)for(let x=shiftX+10;x<shiftX+34;x++)paint(x,y,[74,104,119,255]);
 }else if(family==="tiny"){paint(shiftX+12,shiftY+12,[67,97,112,255]);}
 else if(family==="quantization"){for(let i=0;i<b.rgba.length;i+=4)for(let k=0;k<3;k++)b.rgba[i+k]=Math.max(0,Math.min(255,b.rgba[i+k]+((i/4+k+seed)%3-1)));}
 else if(family==="transparent"){
  // Both images have same fully transparent pixels, RGB differs behind alpha 0.
  for(let i=0;i<16;i+=4){a.rgba.set([10,20,30,0],i);b.rgba.set([210,220,230,0],i);}
 }else if(family==="uniform"){a.rgba.fill(255);b.rgba.fill(255);}
 return b;
}
async function main(out){
 const cases=[],seeds=[[17,"train"],[43,"holdout"],[89,"holdout"]],families=["shift","interior","tiny","quantization","transparent","identical","uniform"];
 assert.equal(validPair({visual_pair:{original:[],copia:[]}}),false);
 assert.equal((await runJanus({path:"arbitrary"})).estado,"abster_motor");
 for(const [seed,split] of seeds)for(const family of families){
  const a=frame(seed),b=mutate(a,family,seed),before=Buffer.from(a.rgba),expected=["shift","interior","tiny"].includes(family);
  const baseline=V.diff(a,b),r=await V.reviewVisual(a,b,{janusRunner:runJanus});
  assert.deepEqual(r.baseline,(()=>{const {heat,...v}=baseline;return v})());assert.deepEqual(Buffer.from(a.rgba),before);
  assert.equal(r.homologated,false);
  if(baseline.changedPixels>0)assert.equal(r.status,"review_required");
  if(family==="uniform")assert.equal(r.status,"abstain");
  if(family==="transparent")assert.ok(r.status!=="review_required");
  cases.push({seed,split,family,expected,baseline:baseline.changedPixels>0,candidate:r.status==="review_required",state:r.status,janus:r.janus,reason:r.reason});
  if(seed===43&&family==="interior"){
   const ppm=(a,b)=>{const w=a.width*2,h=a.height,data=Buffer.alloc(w*h*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const f=x<a.width?a:b,xx=x%a.width,j=(y*a.width+xx)*4,dataIndex=(y*w+x)*3;data.set(f.rgba.slice(j,j+3),dataIndex);
   }return Buffer.concat([Buffer.from("P6\n"+w+" "+h+"\n255\n"),data]);};
   fs.writeFileSync(path.join(out,"interior-pair.ppm"),ppm(a,b));fs.writeFileSync(path.join(out,"interior-review.json"),JSON.stringify(r,null,2));
  }
 }
 const unavailable=await V.reviewVisual(frame(17),frame(17));assert.equal(unavailable.status,"abstain");
 const small={width:8,height:8,rgba:new Uint8Array(256)};assert.equal((await V.reviewVisual(small,small,{janusRunner:runJanus})).status,"abstain");
 let failed=false;try{await V.reviewVisual(frame(17),small,{janusRunner:runJanus})}catch{failed=true}assert.ok(failed);
 const summary={};
 for(const split of ["train","holdout"]){const group=cases.filter(c=>c.split===split);summary[split]={};
  for(const k of ["baseline","candidate"]){const tp=group.filter(c=>c.expected&&c[k]).length,fp=group.filter(c=>!c.expected&&c[k]).length,fn=group.filter(c=>c.expected&&!c[k]).length,tn=group.filter(c=>!c.expected&&!c[k]).length;
   summary[split][k]={tp,fp,fn,tn,recall:tp/(tp+fn)};}
  summary[split].abstained=group.filter(c=>c.state==="abstain").length;
 }
 const reports={};
 for(const f of ["vision.test.js","tracking.test.js"])reports[f]=JSON.parse(cp.execFileSync(process.execPath,[path.join(__dirname,f)],{encoding:"utf8"}));
 assert.ok(Object.values(reports).every(r=>r.failed.length===0));
 const h=summary.holdout,gate=h.candidate.recall-h.baseline.recall>=.20&&h.candidate.fp<=h.baseline.fp;
 const receipt={schema:"rip.janus.synthetic-review.v1",criteria:{min_recall_gain:.20,max_additional_fp:0,base_rgb_threshold:30,min_mean_for_new_review:1,min_changed_pixels:4,seed_roles:seeds},summary,cases,regression:reports,default_unchanged:true,actual_transport:true,gate,limits:["synthetic frames only","human review, not acceptance","zero false alerts does not imply no risk","minimal changes abstained","uniform/unsupported geometry abstained","Electron UI wiring not executed in this battery"]};
 fs.writeFileSync(path.join(out,"receipt.json"),JSON.stringify(receipt,null,2));console.log(JSON.stringify({summary,regression:reports,gate}));if(!gate)process.exitCode=2;
}
main(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});

