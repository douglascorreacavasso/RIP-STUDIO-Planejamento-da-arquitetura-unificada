"use strict";
function createNeural(){
 const finite=(x,limit=1e6)=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=limit;
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 function dataset(raw){
  if(!raw||raw.schema!=="rip-neural-dataset/1"||!Array.isArray(raw.train)||!Array.isArray(raw.validation)||!int(raw.inputs,1,16)||!int(raw.train.length,2,2000)||!int(raw.validation.length,2,1000))throw Error("Dataset inválido");
  const seen=new Set();
  function part(rows,unique){return rows.map(r=>{if(!r||!Array.isArray(r.x)||r.x.length!==raw.inputs||!r.x.every(x=>finite(x,10))||![0,1].includes(r.y))throw Error("Exemplo inválido: entradas em [-10,10], rótulo 0 ou 1");const key=JSON.stringify(r.x);if(unique&&seen.has(key))throw Error("Vazamento: entrada repetida entre treino e validação");if(!unique)seen.add(key);return {x:[...r.x],y:r.y};});}
  const train=part(raw.train,false),validation=part(raw.validation,true);
  if(new Set(train.map(r=>r.y)).size!==2||new Set(validation.map(r=>r.y)).size!==2)throw Error("Cada partição precisa das duas classes");
  return {schema:"rip-neural-dataset/1",inputs:raw.inputs,train,validation};
 }
 function rng(seed){if(!int(seed,1,4294967295))throw Error("Semente inválida");let n=seed>>>0;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};}
 function init(inputs,hidden=6,seed=42){
  if(!int(inputs,1,16)||!int(hidden,1,16))throw Error("Arquitetura fora dos limites");
  const r=rng(seed),w=()=>r()*2-1;
  return {schema:"rip-neural-model/1",inputs,hidden,w1:Array.from({length:hidden},()=>Array.from({length:inputs},w)),b1:Array.from({length:hidden},()=>0),w2:Array.from({length:hidden},w),b2:0};
 }
 function restore(m){
  if(!m||m.schema!=="rip-neural-model/1"||!int(m.inputs,1,16)||!int(m.hidden,1,16)||!Array.isArray(m.w1)||m.w1.length!==m.hidden||!m.w1.every(r=>Array.isArray(r)&&r.length===m.inputs&&r.every(x=>finite(x)))||!Array.isArray(m.b1)||m.b1.length!==m.hidden||!m.b1.every(x=>finite(x))||!Array.isArray(m.w2)||m.w2.length!==m.hidden||!m.w2.every(x=>finite(x))||!finite(m.b2))throw Error("Modelo inválido");
  return {schema:m.schema,inputs:m.inputs,hidden:m.hidden,w1:m.w1.map(r=>[...r]),b1:[...m.b1],w2:[...m.w2],b2:m.b2};
 }
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
 function forward(m,x){const h=m.w1.map((row,j)=>Math.tanh(row.reduce((s,w,k)=>s+w*x[k],m.b1[j])));const z=m.w2.reduce((s,w,j)=>s+w*h[j],m.b2);return {h,p:sigmoid(z),z};}
 function predict(m,x){m=restore(m);if(!Array.isArray(x)||x.length!==m.inputs||!x.every(v=>finite(v,10)))throw Error("Entrada inválida");const p=forward(m,x).p;return {probability:p,label:p>=.5?1:0};}
 function measure(m,rows){let loss=0,correct=0;for(const r of rows){const {p,z}=forward(m,r.x);loss+=Math.max(z,0)-z*r.y+Math.log1p(Math.exp(-Math.abs(z)));correct+=Number((p>=.5?1:0)===r.y);}return {loss:loss/rows.length,accuracy:correct/rows.length,count:rows.length};}
 function evaluate(m,raw){const d=dataset(raw);m=restore(m);if(m.inputs!==d.inputs)throw Error("Dimensões incompatíveis");return {train:measure(m,d.train),validation:measure(m,d.validation)};}
 function train(raw,options={},initial=null){
  const d=dataset(raw),epochs=options.epochs??150,hidden=options.hidden??6,seed=options.seed??42,rate=options.rate??.08;
  if(!int(epochs,1,500)||!finite(rate,1)||rate<=0||!int(hidden,1,16)||!int(seed,1,4294967295))throw Error("Hiperparâmetros inválidos");
  if(epochs*d.train.length*hidden*d.inputs>5000000)throw Error("Orçamento de treinamento excedido");
  let m=initial?restore(initial):init(d.inputs,hidden,seed);
  if(m.inputs!==d.inputs||m.hidden!==hidden)throw Error("Checkpoint incompatível");
  const baseline=evaluate(m,d),before=restore(m),random=rng(seed),history=[];
  for(let epoch=1;epoch<=epochs;epoch++){
   const order=Array.from({length:d.train.length},(_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
   for(const i of order){const {x,y}=d.train[i],{h,p}=forward(m,x),delta=p-y,dh=h.map((v,j)=>delta*m.w2[j]*(1-v*v));
    for(let j=0;j<m.hidden;j++){m.w2[j]-=rate*delta*h[j];m.b1[j]-=rate*dh[j];for(let k=0;k<m.inputs;k++)m.w1[j][k]-=rate*dh[j]*x[k];}m.b2-=rate*delta;
   }
   if(epoch===1||epoch===epochs||epoch%Math.max(1,Math.ceil(epochs/20))===0){m=restore(m);history.push({epoch,train:measure(m,d.train),validation:measure(m,d.validation)});}
  }
  const final=evaluate(m,d);
  // Validation is a monitoring split, not an independent final test.
  return {model:restore(m),previous:before,baseline,final,history,improved:final.validation.loss<baseline.validation.loss,scope:"classificador binário MLP; validação monitorada, não teste independente"};
 }
 function sample(){
  const train=[],validation=[];
  // XOR-like geometry with disjoint inputs in each split, no repeated validation features.
  for(const sx of [-1,1])for(const sy of [-1,1]){
   for(let i=0;i<8;i++)train.push({x:[sx*(.7+i*.08),sy*(.8+(i%4)*.13)],y:Number(sx!==sy)});
   for(let i=0;i<3;i++)validation.push({x:[sx*(.74+i*.19),sy*(.91+i*.17)],y:Number(sx!==sy)});
  }
  return dataset({schema:"rip-neural-dataset/1",inputs:2,train,validation});
 }
 return {dataset,init,restore,predict,evaluate,train,sample};
}
const RIPNeural=createNeural();
if(typeof module!=="undefined"&&module.exports)module.exports=RIPNeural;else globalThis.RIPNeural=RIPNeural;
