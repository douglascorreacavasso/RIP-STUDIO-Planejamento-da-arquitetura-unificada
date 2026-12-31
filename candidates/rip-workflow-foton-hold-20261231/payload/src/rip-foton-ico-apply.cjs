'use strict'
const fs=require('fs'),p=require('path'),{sha,directory}=require('./rip-foton-frames.cjs'),{resolve}=require('./oficina.cjs');
// Independent multi-ICO format path. Original PNG/logo.apply contract remains unchanged.
function applyMulti(root,ico,version,expectedHash,logo){
 if(!Buffer.isBuffer(ico)||ico.length>4000000||sha(ico)!==expectedHash)throw Error('Prévia ICO divergente');
 const frames=directory(ico,{png:true});if(fs.realpathSync(root)!==root)throw Error('Destino mudou');
 const current=logo.load(root);if(current.version!==version)throw Error('Ícone mudou fora do RIP');
 // Current exact-palette policy is pinned to 256px PNG; do not bypass it with a multi-frame route.
 if(fs.lstatSync(p.join(root,'rip-logo-identity.json'),{throwIfNoEntry:false}))throw Error('Perfil de logotipo ativo exige revisão multiframe antes de aplicar');
 const names=new Set(['icone.ico']);if(current.name&&current.name.toLowerCase().endsWith('.ico'))names.add(current.name);
 const backup=fs.mkdtempSync(p.join(root,'.rip-logo-frames-')),before=new Map(),written=[];
 try{
  for(const name of names){const f=resolve(root,name);if(fs.existsSync(f)){const old=fs.readFileSync(f);before.set(name,old);fs.writeFileSync(p.join(backup,name.replaceAll('/','-')),old,{flag:'wx'});}}
  fs.writeFileSync(p.join(backup,'alteracoes.json'),JSON.stringify([...names].map(n=>({arquivo:n,novo:!before.has(n)})),null,2),{flag:'wx'});
  for(const name of names){const target=resolve(root,name),temp=p.join(backup,'tmp'+written.length);const old=before.get(name);
   if(old&&(!fs.existsSync(target)||sha(fs.readFileSync(target))!==sha(old)))throw Error('Conflito de gravação');
   if(!old&&fs.existsSync(target))throw Error('Arquivo surgiu antes de gravar');
   fs.writeFileSync(temp,ico,{flag:'wx'});if(old)fs.renameSync(temp,target);else{fs.copyFileSync(temp,target,fs.constants.COPYFILE_EXCL);fs.unlinkSync(temp)}
   written.push(name);
  }
 }catch(e){for(const name of written){const target=resolve(root,name);if(before.has(name))fs.writeFileSync(target,before.get(name));else fs.unlinkSync(target)}throw e}
 return {backup,files:written,version:logo.load(root).version,frames:frames.map(e=>[e.w,e.h]),png_preservado:true,formato:'ICO multiframe'};
}
module.exports={applyMulti};
