"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path"),os=require("node:os");
const S=require("../src/trilha-tk-sessao.cjs"),G=require("../src/core/learning-graph.js")();
const J=require("../src/core/trilha-evento.cjs");
const keep=process.argv[2];
const cases=[
 ["direto-tk","import tkinter as tk\ndef salvar():\n    return 3\nb=tk.Button(root,text='Salvar',command=salvar)\n","Salvar","salvar"],
 ["ttk-metodo","from tkinter import ttk as ui\nclass Painel:\n    def salvar(self):\n        return 7\n    def montar(self):\n        self.botao=ui.Button(root,command=self.salvar)\n","self.botao","salvar"],
 ["functools-parcial","from tkinter.ttk import Button as B\nfrom functools import partial as pin\ndef salvar(i):\n    return i\nB(root,text='Salvar',command=pin(salvar,1))\n","Salvar","salvar"],
 ["lambda-projeto","from tkinter import ttk\ndef salvar(i):\n    return i\nttk.Button(root,text='Salvar',command=lambda:salvar(1))\n","Salvar","salvar"],
 ["wrapper-projeto","from tkinter import Button\ndef shell(fn):\n    def wrapped():\n        try:\n            fn()\n        except ValueError:\n            pass\n    return wrapped\ndef salvar():\n    return True\nButton(root,text='Salvar',command=shell(salvar)).pack()\n","Salvar","salvar"],
 ["duplicidade","import tkinter as tk\ndef salvar():\n    return 4\ntk.Button(root,text='Salvar',command=salvar)\ntk.Button(root,text='Salvar',command=salvar)\n","Salvar",null],
 ["outro-framework","from other import Button\ndef salvar():\n    return 4\nButton(root,text='Salvar',command=salvar)\n","Salvar",null],
 ["indireto-sem-tipo","import tkinter as tk\ntk.Button(root,text='Salvar',command=lambda:table[key]())\n","Salvar",null],
 ["binding-redefinido","from tkinter import ttk\ndef salvar():\n    return 1\nsalvar=objetos['salvar']\nttk.Button(root,text='Salvar',command=salvar)\n","Salvar",null],
 ["texto-dinamico","from tkinter import ttk\ndef salvar():\n    return True\nfor valor in valores:\n    ttk.Button(root,text=valor,command=salvar)\n","Salvar",null],
 ["partial-sem-import","import tkinter as tk\ndef salvar():\n    return True\ntk.Button(root,text='Salvar',command=partial(salvar))\n","Salvar",null],
 ["corrotina","import tkinter as tk\nasync def salvar():\n    return True\ntk.Button(root,text='Salvar',command=salvar)\n","Salvar",null],
 ["sem-importar","import tkinter as tk\nraise AssertionError('nao execute o arquivo')\ndef salvar():\n    return True\ntk.Button(root,text='Salvar',command=salvar)\n","Salvar","salvar"],
 ["wrapper-redefinido","from tkinter import Button\ndef w(fn):\n    def run(): fn()\n    run=outro\n    return run\ndef salvar():\n    return True\nButton(root,text='Salvar',command=w(salvar))\n","Salvar",null]
];
function lexical(s,selector){
 // Fair local baseline: unique literal text or assigned widget, command target
 // may be dotted, wrapped or an inline lambda; require a function definition.
 const simple=selector.split(".").at(-1);
 const rows=s.split("\n").filter(l=>l.includes("command=")&&(
  l.includes("text='"+selector+"'")||l.includes('text="'+selector+'"')||l.includes(simple+"=")));
 if(rows.length!==1)return null;
 const m=/command=(?:lambda[^:]*:\s*)?((?:[\w.]+\()?[\w.]+)/.exec(rows[0]);
 if(!m)return null;
 const n=m[1].split(/[.(]/).at(-1);
 return new RegExp("^ *def "+n+"\\(", "m").test(s)?n:null;
}
(async()=>{
 const base=fs.mkdtempSync(p.join(os.tmpdir(),"hip-tk-test-"));const results=[];
 try{
  for(const [family,source,selector,expected] of cases){
   const dir=p.join(base,family);fs.mkdirSync(dir);
   try{
    const file=p.join(dir,"test.py");fs.writeFileSync(file,source);
    const a=await S.scan(dir,["test.py"],"test.py",selector);
    const learned=a.candidates[0]?.implementation.name??null;
    const regex=lexical(source,selector),existing=J.infer({id:"Salvar",scope:family,html:{file:"stub.html",code:source},js:[]}).candidates.length?":unexpected":null;
    results.push({family,expected,ast:learned,lexical:regex,existing});
    A.equal(learned,expected,family);
    if(family==="direto-tk"){
     const key=a.candidates[0].reviewId;
     let re=await S.review(dir,["test.py"],"test.py",selector,G.empty(),key,"aceita");
     re=await S.review(dir,["test.py"],"test.py",selector,JSON.parse(JSON.stringify(re)),key,"aceita");
     A.equal(re.events.length,1);
     A.equal((await S.scan(dir,["test.py"],"test.py",selector,re)).candidates[0].feedback.accepted,1);
     fs.writeFileSync(file,source.replace("return 3","return 4"));
     await A.rejects(()=>S.review(dir,["test.py"],"test.py",selector,re,key,"aceita"),/fonte mudou/);
     A((await S.scan(dir,["test.py"],"test.py",selector,re)).candidates[0].reviewId!==key);
     await A.rejects(()=>S.scan(dir,["../test.py"],"../test.py",selector),/indexado/);
    }
   }finally{fs.rmSync(p.join(dir,"test.py"),{force:true});fs.rmdirSync(dir);}
  }
 }finally{fs.rmdirSync(base);}
 const actual=[];
 if(keep)for(const [file,selector,expect] of [
  ["desktop.py","Comparar A e B","comparar"],["desktop.py","Confirmar medição","revisar"],
  ["desktop.py","Carregar 8 lotes sintéticos","demo"],["desktop.py","Marcar para revisão","revisar"],
  ["desktop.py","Arquivar lote",null],["persuas.py","Comparar A e B",null]]){
  const r=await S.scan(keep,[file],file,selector);
  A.equal(r.candidates[0]?.implementation.name??null,expect);
  actual.push({file,selector,result:r.candidates[0]??r.status});
 }
 const scores={ast:results.filter(r=>r.ast===r.expected).length,lexical:results.filter(r=>r.lexical===r.expected).length,
 existing:results.filter(r=>r.existing===r.expected).length,count:results.length};
 console.log(JSON.stringify({scores,results,actual,graph:"checkpoint, dedupe, fonte revisada, traversal negado",noTargetExecution:true},null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
