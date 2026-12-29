'use strict'
const fs=require('fs'),p=require('path'),{png}=require('./foto.cjs'),{hash,resolve}=require('./oficina.cjs')
const candidates=['logo.png','icone.png','icon.png','icone.ico','icon.ico','assets/logo.png','assets/icon.png','assets/icone.png','assets/icon.ico','assets/icone.ico','favicon.ico']
function file(root,n){
 if(fs.realpathSync(root)!==root)throw Error('O destino mudou. Abra a pasta novamente.')
 return resolve(root,n)
}
function current(root){
 const files={}
 for(const name of candidates){
 const f=file(root,name)
 if(fs.existsSync(f)&&fs.statSync(f).isFile()){
 if(fs.statSync(f).size>10000000)throw Error('Ícone acima de 10 MB')
 files[name]=fs.readFileSync(f)
 }}
 return {files,version:hash(JSON.stringify(Object.entries(files).map(([n,v])=>[n,hash(v)])))}
}
function largest(buf){
 let index=0,size=0
 for(let i=6;i+16<=buf.length&&i<6+16*buf.readUInt16LE(4);i+=16){
 const width=buf[i]||256
 if(width>size){size=width;index=buf.readUInt32LE(i+12)}
 }
 return index
}
function load(root){
 const {files,version}=current(root),name=Object.keys(files)[0]
 if(!name)return {version}
 const buf=files[name],ico=name.endsWith('.ico'),offset=ico&&buf.length>=22?largest(buf):0
 const embedded=ico&&offset<buf.length&&buf.toString('hex',offset,offset+8)==='89504e470d0a1a0a'
 return {name,version,url:'data:image/'+(ico&&!embedded?'x-icon':'png')+';base64,'+(embedded?buf.subarray(offset):buf).toString('base64')}
}
function toICO(b){
 if(b.readUInt32BE(16)!==256||b.readUInt32BE(20)!==256)throw Error('Use 256 × 256 px')
 const h=Buffer.alloc(22)
 h.writeUInt16LE(1,2);h.writeUInt16LE(1,4);h.writeUInt16LE(1,10);h.writeUInt16LE(32,12);h.writeUInt32LE(b.length,14);h.writeUInt32LE(22,18)
 return Buffer.concat([h,b])
}
function apply(root,img,version){
 const data=png(img),ico=toICO(data),before=current(root)
 if(before.version!==version)throw Error('Ícone alterado fora do RIP. Reabra o projeto.')
 const visual=require('./visual-logo-motriz.cjs').audit(root,data)
 const names=new Set(['logo.png','icone.ico'])
 const primary=Object.keys(before.files)[0]
 if(primary)names.add(primary)
 const backup=fs.mkdtempSync(p.join(root,'.rip-logo-')),written=[]
 for(const n of names)if(before.files[n])fs.writeFileSync(p.join(backup,n.replaceAll('/','-')),before.files[n])
 fs.writeFileSync(p.join(backup,'alteracoes.json'),JSON.stringify([...names].map(n=>({arquivo:n,novo:!before.files[n]})),null,2))
 try{
 for(const n of names){
 const dest=file(root,n)
 if(before.files[n]&&hash(fs.readFileSync(dest))!==hash(before.files[n]))throw Error('Conflito de gravação')
 const tmp=p.join(backup,'tmp'+written.length)
 fs.writeFileSync(tmp,n.endsWith('.ico')?ico:data,{flag:'wx'})
 if(before.files[n])fs.renameSync(tmp,dest)
 else{fs.copyFileSync(tmp,dest,fs.constants.COPYFILE_EXCL);fs.unlinkSync(tmp)}
 written.push(n)
 }
 }catch(e){for(const n of written){if(before.files[n])fs.writeFileSync(file(root,n),before.files[n]);else fs.unlinkSync(file(root,n))}throw e}
 return {backup,files:written,version:current(root).version,...(visual?{visual}: {})}
}
module.exports={load,apply,toICO}
