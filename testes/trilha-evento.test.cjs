"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path"),cp=require("node:child_process"),os=require("node:os");
const X=require("../src/trilha-sessao.cjs"),C=require("../src/core/trilha-evento.cjs"),G=require("../src/core/learning-graph.js")();
const h=(id,attr="")=>"<button id='"+id+"' "+attr+">Teste</button>";
const req=(html,code,id="salvar",scope="bancada")=>({id,scope,html:{file:"index.html",code:html},js:[{file:"app.js",code}]});
const baseline=(html,code,id)=>new RegExp("onclick\\s*=\\s*['\"][^'\"]+").test(html)|| new RegExp("getElementById\\(['\"]"+id+"['\"]\\)\\.addEventListener").test(code);
const tests=[
 ["projetoA",h("salvar"),"document.getElementById('salvar').addEventListener('click',()=>{});",true],
 ["projetoB",h("salvar"),"function info(){const b=document.getElementById('outro');} if(true){const b=document.getElementById('salvar');b?.addEventListener('click',()=>{});}",true],
 ["projetoC",h("salvar"),"const $=i=>document.getElementById(i); $('salvar').onclick=()=>{};",true],
 ["projetoD",h("salvar","onclick='grava()'"),"function grava(){return 1;}",true],
 ["projetoE",h("salvar")+h("salvar"),"document.getElementById('salvar').addEventListener('click',()=>{});",false],
 ["projetoF",h("salvar","onclick='grava()'"),"function grava(){return 1;} function outer(){function grava(){return 2;}}",false],
 ["projetoG",h("salvar"),"const b=b; b.addEventListener('click',()=>{});",false],
 ["projetoH",h("salvar"),"document.getElementById('outro').addEventListener('click',()=>{});",false]
];
const blind=[];
for(const [project,html,code,gold] of tests){const r=C.infer(req(html,code,"salvar",project));blind.push({project,gold,candidato:r.status==="candidatos",regra:baseline(html,code,"salvar")});A.equal(r.status==="candidatos",gold);}
const double=req(h("salvar"),"const x=document.getElementById('salvar'); x.addEventListener('click',()=>42); x.addEventListener('change',()=>21);");
const base=C.infer(double),selected=base.candidates.at(-1);
let checkpoint=C.review(G.empty(),selected,"aceita","Aprender",1);
checkpoint=C.review(checkpoint,selected,"aceita","Aprender",2);
A.equal(checkpoint.events.length,1);
const tmp=fs.mkdtempSync(p.join(os.tmpdir(),"hip-trilha-"));
try{
 const m=p.join(tmp,"g.json");fs.writeFileSync(m,JSON.stringify(checkpoint));
 const recovered=G.restore(JSON.parse(fs.readFileSync(m,"utf8")));
 A.equal(C.infer(double,recovered).candidates[0].reviewId,selected.reviewId);
 A.equal(C.infer({...double,scope:"projeto-novo"},recovered).candidates[0].feedback.accepted,0);
 const changed=structuredClone(double);changed.js[0].code=changed.js[0].code.replace("()=>21","()=>22").replace("()=>42","()=>43");
 A(C.infer(changed,recovered).candidates.every(c=>c.feedback.accepted===0));
 const merged=G.merge(G.empty(),recovered);A.equal(merged.grafo.events.length,1);
 fs.writeFileSync(p.join(tmp,"index.html"),h("salvar")+"<script src='../fora.js'></script>");
 A.equal(X.scan(tmp,["index.html"],"index.html","salvar",G.empty()).status,"abster");
}finally{for(const file of ["g.json","index.html"])fs.rmSync(p.join(tmp,file),{force:true});fs.rmdirSync(tmp);}
const actual=[];
const projects=process.argv[2];
if(projects)for(const [repo,file,cases] of [
 ["MYSITE-1.0","index.html",[["start51","js/portal-v520.js",61],["sound51",null,0]]],
 ["ORIGAMI","mesa_mascaras.html",[["undo","js/mesa_ui_v18.js",5],["front","js/mesa_ui_v18.js",5],["save","js/mesa_ui_v18.js",6],["tri",null,0]]]
]){
 const dir=p.join(projects,repo),args=["-C",dir];
 const tracked=require("../src/estudo.cjs").inspect(dir).files;
 const head=cp.execFileSync("git",[...args,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
 for(const [id,expected,line] of cases){
  const r=X.scan(dir,tracked,file,id,G.empty());
  if(expected){const a=r.candidates.find(c=>c.handler.file===expected&&c.handler.line===line);A(a,id);actual.push({repo,head,id,event:a.event,control:a.control,listener:a.handler,implementation:a.implementation});}
  else {A.equal(r.status,"abster",id);actual.push({repo,head,id,status:r.status});}
 }
}
console.log(JSON.stringify({baselines:{simple:blind.filter(x=>x.regra===x.gold).length,candidate:blind.filter(x=>x.candidato===x.gold).length,holdout:blind.length},blind,actual,revisao_dedup:true,checkpoint_reload:true,sem_propagacao_entre_projetos:true,revisao_volta_a_zero_com_mudanca:true,execucao_alvo:false},null,2));
