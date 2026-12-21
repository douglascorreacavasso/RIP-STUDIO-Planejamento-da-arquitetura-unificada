"use strict";
/* Leitura de disco do modo navegador/plugin (sem Electron): usada por browser-ipc.cjs e ext-run.js. */
const fs=require("node:fs"),path=require("node:path");
const createBrowserExt=require("./core/browser-ext.js");
const BX=createBrowserExt();
/* RIP_MAP opcional ("C:\\origem=>/destino;..."): só para rodar fora do Windows com as pastas montadas em outro caminho. */
const MAP=String(process.env.RIP_MAP||"").split(";").filter(Boolean).map(x=>x.split("=>"));
const mapPath=p=>{for(const [a,b] of MAP)if(a&&b&&String(p).toLowerCase().startsWith(a.toLowerCase()))return b+String(p).slice(a.length).replace(/\\/g,"/");return p;};
const readJSON=p=>{try{return JSON.parse(fs.readFileSync(p,"utf8").replace(/^\uFEFF/,""));}catch{return null;}};

function resolveExe(input){
 const p=path.resolve(String(input||""));
 if(!p||p.length>400||!fs.existsSync(p))throw Error("Caminho não encontrado: "+input);
 if(/\.lnk$/i.test(p))return BX.parseLnk(fs.readFileSync(p)).target;
 return p;
}
function messagesFor(dir,man){
 const base=path.join(dir,"_locales");if(!fs.existsSync(base))return null;
 for(const loc of ["pt_BR","pt","pt_PT",man&&man.default_locale,"en"].filter(Boolean)){const m=readJSON(path.join(base,loc,"messages.json"));if(m)return m;}
 return null;
}
function latestVersionDir(dir){
 if(fs.existsSync(path.join(dir,"manifest.json")))return dir;
 let subs=[];try{subs=fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);}catch{}
 subs.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 for(const s of subs.reverse())if(fs.existsSync(path.join(dir,s,"manifest.json")))return path.join(dir,s);
 return null;
}
function scanBrowser(input,env){
 const exe=resolveExe(input);
 const browser=BX.browserFromExe(exe);
 if(!browser)throw Error("Não reconheci um navegador neste atalho: "+exe);
 const e=env||{appdata:process.env.APPDATA,localappdata:process.env.LOCALAPPDATA};
 const roots=BX.profileRoots(browser.id,e).map(r=>r.split("/").join(path.sep)).filter(r=>fs.existsSync(r));
 const out={browser,exe,roots,profiles:[]};
 if(!browser.chromium){out.aviso="Firefox: leitura de extensões (.xpi) ainda não implementada.";return out;}
 for(const root of roots){
  const ls=readJSON(path.join(root,"Local State"));
  for(const pr of BX.profilesFromLocalState(ls)){
   const pdir=path.join(root,pr.dir);if(!fs.existsSync(pdir))continue;
   const prefs=[readJSON(path.join(pdir,"Secure Preferences")),readJSON(path.join(pdir,"Preferences"))].filter(Boolean);
   const exts=BX.listExtensions(prefs).map(x=>{
    const raw=BX.extensionDir(x,pdir.split(path.sep).join("/"));
    const dir=raw?latestVersionDir(mapPath(raw).split("/").join(path.sep)):null;
    let nome=x.name,versao=x.version;
    if(dir&&(x.needsDiskManifest||/^__MSG_/.test(nome))){
     const man=readJSON(path.join(dir,"manifest.json"))||{};
     nome=BX.msg(nome||man.name||"",messagesFor(dir,man))||path.basename(dir);
     versao=versao||String(man.version||"");
    }
    return {...x,name:nome||x.id,version:versao,dir};
   });
   out.profiles.push({dir:pr.dir,name:pr.name,path:pdir,extensions:exts});
  }
 }
 return out;
}
function walk(root,out,rel,depth){
 if(depth>8||out.length>=4000)return;
 let list;try{list=fs.readdirSync(path.join(root,rel),{withFileTypes:true});}catch{return;}
 for(const d of list){
  const r=rel?rel+"/"+d.name:d.name;
  if(d.isDirectory()){if(d.name!=="node_modules"&&d.name!==".git")walk(root,out,r,depth+1);}
  else if(d.isFile()){let size=0;try{size=fs.statSync(path.join(root,r)).size;}catch{}out.push({path:r,size});}
 }
}
function dossierFromDir(dirIn){
 const dir=latestVersionDir(path.resolve(String(dirIn||"")));
 if(!dir)throw Error("Pasta sem manifest.json de extensão");
 const man=readJSON(path.join(dir,"manifest.json"));if(!man)throw Error("manifest.json ilegível");
 const files=[];walk(dir,files,"",0);
 let budget=40*1024*1024;
 const read=rel=>{const p=path.join(dir,rel.split("/").join(path.sep));const st=fs.statSync(p);if(st.size>8*1024*1024||st.size>budget)return "";budget-=st.size;return fs.readFileSync(p,"utf8");};
 const d=BX.extensionDossier({manifest:man,files,read,messages:messagesFor(dir,man)});
 d.pasta=dir;
 return d;
}
module.exports={BX,resolveExe,scanBrowser,dossierFromDir,latestVersionDir};
