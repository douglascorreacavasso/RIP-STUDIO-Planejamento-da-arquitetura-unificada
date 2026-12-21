'use strict'
const fs=require('fs'),p=require('path'),{hash}=require('./oficina.cjs')
const base=p.join(__dirname,'..')
function transferir(input,dest){
 const d=JSON.parse(fs.readFileSync(p.join(base,'documentos/dossies/video-hunter.json'),'utf8'))
 if(d.schema!=='rip-extension-dossier/1'||!['HLS','DASH','onHeadersReceived'].every(k=>d.motor.join(' ').includes(k)))throw Error('Dossiê incompatível')
 const recipe=p.join(base,'receitas/video'),index=require('../receitas/base.json')
 if(fs.existsSync(dest)||!p.relative(input,dest).startsWith('..'))throw Error('Use uma pasta nova fora da origem')
 const files={}
 for(const [file,versions] of Object.entries(index)){
  let a=p.join(input,file),b=p.join(recipe,file)
  if(fs.existsSync(a)){
   if(fs.lstatSync(a).isSymbolicLink())throw Error('Link bloqueado')
   let s=fs.readFileSync(a,'utf8').replace(/\r\n/g,'\n')
   if(!versions.includes(hash(s)))throw Error('Versão local diferente: '+file)
  }else if(!file.includes('streams'))throw Error('Ausente: '+file)
  let s=fs.readFileSync(fs.existsSync(b)?b:a,'utf8')
  if(file.endsWith('.ps1'))s=s.replace("'popup.js',","'popup.js','streams.js','streams-ui.js',").replaceAll('Start-Process -FilePath','Start-Process -WindowStyle Hidden -FilePath')
  if(file.endsWith('Instalador.cs'))s=s.replace('"popup.js",','"popup.js","streams.js","streams-ui.js",')
  if(file==='popup.html')s=s.replace(/<small>0\.\d+\.\d+<\/small>/,'<small>0.5.1</small>')
  if(file==='manifest.json')s=s.replace('"0.5.0"','"0.5.1"')
  if(file==='streams-ui.js')s=s.replace('if(info.kind==="master")drawQualities(info,list);','if(info.kind==="master"){box.append(el("small","Áudio: "+(info.audio.map(a=>a.language||a.name).join(", ")||"sem lista")+" • Legendas: "+(info.subtitles.map(a=>a.language||a.name).join(", ")||"sem lista")));drawQualities(info,list);}')
  files[file]=s
 }
 if(fs.lstatSync(input).isSymbolicLink())throw Error('Selecione a pasta real')
 fs.cpSync(input,dest,{recursive:true,filter:f=>!fs.lstatSync(f).isSymbolicLink()&&!/^(?:\.|node_modules$|interno$|OPERA_CARREGAR.*|credenciais|secrets)|\.(?:exe|key|pem|pfx)$/i.test(p.basename(f))})
 for(const [n,s] of Object.entries(files)){const f=p.join(dest,n);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,s)}
 const report={origem:d.curto,versao:d.versao,destino:'BAIXAR VIDEOS • extensão 0.5.1',recursos:['detecção por tipo e URL','HLS • variantes, áudio e legendas','DASH • representações','diagnóstico e Central HLS','dois módulos incluídos no instalador'],limites:'Sem copiar código do Video Hunter, sem DRM, chaves ou extração por site. Não altera o app Python.',arquivos:Object.fromEntries(Object.entries(files).map(([n,s])=>[n,hash(s)]))}
 fs.writeFileSync(p.join(dest,'RIP-transferencia.json'),JSON.stringify(report,null,2))
 return report
}
module.exports=transferir
if(require.main===module)console.log(transferir(...process.argv.slice(2)))

