"use strict";
function createSource(){
 const packageName=s=>typeof s==="string"&&s.length<=214&&/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(s);
 function inspectManifest(text){
  if(typeof text!=="string"||text.length>250000)throw Error("Manifesto grande ou inválido");
  const obj=JSON.parse(text);if(!obj||typeof obj!=="object"||Array.isArray(obj))throw Error("package.json inválido");
  const groups={};for(const k of ["dependencies","devDependencies","peerDependencies","optionalDependencies"]){
   const x=obj[k]??{};if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length>2000)throw Error("Dependências inválidas");
   groups[k]=Object.keys(x).filter(packageName).sort();
  }
  const scripts=obj.scripts??{};if(!scripts||typeof scripts!=="object"||Array.isArray(scripts)||Object.keys(scripts).length>1000)throw Error("Scripts inválidos");
  const names=Object.keys(scripts).filter(s=>/^[a-zA-Z0-9:_-]{1,80}$/.test(s)).sort();
  const main=typeof obj.main==="string"&&/^[a-zA-Z0-9_.\/-]{1,150}$/.test(obj.main)&&!obj.main.startsWith("/")&&!obj.main.split("/").includes("..")?obj.main:null;
  return {name:packageName(obj.name)?obj.name:null,version:typeof obj.version==="string"&&/^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][a-zA-Z0-9.-]+)?$/.test(obj.version)&&obj.version.length<=80?obj.version:null,main,moduleType:["module","commonjs"].includes(obj.type)?obj.type:"não declarado",dependencies:groups,scriptNames:names,scope:"metadados declarados; sem execução ou resolução de dependências"};
 }
 function outline(text,extension){
  if(typeof text!=="string"||text.length>500000||!["js","mjs","cjs","ts","tsx","jsx","py"].includes(extension))throw Error("Arquivo não suportado");
  const declarations=[],lines=text.split(/\r?\n/);const py=extension==="py";
  for(let i=0;i<lines.length&&declarations.length<500;i++){
   const line=lines[i];let m=py?line.match(/^\s*(?:(async)\s+)?(def|class)\s+([A-Za-z_]\w*)\s*[(:(]/):line.match(/^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(function|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)\b/);
   if(m)declarations.push({line:i+1,kind:py?m[2]:m[1],name:py?m[3]:m[2]});
  }
  return {lines:lines.length,declarations,scope:"heurística textual; pode incluir comentários/strings e omitir declarações; AST pendente"};
 }
 return {inspectManifest,outline};
}
const RIPSource=createSource();
if(typeof module!=="undefined"&&module.exports)module.exports=RIPSource;else globalThis.RIPSource=RIPSource;
