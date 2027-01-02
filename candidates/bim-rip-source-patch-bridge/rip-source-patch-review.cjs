'use strict';
// Generic source-only patch inspection. No extraction, no source writes, no execution token.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const Q=require('./rip-objective-queue.cjs'),F=require('./rip-relocation-fence.cjs'),Fila=require('./mesas/fila.cjs');
const registry=require('./rip-source-patch-policies.json'),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),hash=x=>sha(JSON.stringify(x)),ok=(x,m)=>{if(!x)throw Error(m)};
const HEX=/^[a-f0-9]{64}$/,ID=/^local-[a-f0-9]{64}$/,MAX=16*1024*1024;
const canonical=x=>p.resolve(x).toLowerCase(),pathKey=x=>process.platform==='win32'?canonical(x):p.resolve(x),same=(a,b)=>pathKey(a)===pathKey(b);
const within=(a,b)=>{const r=p.relative(pathKey(a),pathKey(b));return !r||(!p.isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+p.sep))};
function safeRel(r,dep=false,archive=false){
 ok(typeof r==='string'&&r.length<220&&!r.includes('\\')&&r.split('/').every(v=>/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,89}$/.test(v)&&!v.endsWith('.')&&!/^(dados|saida|data|outputs?|credentials?|secrets?|weights?|profiles?|photos?|private|restricted|id_rsa|con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(v)),'Caminho não permitido');
 if(!archive)ok((dep?/\.(js|mjs|cjs|py|ts|tsx|jsx|css|html|json|wasm)$/i:/\.(js|mjs|cjs|py|ts|tsx|jsx|css|html|json)$/i).test(r),'Extensão fora do escopo de fonte');
 return r;
}
function dir(x){const s=fs.lstatSync(x);ok(s.isDirectory()&&!s.isSymbolicLink()&&same(fs.realpathSync(x),x),'Pasta inválida/redirecionada');return p.resolve(x)}
function file(x,max=MAX){const s=fs.lstatSync(x);ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<=max&&same(fs.realpathSync(x),x),'Arquivo inválido/redirecionado');const fd=fs.openSync(x,'r');try{const q=fs.fstatSync(fd);ok(q.isFile()&&q.ino===s.ino&&q.dev===s.dev&&q.size===s.size&&q.nlink===1,'Arquivo mudou durante leitura');const b=fs.readFileSync(fd);ok(b.length===q.size&&same(fs.realpathSync(x),x),'Arquivo mudou durante leitura');return b}finally{fs.closeSync(fd)}}
function descend(root,rel,missing=false){let cur=root;const a=rel.split('/');for(let i=0;i<a.length;i++){cur=p.join(cur,a[i]);let s;try{s=fs.lstatSync(cur)}catch(e){if(e.code==='ENOENT'&&missing)return null;throw e}ok(!s.isSymbolicLink()&&same(fs.realpathSync(cur),cur),'Caminho redirecionado');if(i<a.length-1)ok(s.isDirectory(),'Componente não é pasta')}return cur}
function policyFor(id){ok(registry.schema==='rip.source-patch-policies/1'&&Array.isArray(registry.policies),'Política nativa inválida');const q=registry.policies.filter(x=>x.projectId===id);ok(q.length<=1,'Política duplicada');return q[0]||null}
function validatePolicy(a){
 ok(a?.schema==='rip.source-patch-policy/1'&&ID.test(a.projectId)&&typeof a.rootName==='string'&&/^[\w.-]+$/.test(a.rootName)&&HEX.test(a.packageSha)&&HEX.test(a.manifestSha)&&Number.isSafeInteger(a.packageBytes)&&a.packageBytes>0&&a.packageBytes<=MAX,'Política de patch inválida');
 ok(Array.isArray(a.files)&&a.files.length>0&&a.files.length<=300&&a.dependencies&&typeof a.dependencies==='object'&&Object.keys(a.dependencies).length<=300&&Array.isArray(a.absentDirectories)&&a.absentDirectories.length<=50&&Array.isArray(a.archiveEntries)&&a.archiveEntries.length<=500,'Escopo inválido');
 const seen=new Set(),add=x=>{const k=x.toLowerCase();ok(!seen.has(k),'Caminho duplicado');seen.add(k)};
 for(const x of a.files){safeRel(x.path);add(x.path);ok(['replace','add'].includes(x.action)&&HEX.test(x.after_sha256)&&Number.isSafeInteger(x.bytes)&&x.bytes>=0&&x.bytes<=MAX&&(x.action==='replace'?HEX.test(x.before_sha256)&&x.before_sha256!==x.after_sha256:x.before_sha256===null),'Entrada de patch inválida')}
 for(const [x,v] of Object.entries(a.dependencies)){safeRel(x,true);add(x);ok(HEX.test(v),'Dependência sem hash')}
 for(const x of a.absentDirectories){safeRel(x,true,true);ok(a.files.some(y=>y.action==='add'&&y.path.startsWith(x+'/'))&&a.files.every(y=>!y.path.startsWith(x+'/')||y.action==='add')&&!Object.keys(a.dependencies).some(y=>y.startsWith(x+'/')),'Pasta ausente inválida')}
 const entries=new Map();let total=0;for(const x of a.archiveEntries){safeRel(x.path,true,true);ok(/\.(?:js|mjs|cjs|py|ts|tsx|jsx|css|html|json|md|txt)$/i.test(x.path),'Item ZIP fora de fonte/documentação');ok(!entries.has(x.path.toLowerCase())&&HEX.test(x.sha256)&&Number.isSafeInteger(x.bytes)&&x.bytes>=0&&x.bytes<=MAX,'Entrada ZIP inválida');entries.set(x.path.toLowerCase(),x);total+=x.bytes}
 ok(total<=50*1024*1024&&entries.get('manifest.json')?.sha256===a.manifestSha,'Manifesto/limite ZIP inválido');
 for(const x of a.files){const y=entries.get(x.path.toLowerCase());ok(y?.path===x.path&&y.bytes===x.bytes&&y.sha256===x.after_sha256,'Arquivo candidato fora do inventário ZIP')}
 ok(Array.isArray(a.evidenceRefs)&&a.evidenceRefs.length<=32&&a.evidenceRefs.every(x=>/^[a-z0-9-]+$/.test(x.kind)&&HEX.test(x.sha256))&&Array.isArray(a.holds)&&a.holds.length>0,'Evidências/HOLD inválidos');
 return entries;
}
function baseProof(root,a){
 dir(root);ok(p.basename(root).toLowerCase()===a.rootName.toLowerCase()&&a.projectId==='local-'+sha(canonical(root)),'Identidade da raiz divergente');
 const replacements=[],adds=[],dependencies=[];
 for(const x of a.files){const path=descend(root,x.path,x.action==='add');if(x.action==='add'){ok(path===null,'Inclusão não está ausente: '+x.path);adds.push(x.path)}else{const b=file(path);ok(sha(b)===x.before_sha256,'Preimage divergiu: '+x.path);replacements.push({path:x.path,sha256:sha(b),bytes:b.length})}}
 for(const [rel,pin] of Object.entries(a.dependencies)){const b=file(descend(root,rel));ok(sha(b)===pin,'Dependência divergiu: '+rel);dependencies.push({path:rel,sha256:pin,bytes:b.length})}
 for(const rel of a.absentDirectories)ok(descend(root,rel,true)===null,'Diretório novo já existe: '+rel);
 const result={replacements,adds,dependencies,absentDirectories:a.absentDirectories};return {...result,baseDigest:hash(result)}
}
function verifyArchive(zip,a,entries=validatePolicy(a)){
 const b=file(zip);ok(b.length===a.packageBytes&&sha(b)===a.packageSha,'ZIP não corresponde à política aprovada');
 // Bounded classic single-disk ZIP, central directory exact inventory; no extraction of any entry.
 const end=b.length-22;ok(end>=0&&b.readUInt32LE(end)===0x06054b50&&b.readUInt16LE(end+4)===0&&b.readUInt16LE(end+6)===0&&b.readUInt16LE(end+20)===0,'ZIP inválido');
 const count=b.readUInt16LE(end+10),start=b.readUInt32LE(end+16),size=b.readUInt32LE(end+12);ok(count===entries.size&&b.readUInt16LE(end+8)===count&&start+size===end,'Inventário ZIP divergente');
 let off=start;const seen=new Set(),ranges=[];
 for(let i=0;i<count;i++){
  ok(off+46<=end&&b.readUInt32LE(off)===0x02014b50,'Diretório ZIP inválido');
  const flags=b.readUInt16LE(off+8),method=b.readUInt16LE(off+10),compressed=b.readUInt32LE(off+20),raw=b.readUInt32LE(off+24),n=b.readUInt16LE(off+28),extra=b.readUInt16LE(off+30),comment=b.readUInt16LE(off+32),mode=b.readUInt32LE(off+38)>>>16,l=b.readUInt32LE(off+42);
  ok(off+46+n+extra+comment<=end&&!(flags&~0x800)&&[0,8].includes(method)&&raw<=MAX&&compressed<=MAX&&((mode&0xf000)===0||(mode&0xf000)===0x8000),'ZIP link/flag/compressão proibida');
  const name=b.subarray(off+46,off+46+n).toString('utf8');safeRel(name,true,true);const expected=entries.get(name.toLowerCase());
  ok(expected?.path===name&&!seen.has(name.toLowerCase())&&expected.bytes===raw,'Entrada ZIP inesperada');seen.add(name.toLowerCase());
  ok(l+30<=start&&b.readUInt32LE(l)===0x04034b50&&b.readUInt16LE(l+6)===flags&&b.readUInt16LE(l+8)===method&&b.readUInt32LE(l+18)===compressed&&b.readUInt32LE(l+22)===raw,'Cabeçalho ZIP divergente');
  const ln=b.readUInt16LE(l+26),le=b.readUInt16LE(l+28),from=l+30+ln+le,to=from+compressed;ok(to<=start&&b.subarray(l+30,l+30+ln).toString('utf8')===name,'Nome ZIP divergente');ranges.push([l,to]);
  const chunk=b.subarray(from,to),out=method===0?chunk:zlib.inflateRawSync(chunk,{maxOutputLength:Math.max(1,raw)});
  ok(out.length===raw&&sha(out)===expected.sha256,'Hash de entrada ZIP divergente: '+name);
  off+=46+n+extra+comment;
 }
 ranges.sort((a,b)=>a[0]-b[0]);ok(off===end&&ranges[0][0]===0&&ranges.every((x,i)=>!i||ranges[i-1][1]===x[0])&&ranges.at(-1)[1]===start,'ZIP contém dados fora do inventário');
 return {archiveSha:a.packageSha,manifestSha:a.manifestSha,files:a.files.map(x=>({path:x.path,action:x.action,beforeSha:x.before_sha256,afterSha:x.after_sha256,bytes:x.bytes})),entries:seen.size};
}
function selected(profile,id){
 const d=dir(p.join(profile,'project-dialogue-v1')),b=file(p.join(d,sha(id)+'.json'),Q.MAX_BYTES),q=Q.normalize(JSON.parse(b)),s=q.pending;
 ok(q.schema==='rip.project-dialogue/1'&&q.projectId===id&&Number.isSafeInteger(q.revision)&&s?.route==='improve'&&s.phase==='prepared'&&q.selectedId===s.requestId&&!s.handoffId&&!s.planToken&&!s.opNonce&&!s.nativeRoot,'Selecione pedido nativo novo preparado de melhoria');
 const o=q.objectives.find(x=>x.requestId===s.requestId);ok(o&&!o.archived&&!o.lastReceipt&&!o.receiptHistory?.length,'Pedido com recibo antigo não reutilizável');
 return {requestId:s.requestId,objectiveSha:sha(s.text),dialogueSha:sha(b),revision:q.revision};
}
function authority(native){const s=native.relocationAuthority(),f=F.status(),q=Fila.estado();ok(Array.isArray(s.active)&&!s.active.length&&Array.isArray(s.bindings)&&!s.bindings.length&&f.pending===0&&Array.isArray(q.rodando)&&!q.rodando.length&&Array.isArray(q.espera)&&!q.espera.length,'Autoridade/fila ocupada');return hash({s,f,q})}
function registryState(profile){const path=p.join(dir(profile),'source-patch-review-v1.json');try{const b=file(path,MAX),r=JSON.parse(b);ok(r.schema==='rip.source-patch-review-ledger/1'&&Array.isArray(r.receipts)&&r.receipts.length<=256,'Registro inválido');for(const receipt of r.receipts)ok(receipt.receiptId==='source-patch-'+hash(receipt.record)&&receipt.record?.executionConfirmed===false&&receipt.record?.objectiveComplete===false&&receipt.record?.productionPromotion===false&&receipt.record?.reviewOnly===true&&receipt.record.dialogueSha===receipt.dialogueSha&&receipt.record.authorityDigest===receipt.authorityDigest,'Recibo inválido');return {path,sha:sha(b),r}}catch(e){if(e.code==='ENOENT')return {path,sha:null,r:{schema:'rip.source-patch-review-ledger/1',receipts:[]}};throw e}}
async function snapshot({profile,native,id,zip,exclusiveHeld,bridgeGrant=null}){
 ok(exclusiveHeld===true&&ID.test(id),'Exclusividade/identidade obrigatória');
 const a=policyFor(id);ok(a,'Nenhuma política nativa de revisão de patch aprovada para este projeto');
 const entries=validatePolicy(a),c=await native.resolveRegisteredProject(id);
 ok(c?.id===id&&c.local===true&&typeof c.root==='string','Projeto canônico não localizado');
 const root=dir(c.root);ok(!within(root,zip)&&!within(profile,zip),'ZIP deve estar separado de instalação e perfil');
 const auth=authority(native),ref=selected(profile,id),initialRegistry=registryState(profile),base=baseProof(root,a),candidate=verifyArchive(zip,a,entries);
 const record={schema:'rip.source-patch-review-receipt/1',projectId:id,requestId:ref.requestId,objectiveSha:ref.objectiveSha,baseDigest:base.baseDigest,dialogueSha:ref.dialogueSha,authorityDigest:auth,policySha:hash(a),archiveSha:candidate.archiveSha,manifestSha:candidate.manifestSha,reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false};
 if(bridgeGrant){ok(HEX.test(bridgeGrant.proposalDigest)&&typeof bridgeGrant.grantId==='string','Grant de revisão inválido');record.grantId=bridgeGrant.grantId;record.proposalDigest=bridgeGrant.proposalDigest;}
 const receiptId='source-patch-'+hash(record),prior=initialRegistry.r.receipts.find(x=>x.record.projectId===id&&x.record.requestId===ref.requestId);
 ok(!prior||prior.receiptId===receiptId,'Recibo anterior divergente; reconciliar, não substituir');
 return {record,receiptId,prior,initialRegistry,base,candidate,ref,auth,root,holds:a.holds,evidenceRefs:a.evidenceRefs,digest:hash({record,ref,auth,registrySha:initialRegistry.sha,root})};
}
const result=(s,state)=>({state,receiptId:s.receiptId,projectId:s.record.projectId,requestId:s.record.requestId,objectiveSha:s.record.objectiveSha,baseDigest:s.base.baseDigest,archiveSha:s.candidate.archiveSha,manifestSha:s.candidate.manifestSha,changed:s.base.replacements.length,added:s.base.adds.length,dependencies:s.base.dependencies.length,diff:s.candidate.files,criteriaAccepted:0,holds:s.holds,evidenceRefs:s.evidenceRefs.map(x=>({...x,state:'external_declared_not_verified_locally'})),reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
async function run({profile,native,win,dialog,perguntar,id,exclusiveHeld}){
 ok(exclusiveHeld===true&&policyFor(id),'Projeto sem política de revisão aprovada');authority(native);selected(profile,id);
 const choose=await dialog.showOpenDialog(win,{title:'Escolher pacote ZIP autorizado (somente leitura)',properties:['openFile'],filters:[{name:'ZIP',extensions:['zip']}]});
 if(choose.canceled||choose.filePaths?.length!==1)return {state:'cancelled',executionConfirmed:false,objectiveComplete:false};
 const zip=choose.filePaths[0],args={profile,native,id,zip,exclusiveHeld},s=await snapshot(args);
 if(s.prior){const fresh=await snapshot(args);ok(fresh.digest===s.digest,'Estado mudou durante revisão');return result(fresh,'already_reviewed')}
 const reply=await perguntar(win,{type:'question',buttons:['Cancelar','Registrar somente revisão'],defaultId:0,cancelId:0,message:'Registrar comparação incremental de fontes?',detail:'Projeto '+id+'\nPedido '+s.ref.requestId+'\nZIP '+s.candidate.archiveSha+'\n'+s.base.replacements.length+' substituições, '+s.base.adds.length+' inclusões, '+s.base.dependencies.length+' dependências só de leitura.\n'+s.candidate.files.map(x=>x.action+' '+x.path).join('\n')+'\nNenhuma instalação, execução, promoção, aprovação funcional ou alteração do projeto.'});
 if(reply.response!==1)return {state:'cancelled',executionConfirmed:false,objectiveComplete:false};
 return commitReview(args,s,()=>true);
}
async function commitReview(args,s,grantCheck){
 ok(grantCheck()===true,'Grant ausente/revogado/expirado');
 const path=s.initialRegistry.path,lock=path+'.lock',temp=path+'.'+crypto.randomUUID()+'.tmp';let fd,created=false;
 try{
  fd=fs.openSync(lock,'wx');const fresh=await snapshot(args);ok(fresh.digest===s.digest&&!fresh.prior&&grantCheck()===true,'Estado ou grant mudou durante confirmação');
  ok(fresh.initialRegistry.r.receipts.length<256,'Registro cheio; reconciliar');
  fresh.initialRegistry.r.receipts.push({receiptId:fresh.receiptId,record:fresh.record,at:Date.now(),authorityDigest:fresh.auth,dialogueSha:fresh.ref.dialogueSha});
  fs.writeFileSync(temp,JSON.stringify(fresh.initialRegistry.r),{flag:'wx'});created=true;
  ok(registryState(args.profile).sha===fresh.initialRegistry.sha&&grantCheck()===true,'Registro ou grant mudou durante confirmação');
  fs.renameSync(temp,path);created=false;
  const final=await snapshot(args);ok(final.prior?.receiptId===fresh.receiptId&&final.record.baseDigest===fresh.record.baseDigest,'Registro não confirmado; reconciliar');
  return result(final,'candidate_patch_review_registered');
 }finally{if(created)fs.unlinkSync(temp);if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}
}
module.exports={run,policyFor,validatePolicy,baseProof,verifyArchive,safeRel,snapshot,commitReview,selected,authority};
