"use strict";
function createGitHub(){
 const reOwner=/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
 const reRepo=/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
 const reBranch=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,198}$/;
 const ctl=/[\x00-\x1f<>|?*]/;
 function owner(o){o=String(o||"").trim();if(!reOwner.test(o))throw Error("Usuário/organização GitHub inválido");return o;}
 function repo(r){r=String(r||"").trim();if(!reRepo.test(r)||r.includes(".."))throw Error("Nome de repositório inválido");return r;}
 function dir(d){d=String(d||"").trim();if(!d||d.length>240||ctl.test(d))throw Error("Diretório inválido");const norm=d.replace(/\\/g,"/");if(/(^|\/)\.\.(\/|$)/.test(norm))throw Error("Diretório não pode conter '..'");return d;}
 function message(m){m=String(m||"").trim();if(m.length<3||m.length>200||/[\r\n]/.test(m))throw Error("Mensagem de commit inválida (3–200 caracteres, sem quebras de linha)");return m;}
 function branch(b){b=String(b||"").trim();if(!reBranch.test(b)||b.includes(".."))throw Error("Nome de branch inválido");return b;}
 function plan(action,p){
  p=p||{};
  switch(action){
   case "check":return {steps:[{cmd:"git",args:["--version"]},{cmd:"gh",args:["--version"],optional:true}]};
   case "whoami":return {steps:[{cmd:"git",args:["config","user.name"]},{cmd:"git",args:["config","user.email"]}]};
   case "list":return {steps:[{cmd:"gh",args:["repo","list",owner(p.owner),"--limit","100"],optional:true}]};
   case "clone":{const o=owner(p.owner),r=repo(p.repo),d=dir(p.dir);return {steps:[{cmd:"git",args:["clone","https://github.com/"+o+"/"+r+".git",d]}]};}
   case "pull":{const d=dir(p.dir);return {steps:[{cmd:"git",args:["-C",d,"pull","--ff-only"]}]};}
   case "status":{const d=dir(p.dir);return {steps:[{cmd:"git",args:["-C",d,"status","--porcelain=v1","-b"]},{cmd:"git",args:["-C",d,"log","--oneline","-5"]}]};}
   case "commitpush":{const d=dir(p.dir),m=message(p.message);const steps=[];if(p.branch)steps.push({cmd:"git",args:["-C",d,"checkout",branch(p.branch)]});steps.push({cmd:"git",args:["-C",d,"add","-A"]},{cmd:"git",args:["-C",d,"commit","-m",m]},{cmd:"git",args:["-C",d,"pull","--ff-only"]},{cmd:"git",args:["-C",d,"push"]});return {steps};}
   case "publishbranch":{const d=dir(p.dir),b=branch(p.branch||"rodada-rip");return {steps:[{cmd:"git",args:["-C",d,"checkout","-b",b]},{cmd:"git",args:["-C",d,"add","-A"]},{cmd:"git",args:["-C",d,"commit","-m",message(p.message)]},{cmd:"git",args:["-C",d,"push","-u","origin",b]}]};}
   case "create":{const o=owner(p.owner),r=repo(p.repo);return {steps:[{cmd:"gh",args:["repo","create",o+"/"+r,"--public"],optional:true}]};}
   default:throw Error("Ação GitHub desconhecida");
  }
 }
 return {plan};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createGitHub;else globalThis.RIPGitHub=createGitHub();
