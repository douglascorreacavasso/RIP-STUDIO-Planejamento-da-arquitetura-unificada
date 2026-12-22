"use strict";
const A=require("node:assert/strict");
const N=require("../src/core/neural.js");
const C=require("../src/core/trilha-evento.cjs");
const id="salvar";
const page=(extra="",dup=false)=>"<button id='salvar' "+extra+">Salvar</button>"+(dup?"<button id='salvar'>Outro</button>":"");
const run=(family,partition,html,code,y)=>({family,partition,html,code,y});
const rows=[
 run("direto","train",page(),"document.getElementById('salvar').addEventListener('click',()=>true);",1),
 run("direto","train",page(),"document.getElementById('outro').addEventListener('click',()=>true);",0),
 run("alias","train",page(),"const bt=document.getElementById('salvar');\nbt.onclick=()=>7;",1),
 run("alias","train",page(),"const bt=document.getElementById('outro');\nbt.onclick=()=>7;",0),
 run("inline","train",page("onclick='vai()'"),"function vai(){return true;}",1),
 run("inline","train",page("onclick='naoTem()'"),"function vai(){return true;}",0),
 run("seletor","monitor",page(),"const bt=document.querySelector('#salvar');\nbt.addEventListener('click',()=>true);",1),
 run("seletor","monitor",page(),"const bt=document.querySelector('[data-x]');\nbt.addEventListener('click',()=>true);",0),
 run("helper","holdout",page(),"const $=i=>document.getElementById(i);\n$('salvar').onclick=()=>{};",1),
 run("helper","holdout",page(),"const $=i=>document.getElementById(i);\n$('outro').onclick=()=>{};",0),
 run("escopo","holdout",page(),"if(true){const b=document.getElementById('salvar');\nb?.addEventListener('click',()=>{});}",1),
 run("escopo","holdout",page(),"function outer(){const b=document.getElementById('salvar');}\nb.addEventListener('click',()=>{});",0),
 run("unicidade","holdout",page(),"const b=document.getElementById('salvar'); b.addEventListener('click',function(){return 42});",1),
 run("unicidade","holdout",page("",true),"const b=document.getElementById('salvar'); b.addEventListener('click',function(){return 42});",0)
];
const features=({html,code})=>[
 Math.min(html.match(/\bid=['"]salvar['"]/g)?.length||0,2),
 Number(/\bonclick\s*=/.test(html)),
 Number(/['"#]salvar['"]/.test(code)),
 Number(/\baddEventListener\b/.test(code)),
 Number(/\.onclick\s*=/.test(code)),
 Number(/\bfunction\b/.test(code)),
 Math.min(code.split("\n").length,8)/8,
 Math.min(code.length/400,1)
];
const manifest=new Map();
for(const r of rows){A(!manifest.has(r.family)||manifest.get(r.family)===r.partition);manifest.set(r.family,r.partition);}
const by=(part)=>rows.filter(r=>r.partition===part);
const pack=rs=>rs.map(r=>({x:features(r),y:r.y}));
const sets={schema:"rip-neural-dataset/1",inputs:8,train:pack(by("train")),validation:pack(by("monitor"))};
const used=new Set([...sets.train,...sets.validation].map(r=>JSON.stringify(r.x)));
A(pack(by("holdout")).every(r=>!used.has(JSON.stringify(r.x))));
const trained=N.train(sets,{epochs:180,hidden:4,rate:.08,seed:47});
const opaque=N.restore(JSON.parse(JSON.stringify(trained.model)));
const scores=by("holdout").map(r=>{
 const p=N.predict(opaque,features(r)).probability;
 const ast=C.infer({scope:"synthetic-"+r.family,id,html:{file:"index.html",code:r.html},js:[{file:"app.js",code:r.code}]}).status==="candidatos";
 return {family:r.family,y:r.y,p,ast:Number(ast),prediction:Number(p>=.5)};
});
const brier=(field)=>scores.reduce((s,r)=>s+(r[field]-r.y)**2,0)/scores.length;
const accuracy=(field)=>scores.filter(r=>r[field]===r.y).length;
A.equal(accuracy("ast"),scores.length);
console.log(JSON.stringify({mode:"shadow-only; no deployment and no model promoted",sets:{training:sets.train.length,monitor:sets.validation.length,holdout:scores.length},nativeLoss:{before:trained.baseline.validation.loss,after:trained.final.validation.loss},rule:{correct:accuracy("ast"),brier:brier("ast")},neural:{correct:accuracy("prediction"),brier:brier("p")},scores},null,2));
