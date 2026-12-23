'use strict';
const fs=require('fs'),assert=require('assert').strict,crypto=require('crypto');
const D=require('./contrast.js'),S=require('./fixtures.js'),F=require('../fusao-studio-r1/fusion-engine'),RIP=require('../../src/core/core');
const families=['flat-low','gradient-low','outline-low','high-control','blank-gradient','invisible'];
const low=families.slice(0,3),dev=families.flatMap((f,j)=>Array.from({length:4},(_,i)=>[f,1017301+j*10007+i*109])),hold=families.flatMap((f,j)=>Array.from({length:12},(_,i)=>[f,2017319+j*10009+i*113]));
assert.equal(new Set([...dev,...hold].map(x=>x[1])).size,96);
function iou(a,b){let t=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return t/(a.w*a.h+b.w*b.h-t||1);}
function metrics(rs,gt){const matches=[];for(let i=0;i<rs.length;i++)for(let j=0;j<gt.length;j++){const q=iou(rs[i],gt[j]);if(q>=.75)matches.push([q,i,j]);}
 matches.sort((a,b)=>b[0]-a[0]);const p=new Set(),t=new Set(),vals=[];for(const [q,i,j] of matches)if(!p.has(i)&&!t.has(j)){p.add(i);t.add(j);vals.push(q);}return {tp:p.size,fp:rs.length-p.size,fn:gt.length-t.size,ious:vals,abstain:rs.length===0};}
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function run(cases){return cases.map(([f,seed])=>{let q=S.fixture(f,seed),before=sha(q.frame.rgba);const a=D.baseline(q.frame),b=D.baseline(q.frame,5),c=D.detect(q.frame);assert.equal(sha(q.frame.rgba),before);assert.deepEqual(c,D.detect(q.frame));return {family:f,seed,image_sha256:before,truth:q.truth.length,latent:q.latent,A:metrics(a,q.truth),A5:metrics(b,q.truth),B:metrics(c.regions,q.truth),B_state:c.state,threshold:c.threshold,noise:c.noise??null};});}
function agg(rows,k){const sums={tp:0,fp:0,fn:0,abstentions:0},vals=[];for(const r of rows){const q=r[k];for(const key of ['tp','fp','fn'])sums[key]+=q[key];sums.abstentions+=+q.abstain;vals.push(...q.ious);}
 const precision=sums.tp/(sums.tp+sums.fp||1),recall=sums.tp/(sums.tp+sums.fn||1),f1=precision+recall?2*precision*recall/(precision+recall):0;
 return {...sums,precision,recall,f1,meanMatchedIou:vals.length?vals.reduce((x,y)=>x+y,0)/vals.length:null};}
const devR=run(dev),holdR=run(hold);
const aggregate=rows=>Object.fromEntries(['A','A5','B'].map(k=>[k,agg(rows,k)]));
const lowR=aggregate(holdR.filter(x=>low.includes(x.family))),highR=aggregate(holdR.filter(x=>x.family==='high-control')),emptyR=aggregate(holdR.filter(x=>['blank-gradient','invisible'].includes(x.family)));
const byFamily=Object.fromEntries(families.map(f=>[f,aggregate(holdR.filter(x=>x.family===f))]));
const gates={low_recall:lowR.B.recall>=.85,low_precision:lowR.B.precision>=.90,low_gain:lowR.B.f1>=Math.max(lowR.A.f1,lowR.A5.f1)+.08,high_nonregression:highR.B.f1>=highR.A.f1-.02,empty_abstain:emptyR.B.abstentions===24&&emptyR.B.fp===0,outline_recall:byFamily['outline-low'].B.recall>=.8};
function ref(rects,id){const width=144,height=112,rgba=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++)rgba.set([80,90,100,255],i*4);
 for(const q of rects)for(let y=q.y;y<q.y+q.h;y++)for(let x=q.x;x<q.x+q.w;x++){rgba.set(q.color,(y*width+x)*4);}
 const d=D.detect({width,height,rgba});assert.equal(d.regions.length,rects.length);const annotation={id,name:'Synthetic '+id,annotations:rects.map((q,i)=>({index:i,id:q.id,text:q.text,role:q.role}))};
 return {d,annotation,source:D.annotate(d,annotation)};
}
const menu={x:9,y:9,w:42,h:20,color:[91,99,111,255],id:'menu',text:'Menu',role:'navegacao'},save={x:83,y:9,w:43,h:20,color:[92,101,112,255],id:'save',text:'Salvar',role:'acao'};
const a=ref([menu,save,{x:9,y:61,w:45,h:24,color:[90,101,109,255],id:'search',text:'Buscar',role:'campo:search'}],'A'),b=ref([menu,{...save,color:[97,105,117,255]},{x:83,y:61,w:42,h:24,color:[90,102,112,255],id:'history',text:'Histórico',role:'texto'}],'B');
const sources=[a.source,b.source],snapshot=JSON.stringify(sources),analysis=F.analyse(sources),unresolved=F.resolve(analysis);
assert.equal(analysis.readCount,6);assert.equal(analysis.units.length,4);assert.equal(analysis.conflicts.length,1);assert.throws(()=>F.exportContract(unresolved,RIP));
const choices=Object.fromEntries(analysis.conflicts.map(c=>[c.id,c.options[0].id])),merged=F.resolve(analysis,choices),contract=F.exportContract(merged,RIP);
assert.equal(merged.ready,true);assert.equal(merged.issues.length,0);assert.equal(merged.nodes.length,4);assert.equal(contract.ripProject.cells.length,4);assert.equal(contract.executed,false);assert.equal(contract.homologated,false);assert.equal(JSON.stringify(sources),snapshot);
assert.equal(new Set(merged.nodes.map(n=>n.role+'|'+F.textKey(n.text))).size,4);assert.equal(merged.nodes.flatMap(n=>n.refs).length,6);assert.equal(contract.ripProject.graph.nodes.length,0);
assert.throws(()=>D.annotate(a.d,{...a.annotation,annotations:a.annotation.annotations.slice(0,2)}));assert.throws(()=>D.annotate(D.detect(S.fixture('invisible',5).frame),a.annotation));
const newEdits={[merged.nodes[0].id]:{text:merged.nodes[0].text,color:merged.nodes[0].color,box:merged.nodes[1].box}};
const conflict=F.resolve(analysis,choices,newEdits);assert.equal(conflict.ready,false);assert.throws(()=>F.exportContract(conflict,RIP));
gates.merge_integrity=true;
const report={scope:'synthetic geometry; R1 annotation/merge/RIP export; no OCR, inferred action or production',dev:dev.length,hold:hold.length,baseline:'RIPVision.regions existing source default threshold45 and sensitivity control threshold5, both same minArea24/limit80',thresholds:'F1 IoU>=.75; precision/recall micro; exact seed split fixed before run',devMetrics:aggregate(devR),low:lowR,high:highR,empty:emptyR,byFamily,gates,passed:Object.values(gates).every(Boolean),merge:{raw:6,unique:4,explicit_conflicts:1,unreviewed_export_blocked:true,overlap_export_blocked:true,provenance_count:6,origins_unchanged:true,output:'rip-project/1',executed:false}};
fs.writeFileSync(__dirname+'/receipt.json',JSON.stringify(report,null,2));fs.writeFileSync(__dirname+'/cases.json',JSON.stringify({development:devR,holdout:holdR},null,2));fs.writeFileSync(__dirname+'/merge-proof.json',JSON.stringify({sources,analysis,merged,contract},null,2));console.log(JSON.stringify(report,null,2));

