"use strict";
function createVision(A){
 function frame(f){
  if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<8||f.height<8||f.width*f.height>1048576||!(f.rgba instanceof Uint8Array||f.rgba instanceof Uint8ClampedArray)||f.rgba.length!==f.width*f.height*4)throw Error("Quadro RGBA inválido");return f;
 }
 function schedule(duration,count=6){
  if(!Number.isFinite(duration)||duration<=0||duration>14400||!Number.isInteger(count)||count<2||count>12)throw Error("Duração ou quantidade inválida (2–12 quadros; até 4h)");
  return Array.from({length:count},(_,i)=>duration*(i+.5)/count);
 }
 // Composite transparent pixels onto a fixed black matte before comparing, so hidden RGB is ignored.
 function diff(a,b,threshold=30){
  a=frame(a);b=frame(b);if(a.width!==b.width||a.height!==b.height)throw Error("Dimensões diferentes; alinhe os quadros");
  if(!Number.isFinite(threshold)||threshold<1||threshold>255)throw Error("Limiar inválido");
  const {width,height}=a,n=width*height,heat=new Uint8ClampedArray(n*4);let sum=0,changed=0,x0=width,y0=height,x1=-1,y1=-1;
  for(let j=0;j<n;j++){const p=j*4,aa=a.rgba[p+3]/255,ba=b.rgba[p+3]/255;let d=0;
   for(let k=0;k<3;k++)d+=Math.abs(a.rgba[p+k]*aa-b.rgba[p+k]*ba);
   d/=3;sum+=d;heat[p+3]=255;
   if(d>=threshold){changed++;const x=j%width,y=Math.floor(j/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);heat[p]=255;heat[p+1]=Math.max(0,150-d);}
   else{heat[p]=heat[p+1]=heat[p+2]=Math.round(d*.5);}
  }
  return {width,height,meanAbsoluteError:sum/n,changedPixels:changed,changedFraction:changed/n,box:changed?{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}:null,heat};
 }
 function timeline(frames,threshold=30){
  if(!Array.isArray(frames)||frames.length<2||frames.length>12)throw Error("Use 2–12 quadros");
  let last=-1;for(const f of frames){frame(f);if(!Number.isFinite(f.time)||f.time<0||f.time<=last)throw Error("Tempos devem crescer");last=f.time;}
  return frames.slice(1).map((f,i)=>{const d=diff(frames[i],f,threshold);return {from:frames[i].time,to:f.time,meanAbsoluteError:d.meanAbsoluteError,changedFraction:d.changedFraction,box:d.box};});
 }
 function regions(f,options={}){frame(f);return A.detectRegions(f.width,f.height,f.rgba,options);}
 function sample(){
  const width=64,height=48;return [0,1,2,3].map((time,i)=>{const rgba=new Uint8ClampedArray(width*height*4);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4;const inside=x>=6+i*8&&x<18+i*8&&y>=14&&y<26;rgba.set(inside?[30,160,210,255]:[230,230,230,255],p);}
   return {time,width,height,rgba};});
 }
 return {frame,schedule,diff,timeline,regions,sample};
}
const RIPVision=createVision(typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPVision;else globalThis.RIPVision=RIPVision;
