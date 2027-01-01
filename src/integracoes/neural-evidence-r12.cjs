'use strict';
// Main-owned evidence contract. Training here produces a shadow candidate only.
// Independently verified labels and distinct case/cycle partitions are mandatory.
const {digest}=require('./external-capability-r10.cjs');
const insist=(v,m)=>{if(!v)throw Error(m)};
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_.:-]{1,100}$/.test(v);
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function split(raw,verify,dimension){
 insist(raw?.schema==='rip.neural-evidence/1'&&id(raw.scope)&&typeof verify==='function','verified domain required');
 const groups=new Set(),receipts=new Set(),features=new Set(),cycles=new Set(),out={};
 for(const name of ['train','validation','holdout']){
  const seenGroups=new Set(),seenCycles=new Set(),rows=raw[name];insist(Array.isArray(rows)&&rows.length>=4&&rows.length<=1000,'partition size');
  out[name]=rows.map(r=>{
   insist(r&&id(r.group)&&Number.isSafeInteger(r.cycle)&&r.cycle>=0&&hex(r.receipt)&&r.scope===raw.scope&&[0,1].includes(r.y),'invalid evidence row');
   insist(Array.isArray(r.x)&&r.x.length===dimension&&r.x.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1),'descriptor');
   insist(!groups.has(r.group)&&!cycles.has(r.cycle),'case/cycle leakage across partitions');
   const key=JSON.stringify(r.x);insist(!features.has(key),'duplicate or contradictory descriptor');insist(!receipts.has(r.receipt),'receipt replay');
   insist(verify(structuredClone(r))===true,'unverified label');seenGroups.add(r.group);seenCycles.add(r.cycle);features.add(key);receipts.add(r.receipt);return structuredClone(r)
  });
  insist(new Set(out[name].map(x=>x.y)).size===2,'both classes required');
  for(const g of seenGroups)groups.add(g);for(const c of seenCycles)cycles.add(c);
 }
 return out;
}
function metrics(rows,prob){let tp=0,tn=0,fp=0,fn=0,loss=0;for(const r of rows){let p=prob(r.x);insist(typeof p==='number'&&Number.isFinite(p)&&p>=0&&p<=1,'invalid prediction');const y=Number(p>=.5);if(r.y)y?tp++:fn++;else y?fp++:tn++;p=Math.min(1-1e-12,Math.max(1e-12,p));loss-=r.y*Math.log(p)+(1-r.y)*Math.log(1-p)}insist(tp+fn>0&&tn+fp>0,'both classes required');return {count:rows.length,tp,tn,fp,fn,accuracy:(tp+tn)/rows.length,balanced:(tp/(tp+fn)+tn/(tn+fp))/2,loss:loss/rows.length}}
function gate(before,after){return after.loss<before.loss-1e-6&&after.balanced>=before.balanced&&after.fp<=before.fp}
function fitMLP(NN,raw,verify,{hidden=8,epochs=180,seed=17,rate=.08,initial=null}={}){
 const inputs=raw?.train?.[0]?.x?.length;insist(Number.isInteger(inputs)&&inputs>=1&&inputs<=16,'dimension');
 const d=split(raw,verify,inputs),dataset={schema:'rip-neural-dataset/1',inputs,train:d.train.map(({x,y})=>({x,y})),validation:d.validation.map(({x,y})=>({x,y}))};
 const start=initial?NN.restore(initial):NN.init(inputs,hidden,seed),baseline=metrics(d.holdout,r=>NN.predict(start,r).probability);
 const fit=NN.train(dataset,{hidden,epochs,seed,rate},start),candidate=metrics(d.holdout,x=>NN.predict(fit.model,x).probability);
 const accepted=fit.improved&&gate(baseline,candidate),model=accepted?fit.model:start;
 return {schema:'rip.neural-evidence-candidate/1',backend:'rip-core-mlp',scope:raw.scope,dataSha:digest(d),holdoutSha:digest(d.holdout),baseline,candidate,accepted,model,modelSha:digest(model),promoted:false,executionAuthority:false,kind:'advisory_shadow_only'}
}
module.exports={split,metrics,gate,fitMLP};
