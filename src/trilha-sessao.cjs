"use strict";
const fs=require("node:fs"),p=require("node:path"),{createHash}=require("node:crypto");
const trail=require("./core/trilha-evento.cjs");
function scan(root,allowed,entry,id,graph){
 if(!Array.isArray(allowed)||!allowed.includes(entry)||typeof entry!=="string"||!/^[-\w .()\/]+\.html?$/i.test(entry))throw Error("HTML fora da sessão de aula");
 const rr=fs.realpathSync(root);
 function read(name,cap){
   if(!allowed.includes(name)||p.isAbsolute(name)||name.includes("\\")||name.split("/").some(x=>x===".."||x==="."||x===".git"))return null;
   const f=fs.realpathSync(p.resolve(rr,name)),rel=p.relative(rr,f);
   if(!rel||rel===".."||rel.startsWith(".."+p.sep)||p.isAbsolute(rel))return null;
   const st=fs.statSync(f);
   if(!st.isFile()||st.size>cap)return null;
   return fs.readFileSync(f,"utf8");
 }
 const html=read(entry,240000);if(html===null)throw Error("HTML não legível no limite do laboratório");
 const scripts=[];let sampled=0;const seen=new Set();
 // Only local scripts explicitly referenced by the chosen page; no recursive discovery.
 for(const s of html.replace(/<!--[\s\S]*?-->/g,"").matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)){
   const raw=s[1].split(/[?#]/,1)[0];
   if(!/^[-\w .()/]+\.(js|mjs|cjs)$/i.test(raw)||raw.startsWith("/")||raw.split("/").includes(".."))continue;
   const f=p.posix.normalize(p.posix.join(p.posix.dirname(entry),raw));
   if(seen.has(f)||seen.size>=60)continue;seen.add(f);
   let code;try{code=read(f,180000)}catch(_){continue;}
   if(code===null||sampled+code.length>1700000)continue;sampled+=code.length;scripts.push({file:f,code});
 }
 const js=[];let bytes=0;
 scripts.sort((a,b)=>Number(b.code.includes(id))-Number(a.code.includes(id)));
 for(const f of scripts){if(js.length<14&&bytes+f.code.length<=530000){js.push(f);bytes+=f.code.length;}}
 const scope=createHash("sha256").update(rr.toLowerCase()).digest("hex").slice(0,28);
 return trail.infer({id,scope,html:{file:entry,code:html},js},graph);
}
module.exports={scan,review:trail.review};

