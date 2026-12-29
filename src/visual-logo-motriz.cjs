'use strict'
/* Explicit icon-only profile; validates original PNG before native write/backup. */
const fs=require('fs'),p=require('path'),{spawnSync}=require('child_process')
function audit(root,data){
 const f=p.join(root,'rip-logo-identity.json');let st
 try{st=fs.lstatSync(f)}catch(e){if(e.code==='ENOENT')return null;throw e}
 if(!st.isFile()||st.isSymbolicLink()||st.size>64000||data.length>2000000)throw Error('Perfil de logo requer arquivo regular <=64 KB e PNG <=2 MB')
 const b=fs.readFileSync(f),raw=b.toString('utf8');if(b.length>64000||!b.equals(Buffer.from(raw)))throw Error('Perfil de logo UTF-8 invalido')
 let bundle;try{bundle=JSON.parse(raw)}catch{throw Error('Perfil de logo JSON invalido')}
 const worker=p.join(__dirname,'vendor/motriz-visual/icon.py'),input=JSON.stringify({bundle,png:data.toString('base64')})
 const cmds=process.platform==='win32'?[['py',['-3','-I','-B','-X','utf8',worker]],['python',['-I','-B','-X','utf8',worker]]]:[['python3',['-I','-B','-X','utf8',worker]]]
 let result;for(const [cmd,args] of cmds){result=spawnSync(cmd,args,{input,encoding:'utf8',timeout:15000,maxBuffer:256000,windowsHide:true,shell:false});if(result.error?.code!=='ENOENT')break}
 if(!result||result.error||result.status!==0)throw Error('MOTRIZ logo indisponivel; nenhuma gravacao efetuada')
 let out;try{out=JSON.parse(result.stdout)}catch{throw Error('Resposta MOTRIZ logo invalida')}
 if(out.erro||out.accepted!==true)throw Error('MOTRIZ logo recusado: '+(out.erro||'cores bloqueadas ausentes ou insuficientes'))
 return out
}
module.exports={audit}
