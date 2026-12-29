'use strict'
/* Optional, project-local declared profile. No source execution or writing, no network. */
const {spawnSync}=require('child_process'),p=require('path');
function aplicar(P,baseline){
 const raw=P.arquivos.get('rip-visual-identity.json');
 if(raw===undefined)return baseline; // default exactly preserved
 if(typeof raw!=='string'||Buffer.byteLength(raw)>64000)throw Error('Perfil MOTRIZ deve ter ate 64 KB');
 let bundle;try{bundle=JSON.parse(raw)}catch{throw Error('Perfil MOTRIZ JSON invalido')}
 const worker=p.join(__dirname,'../vendor/motriz-visual/palette.py'),data=JSON.stringify({bundle,baseline});
 const commands=process.platform==='win32'?[['py',['-3','-I','-B','-X','utf8',worker]],['python',['-I','-B','-X','utf8',worker]]]:[['python3',['-I','-B','-X','utf8',worker]]];
 let result;for(const [c,args] of commands){result=spawnSync(c,args,{input:data,encoding:'utf8',timeout:15000,maxBuffer:1024*1024,windowsHide:true,shell:false});if(result.error?.code!=='ENOENT')break}
 if(!result||result.error||result.status!==0)throw Error('MOTRIZ visual indisponivel; perfil protegido, nenhuma paleta alternativa selecionada');
 let out;try{out=JSON.parse(result.stdout)}catch{throw Error('Resposta visual MOTRIZ inválida')}
 if(out.erro)throw Error('MOTRIZ visual: '+out.erro);
 if(!Array.isArray(out.paletas)||!out.paletas.length)throw Error('MOTRIZ visual: nenhuma paleta satisfaz locks/contraste; revise o perfil');
 return out.paletas;
}
module.exports={aplicar};
