'use strict'
const crypto=require('crypto'),p=require('path'),{spawnSync}=require('child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function directory(buf,{png=false}={}){
 if(!Buffer.isBuffer(buf)||buf.length<22||buf.readUInt16LE(0)!==0||buf.readUInt16LE(2)!==1)throw Error('ICO inválido');
 const count=buf.readUInt16LE(4);
 if(count<1||count>32||6+16*count>buf.length)throw Error('Tabela ICO inválida');
 const entries=[];
 for(let i=0;i<count;i++){
  const x=6+16*i,w=buf[x]||256,h=buf[x+1]||256,size=buf.readUInt32LE(x+8),start=buf.readUInt32LE(x+12);
  if(buf[x+3]||!size||start<6+16*count||start+size>buf.length)throw Error('Entrada ICO inválida');
  if(png&&(size<24||buf.toString('hex',start,start+8)!=='89504e470d0a1a0a'||buf.readUInt32BE(start+16)!==w||buf.readUInt32BE(start+20)!==h))throw Error('PNG interno diverge');
  entries.push({w,h,size,start});
 }
 const sorted=[...entries].sort((a,b)=>a.start-b.start);if(sorted.some((a,i)=>i&&sorted[i-1].start+sorted[i-1].size>a.start))throw Error('Entradas ICO sobrepostas');
 return entries;
}
function preview(authorized,source,color,tolerance){
 if(authorized!==true||!Buffer.isBuffer(source)||source.length>2000000||typeof color!=='string'||!/^#[A-Fa-f0-9]{6}$/.test(color)||!Number.isInteger(tolerance)||tolerance<0||tolerance>80)throw Error('Prévia sem autorização ou parâmetros inválidos');
 const worker=p.join(__dirname,'vendor','foton-icon','run_rip_icon_frames.py'),input=JSON.stringify({authorized:true,source_asset:source.toString('base64'),source_sha256:sha(source),source_color:color,tolerance,verde_limao:'#B9FF25'});
 const cmds=process.platform==='win32'?[['py',['-3','-I','-B','-X','utf8',worker]],['python',['-I','-B','-X','utf8',worker]]]:[['python3',['-I','-B','-X','utf8',worker]]];
 let result;for(const [cmd,args] of cmds){result=spawnSync(cmd,args,{input,encoding:'utf8',timeout:30000,maxBuffer:17500000,windowsHide:true,shell:false});if(result.error?.code!=='ENOENT')break}
 if(!result||result.error||result.status!==0)throw Error('FOTON indisponível; nada gravado');
 let out;try{out=JSON.parse(result.stdout)}catch{throw Error('Resposta FOTON inválida')}if(out.erro)throw Error(String(out.erro).slice(0,250));
 if(out.source_sha256!==sha(source)||out.autoriza_aplicar!==false||out.requer_confirmacao!==true||out.geometria_preservada!==true||out.alpha_preservado!==true||out.fora_selecao_preservado!==true||!Array.isArray(out.frames)||!Array.isArray(out.preview_frames)||!Array.isArray(out.source_frames)||typeof out.ico_preview!=='string')throw Error('Recibo FOTON divergente');
 const ico=Buffer.from(out.ico_preview,'base64'),entries=directory(ico,{png:true});
 if(ico.length>4000000||sha(ico)!==out.ico_sha256||out.frames.length!==entries.length||out.preview_frames.length!==entries.length||out.source_frames.length!==entries.length)throw Error('ICO candidato divergente');
 const srcIsIco=source.toString('hex',0,4)==='00000100',original=srcIsIco?directory(source):[{w:source.readUInt32BE(16),h:source.readUInt32BE(20)}];
 if(original.length!==entries.length||entries.some((e,i)=>e.w!==original[i].w||e.h!==original[i].h))throw Error('Geometria ICO diverge da origem');
 const pngs=out.preview_frames.map((s,i)=>{
  const b=Buffer.from(s,'base64'),e=entries[i],d=out.frames[i];if(!b.equals(ico.subarray(e.start,e.start+e.size))||sha(b)!==d.png_sha256||JSON.stringify(d.dimensoes)!==JSON.stringify([e.w,e.h]))throw Error('Quadro divergente');
  return 'data:image/png;base64,'+s;
 });
 const originals=out.source_frames.map((s,i)=>{const b=Buffer.from(s,'base64'),e=entries[i];if(b.length<24||b.toString('hex',0,8)!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==e.w||b.readUInt32BE(20)!==e.h||sha(b)!==out.frames[i].original_png_sha256)throw Error('Quadro original divergente');return 'data:image/png;base64,'+s});
 return {ico,previewFrames:pngs,sourceFrames:originals,receipt:{...out,ico_preview:undefined,preview_frames:undefined,source_frames:undefined}};
}
module.exports={preview,directory,sha};
