'use strict'
const fs=require('fs'),p=require('path'),crypto=require('crypto'),frames=require('./rip-foton-frames.cjs'),multi=require('./rip-foton-ico-apply.cjs');
const FORBIDDEN_SHA='7b73ccf9dc605bd878f05c7827ab365e34f0b50171f6feda819ad6591417cae1';
function readSource(path){
 const real=fs.realpathSync(path),st=fs.lstatSync(path);
 if(!st.isFile()||st.isSymbolicLink()||st.size>2000000||st.size<24||real!==p.resolve(path))throw Error('Fonte precisa ser arquivo regular, sem links, de até 2MB');
 if(/(^|[\\/])visipics([\\/.]|$)/i.test(real))throw Error('Fonte VisiPics original sem autorização de derivação comprovada');
 const b=fs.readFileSync(real),hash=frames.sha(b);
 if(hash===FORBIDDEN_SHA)throw Error('Fonte VisiPics original: direito de modificação não demonstrado');
 const ico=b.toString('hex',0,4)==='00000100',png=b.toString('hex',0,8)==='89504e470d0a1a0a';
 if(!ico&&!png)throw Error('Escolha PNG ou ICO, não executável');
 const dims=ico?frames.directory(b).map(x=>[x.w,x.h]):[[b.readUInt32BE(16),b.readUInt32BE(20)]];
 if(dims.some(d=>d.some(n=>n<1||n>256)))throw Error('Todas as dimensões devem ser 1–256 px; não haverá reamostragem');
 return {path:real,hash,b,dims,format:ico?'ICO':'PNG'};
}
function rejectReviewHold(root){
 const resolved=p.resolve(root);let q=resolved;
 while(true){if(fs.lstatSync(p.join(q,'RIP-ESTUDO','01-FICHA-BIM.json'),{throwIfNoEntry:false}))throw Error('Ficha HOLD é somente revisão; escolha a fonte independente canônica');const parent=p.dirname(q);if(parent===q)break;q=parent}
 return resolved;
}
const norm=x=>typeof x==='string'&&p.isAbsolute(x)?p.resolve(x).toLowerCase():'';
function resolveLogoTarget(requested,rows){
 const root=rejectReviewHold(requested);if(!Array.isArray(rows))throw Error('Registro nativo indisponível');
 const matches=rows.filter(c=>c?.local&&c.root&&!c.reviewOnly&&!c.sourceAlias&&[c.root,c.installationRoot,c.sourceRoot].some(x=>norm(x)===norm(root)));
 const effective=new Set(matches.map(c=>norm(c.root)));
 if(effective.size>1)throw Error('Mais de uma origem de execução; escolha identidade canônica');
 if(matches.length)return rejectReviewHold(matches[0].root);
 return root;
}
function create({logoSessions,logo,selectFile,confirm,record=()=>{},worker=frames.preview,multiApply=multi.applyMulti,authorizeProject=async a=>rejectReviewHold(a.root)}){
 const sessions=new Map();
 async function project(id){const a=logoSessions.get(id);if(!a)throw Error('Selecione projeto local');rejectReviewHold(a.root);const effective=await authorizeProject(a);if(norm(effective)!==norm(a.root))throw Error('Origem vinculada mudou; reabra');const v=logo.load(a.root).version;if(v!==a.version)throw Error('Projeto mudou; reabra');return a}
 function same(s){return readSource(s.path).hash===s.hash}
 async function handle(key,d){
  if(!['fotonLogoSelect','fotonLogoPreview','fotonLogoApply','fotonLogoCancel'].includes(key))throw Error('Operação inválida');
  if(!d||typeof d.id!=='string')throw Error('Sessão inválida');
  if(key==='fotonLogoCancel'){sessions.delete(d.id);return {cancelado:true}}
  const a=await project(d.id);
  if(key==='fotonLogoSelect'){
   sessions.delete(d.id);
   if(!['proprio','licenca_derivacao'].includes(d.license)||typeof d.provenance!=='string'||!d.provenance.trim()||d.provenance.length>500)throw Error('Declare fonte própria/autorização de derivação e procedência');
   const path=await selectFile();if(!path)return {cancelado:true};const s=readSource(path);
   if(!(await confirm('Autorizar prévia cromática somente desta fonte?',s.path+'\nLicença declarada: '+d.license+'\nProcedência: '+d.provenance+'\nSHA256: '+s.hash+'\nNenhuma gravação será feita.')))return {cancelado:true};
   await project(d.id);if(!same(s))throw Error('Fonte mudou; selecione novamente');
   if(sessions.size>=8)sessions.delete(sessions.keys().next().value);
   sessions.set(d.id,{...s,version:a.version,license:d.license,provenance:d.provenance});
   return {format:s.format,dims:s.dims,sourceName:p.basename(s.path),sha256:s.hash,license:d.license,provenance:d.provenance};
  }
  const s=sessions.get(d.id);if(!s||s.version!==a.version||!same(s))throw Error('Fonte/projeto mudou; selecione novamente');
  if(key==='fotonLogoPreview'){
   delete s.preview;const result=worker(true,s.b,d.sourceColor,d.tolerance);
   if(result.receipt.source_sha256!==s.hash||result.receipt.autoriza_aplicar!==false)throw Error('Recibo inválido');
   const token=crypto.randomUUID();s.preview={token,ico:result.ico,png:result.previewFrames[0],receipt:result.receipt};
   return {id:token,sourceName:p.basename(s.path),receipt:result.receipt,sourceFrames:result.sourceFrames,previewFrames:result.previewFrames};
  }
  if(!s.preview||d.previewId!==s.preview.token)throw Error('Prévia não corresponde à revisão aprovada');
  const v=s.preview;delete s.preview; // ID de prévia é de uso único.
  if(!(await confirm('Aplicar exatamente a prévia FOTON revisada?',s.path+'\nProjeto: '+a.root+'\n'+s.dims.map(q=>q.join('×')).join(', ')+'\nSHA ICO: '+v.receipt.ico_sha256+'\nBackup será criado.')))return {cancelado:true};
  await project(d.id);if(!same(s)||frames.sha(v.ico)!==v.receipt.ico_sha256)throw Error('Fonte/prévia mudou');
  // PNG 256 mantém encadeamento original, os outros tamanhos e ICOs usam transação multiframe separada.
  const legacy=s.format==='PNG'&&s.dims.length===1&&s.dims[0][0]===256&&s.dims[0][1]===256;
  const out=legacy?logo.apply(a.root,v.png,a.version):multiApply(a.root,v.ico,a.version,v.receipt.ico_sha256,logo);
  a.version=out.version;sessions.delete(d.id);record(a.root,'Logotipo FOTON integrado');return out;
 }
 return {handle};
}
module.exports={create,readSource,resolveLogoTarget,rejectReviewHold};
