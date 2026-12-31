'use strict'
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const sha=(x,alg='sha256')=>crypto.createHash(alg).update(x).digest('hex');
const key=v=>typeof v==='string'&&p.isAbsolute(v)?p.resolve(v).toLowerCase():'';
const same=(a,b)=>!!key(a)&&key(a)===key(b);
const safeRoot=root=>{if(!key(root))throw Error('Raiz absoluta obrigatória.');const st=fs.lstatSync(root);if(!st.isDirectory()||st.isSymbolicLink()||!same(fs.realpathSync(root),root))throw Error('Pasta inválida ou redirecionada.');return p.resolve(root)};
const read=(f,max=2e6)=>{const s=fs.lstatSync(f);if(!s.isFile()||s.isSymbolicLink()||s.size>max||!same(fs.realpathSync(f),f))throw Error('Registro inválido.');return JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))};
const registry=dir=>p.join(dir,'project-source-links-v1.json');
const id=v=>typeof v==='string'&&/^local-[a-f0-9]{64}$/.test(v);
function load(dir){const f=registry(dir);if(!fs.existsSync(f))return {};const r=read(f);if(r.schema!=='rip.project-source-links/1'||!r.links||Array.isArray(r.links)||typeof r.links!=='object')throw Error('Registro de vínculos inválido, preservado.');return r.links}
function parentFor(c,rows){
 if(!c.local||!c.root||!c.objetivo)return null;
 try{
  safeRoot(c.root);
  if(fs.existsSync(p.join(c.root,'RIP-ESTUDO','01-FICHA-BIM.json')))return null;
  const f=p.join(c.root,'RIP-ESTUDO','01-FICHA-TAREFA.json'),r=read(f).entries;
  if(!Array.isArray(r)||r.length!==1)return null;
  const t=r[0];if(t.id!==c.objetivo||t.tipo!=='melhoria_de_software'||!t.origem_codigo||same(c.root,t.origem_codigo))return null;
  const candidates=rows.filter(x=>x.local&&!x.objetivo&&same(x.root,t.origem_codigo));
  if(candidates.length!==1)return null;
  safeRoot(candidates[0].root);
  return candidates[0].id;
 }catch{return null}
}
function decorate(rows){return rows.map(c=>({...c,canonicalProjectId:parentFor(c,rows)||c.id}))}
function sourceInfo(root){
 root=safeRoot(root);const mf=p.join(root,'MANIFEST-GIT-ORIGEM.json'),m=read(mf,4e6);
 if(!/^[a-z][a-z0-9-]*-analysis-source-snapshot\/1$/.test(m.schema||'')||! /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(m.repository||'')||!/^[a-f0-9]{40}$/.test(m.canonical_commit||'')||!Array.isArray(m.sources)||m.sources.length!==m.source_count||!m.sources.length||m.sources.length>5000)throw Error('Manifesto de fonte não reconhecido.');
 let bytes=0,code=0;const seen=new Set();
 for(const s of m.sources){const rel=s.path;if(typeof rel!=='string'||rel.includes('\\')||rel.includes(':')||rel.startsWith('/')||rel.split('/').some(a=>!a||a==='.'||a==='..')||seen.has(rel.toLowerCase())||!Number.isSafeInteger(s.size_bytes)||s.size_bytes<0||s.size_bytes>8e6||!/^[a-f0-9]{64}$/.test(s.sha256||'')||!/^[a-f0-9]{40}$/.test(s.git_blob_sha1||''))throw Error('Entrada de fonte inválida.');
  seen.add(rel.toLowerCase());const f=p.join(root,...rel.split('/')),st=fs.lstatSync(f);if(!st.isFile()||st.isSymbolicLink()||!same(fs.realpathSync(f),f)||st.size!==s.size_bytes)throw Error('Fonte divergente: '+rel);
  bytes+=st.size;if(bytes>50e6)throw Error('Manifesto excede limite de análise.');
  const b=fs.readFileSync(f);if(sha(b)!==s.sha256||sha(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1')!==s.git_blob_sha1)throw Error('Hash de fonte divergente: '+rel);
  if(/\.(?:js|cjs|mjs|py|ts|tsx|jsx|html|cs|java|cpp|go|rs)$/i.test(rel))code++;
 }
 if(!code||m.source_bytes!==bytes)throw Error('Manifesto não contém código ou total divergente.');
 const docs=m.analysis_documents||[];if(!Array.isArray(docs)||docs.length>50)throw Error('Documentos anexos inválidos.');
 for(const x of docs){const rel=x.path;if(typeof rel!=='string'||rel.includes('\\')||rel.includes(':')||rel.startsWith('/')||rel.split('/').some(a=>!a||a==='.'||a==='..')||seen.has(rel.toLowerCase())||!Number.isSafeInteger(x.size_bytes)||x.size_bytes<0||x.size_bytes>2e6||!/^[a-f0-9]{64}$/.test(x.sha256||''))throw Error('Documento anexo inválido.');const f=p.join(root,...rel.split('/')),st=fs.lstatSync(f);if(!st.isFile()||st.isSymbolicLink()||!same(fs.realpathSync(f),f)||st.size!==x.size_bytes||sha(fs.readFileSync(f))!==x.sha256)throw Error('Documento anexo divergente: '+rel);seen.add(rel.toLowerCase())}
 seen.add('manifest-git-origem.json');
 let count=0;const walk=(dir,rel='')=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(++count>10000)throw Error('Snapshot contém itens demais.');const name=rel+e.name,f=p.join(dir,e.name);if(e.isSymbolicLink()||!same(fs.realpathSync(f),f))throw Error('Snapshot contém redirecionamento.');if(e.isDirectory())walk(f,name+'/');else if(!e.isFile()||!seen.has(name.toLowerCase()))throw Error('Arquivo fora do manifesto: '+name)}};
 walk(root);
 return {root,repository:m.repository,commit:m.canonical_commit,manifestSha:sha(fs.readFileSync(mf)),files:m.sources.length,bytes,code};
}
function assertBinding(c,info,rows,conversations,links){
 if(!c?.local||!id(c.id)||!c.final?.existe||c.objetivo||!same(c.root,c.final.caminho))throw Error('Escolha o projeto original, não uma ficha de revisão.');
 if(same(info.root,c.root)||rows.some(x=>x.id!==c.id&&same(x.root,info.root))||Object.entries(links).some(([k,v])=>k!==c.id&&same(v.source?.root,info.root)))throw Error('Fonte já pertence a outro registro ou à própria instalação.');
 if(links[c.id]){if(same(links[c.id].source.root,info.root)&&links[c.id].source.manifestSha===info.manifestSha)return 'already';throw Error('Vínculo existente preservado; revisão explícita necessária.')}
 for(const conv of conversations){for(const o of conv?.objectives||[]){if(['native_planning','native_executing','native_execution_uncertain','native_verifying','native_verification_uncertain'].includes(o.phase))throw Error('Operação em andamento/incerta; reconcilie primeiro.');
  if(o.nativeRoot&&!same(o.nativeRoot,info.root)&&!['native_executed','native_abstained','native_execution_not_confirmed','native_rolled_back','native_recommendation_verified','native_recommendation_abstained','cancelled','legacy_history_only'].includes(o.phase))throw Error('Objetivo aberto vinculado a outra raiz.');}}
 return 'new';
}
function bind(dir,c,info,rows,conversations){const lock=registry(dir)+'.lock';let fd;try{fd=fs.openSync(lock,'wx');const links=load(dir);const state=assertBinding(c,info,rows,conversations,links);if(state==='already')return links[c.id];const fresh=sourceInfo(info.root);if(fresh.manifestSha!==info.manifestSha)throw Error('Manifesto mudou durante confirmação.');const r={projectId:c.id,installation:safeRoot(c.root),source:fresh,at:Date.now(),receiptId:'source-'+sha(JSON.stringify([c.id,fresh.root,fresh.manifestSha]))};links[c.id]=r;const f=registry(dir),tmp=f+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify({schema:'rip.project-source-links/1',links},null,2),{flag:'wx'});fs.renameSync(tmp,f);return r}finally{if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}}
function apply(dir,rows,{execution=false}={}){const links=load(dir);return decorate(rows).map(c=>{const l=links[c.id];if(!l){const owners=Object.entries(links).filter(([k,v])=>k!==c.id&&rows.some(x=>x.id===k)&&same(v.source?.root,c.root));if(owners.length===1)return {...c,canonicalProjectId:owners[0][0],sourceAlias:true,...(execution?{root:null}:{})};return c;}if(l.projectId!==c.id||!same(l.installation,c.root))throw Error('Vínculo divergente.');const root=safeRoot(l.source.root);if(sha(fs.readFileSync(p.join(root,'MANIFEST-GIT-ORIGEM.json')))!==l.source.manifestSha)throw Error('Manifesto alterado; vínculo requer revisão.');return {...c,installationRoot:c.root,sourceRoot:root,sourceLink:l,...(execution?{root}:{}),pastas:[...c.pastas,{rotulo:'Fonte vinculada (snapshot de trabalho)',caminho:root,existe:true}]}})}
function objectiveProgress(dir,rows,Q){
 const own=new Map();
 for(const c of rows){const f=p.join(dir,'project-dialogue-v1',sha(c.id)+'.json');
  try{if(!fs.existsSync(f)){own.set(c.id,[]);continue}const r=read(f,Q.MAX_BYTES);if(r.schema!=='rip.project-dialogue/1'||r.projectId!==c.id)throw Error('Conversa divergente.');own.set(c.id,Q.summary(Q.normalize(r)))}catch{own.set(c.id,null)}
 }
 return rows.map(c=>{const ids=rows.filter(x=>x.id===c.id||x.canonicalProjectId===c.id).map(x=>x.id),all=ids.flatMap(i=>own.get(i)||[]),pending=all.filter(o=>o.open&&!o.archived),selected=pending.filter(o=>o.selected),focus=(pending.find(o=>o.busy)||selected[0]||pending[0]),proved=all.filter(o=>o.phase==='native_executed'&&o.lastReceipt?.executionConfirmed===true).length;
 return {...c,objectiveProgress:{error:ids.some(i=>own.get(i)===null),pending:pending.length,proved,phase:focus?.statusLabel||null,clarification:pending.filter(o=>o.phase==='native_clarification_required').length}};
 });
}
module.exports={decorate,sourceInfo,assertBinding,bind,apply,load,same,objectiveProgress};
