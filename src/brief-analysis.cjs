'use strict'
const V=require('./core/vision.js'),T=require('./core/tracking.js'),crypto=require('crypto')
function frame(f){
 if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<16||f.height<16||f.width>512||f.height>512||!(f.rgba instanceof Uint8Array)||f.rgba.length!==f.width*f.height*4||!Number.isFinite(f.time)||f.time<0)throw Error('Quadro sintético inválido')
 return {width:f.width,height:f.height,rgba:f.rgba,time:f.time}
}
function crop(f,r){const {x,y,w,h}=r;if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<8||h<8||x+w>f.width||y+h>f.height)throw Error('ROI inválida');const rgba=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)rgba.set(f.rgba.subarray(((y+j)*f.width+x)*4,((y+j)*f.width+x+w)*4),j*w*4);return {width:w,height:h,time:f.time,rgba};}
function run(input){
 if(!input||input.subject!=='synthetic-fictional-robot'||input.confirmed!==true||!Array.isArray(input.frames)||input.frames.length!==2)throw Error('Selecione 2 quadros autorais de robô fictício e confirme explicitamente')
 const fs=input.frames.map(frame),roi=input.roi,cs=fs.map(f=>crop(f,roi));
 const options={threshold:45,minArea:4};const whole=T.track(fs,options),scoped=T.track(cs,options);
 const rows=fs.map((f,i)=>({frame:i,sha256:crypto.createHash('sha256').update(f.rgba).digest('hex'),whole:V.regions(f,options).regions.length,roi:V.regions(cs[i],options).regions.length}));
 const stable=scoped.tracks.filter(x=>x.observations.length===fs.length).length;
 return {schema:'rip.brief-analysis.v1',engine:'RIPVision + RIPTracking',subject:input.subject,frames:rows,roi,wholeTracks:whole.tracks.length,roiTracks:scoped.tracks.length,stableTracks:stable,decision:stable===3&&scoped.tracks.length===3?'geometria consistente (hipótese)':'abster: geometria ambígua',scope:'Comparação cromática e geométrica de duas imagens sintéticas; sem semântica, identidade, emoções, voz ou execução de programa.'}
}
module.exports={run}
