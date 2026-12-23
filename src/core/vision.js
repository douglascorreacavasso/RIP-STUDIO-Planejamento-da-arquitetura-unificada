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
 // Human review only: preserve legacy diff, and use JANUS evidence only on request.
 async function reviewVisualBase(a,b,{threshold=30,janusRunner}={}){
  const d=diff(a,b,threshold),{heat,...baseline}=d;
  const done=(status,reason,janus=null)=>({schema:"rip-visual-review/1",baseline,status,reason,janus,homologated:false,scope:"quadros fornecidos; revisão humana, sem captura ou aplicação automática"});
  const legacy=d.changedPixels>0;
  if(typeof janusRunner!=="function")return done(legacy?"review_required":"abstain","motor não configurado");
  if(Math.min(d.width,d.height)<16||Math.max(d.width,d.height)>128)return done(legacy?"review_required":"abstain","JANUS aceita RGB 16–128 px; sem redimensionar");
  function rgb(f){return Array.from({length:f.height},(_,y)=>Array.from({length:f.width},(_,x)=>{
    const j=(y*f.width+x)*4,alpha=f.rgba[j+3]/255;
    return [0,1,2].map(k=>Math.round(f.rgba[j+k]*alpha));
  }));}
  let r;
  try{r=await janusRunner({visual_pair:{original:rgb(a),copia:rgb(b)}});}catch{return done(legacy?"review_required":"abstain","falha do motor");}
  const ev=r?.visual_evidence,valid=r?.visual_state==="cpu_children_native_candidate"&&r.screen_capture===false&&ev&&
    [ev.changed_pixels,ev.edge_changed,ev.contour_count].every(n=>Number.isInteger(n)&&n>=0&&n<=d.width*d.height)&&
    typeof r.visual_review==="boolean"&&Number.isInteger(r.total)&&r.total>=0;
  if(!valid)return done(legacy?"review_required":"abstain",r?.estado==="abster_contorno"?"contorno indefinido":"motor indisponível ou sem evidência");
  const janus={engine:"JANUS 0.1.2",changedPixels:ev.changed_pixels,edgeChanged:ev.edge_changed,contourCount:ev.contour_count,boxDifferences:r.total,visualReview:r.visual_review};
  if(legacy)return done("review_required","alerta RGB anterior preservado",janus);
  if(r.visual_review&&d.meanAbsoluteError>1&&ev.changed_pixels>=4)return done("review_required","evidência JANUS de alteração abaixo do limiar RGB",janus);
  if(r.visual_review)return done("abstain","alteração mínima ou ruído; requer inspeção humana",janus);
  return done("no_change_observed","nenhuma alteração nos sinais medidos; não significa aprovação",janus);
 }

 // Additional static regional evidence; only for explicitly authored synthetic matrices.
 function interiorEvidence(a,b){
  const w=a.width,h=a.height,n=w*h,orig=new Float64Array(n),copy=new Float64Array(n),delta=new Float64Array(n),seen=new Uint8Array(n);
  for(let i=0;i<n;i++){const p=i*4;orig[i]=(a.rgba[p]+a.rgba[p+1]+a.rgba[p+2])*a.rgba[p+3]/765;copy[i]=(b.rgba[p]+b.rgba[p+1]+b.rgba[p+2])*b.rgba[p+3]/765;delta[i]=copy[i]-orig[i];}
  const stats=values=>{const m=values.reduce((x,y)=>x+y,0)/values.length;return {mean:m,std:Math.sqrt(values.reduce((x,y)=>x+(y-m)**2,0)/values.length)};};
  const regions=[];let rejected=0;
  const cls=x=>Math.abs(x)>=4&&Math.abs(x)<=22?Math.sign(x):0;
  for(let i=0;i<n;i++){
   const sign=cls(delta[i]);if(seen[i]||!sign)continue;
   const q=[i];seen[i]=1;let x0=w,y0=h,x1=-1,y1=-1;
   for(let j=0;j<q.length;j++){const v=q[j],x=v%w,y=Math.floor(v/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(xx<0||xx>=w||yy<0||yy>=h)continue;const k=yy*w+xx;if(!seen[k]&&cls(delta[k])===sign){seen[k]=1;q.push(k);}}
   }
   const ww=x1-x0+1,hh=y1-y0+1;
   if(q.length<36||ww<6||hh<6||q.length/(ww*hh)<.8||q.length/n>.2||x0<2||y0<2||x1+2>=w||y1+2>=h){rejected++;continue;}
   const ri=[],ci=[],ro=[],dr=[];
   for(let y=y0-2;y<=y1+2;y++)for(let x=x0-2;x<=x1+2;x++){const k=y*w+x;if(x>=x0&&x<=x1&&y>=y0&&y<=y1){ri.push(orig[k]);ci.push(copy[k]);}else{ro.push(orig[k]);dr.push(Math.abs(delta[k]));}}
   const ar=stats(ri),ac=stats(ci),ao=stats(ro),ad=stats(dr);
   if(ar.std>2.5||ac.std>2.5||ao.std>2.5||Math.abs(ao.mean-ar.mean)>3||ad.mean>1.2){rejected++;continue;}
   regions.push({box:{x:x0,y:y0,w:ww,h:hh},support:q.length,meanDelta:ac.mean-ar.mean,ringMeanAbs:ad.mean});
  }
  return {state:regions.length?"coherent_interior":"abstain_no_interior_support",regions,rejected,scope:"static_synthetic_flat_cards_not_semantics"};
 }
 async function reviewVisual(a,b,options={}){
  if(!options.interiorReview)return reviewVisualBase(a,b,options);
  if(options.synthetic!==true)throw Error("Interior experimental: somente quadros sintéticos autorais declarados");
  const prior=await reviewVisualBase(a,b,options);
  let interior;
  if(prior.status==="review_required")interior={state:"prior_review_preserved",regions:[]};
  else if(!prior.janus||Math.min(a.width,a.height)<16||Math.max(a.width,a.height)>128)interior={state:"abstain_no_valid_janus",regions:[]};
  else interior=interiorEvidence(a,b);
  if(interior.state==="coherent_interior")return {...prior,status:"review_required",reason:"Evidência coerente em região interna sintética; revisão humana",interior,priorStatus:prior.status};
  return {...prior,interior,priorStatus:prior.status};
 }
 function interiorSample(){
  const width=96,height=96,rgba=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4;rgba.set(x>=16&&x<80&&y>=16&&y<80?[70,90,110,255]:[220,230,240,255],p);}
  const a={width,height,time:0,rgba},b={...a,time:1,rgba:rgba.slice()};
  for(let y=32;y<42;y++)for(let x=36;x<44;x++){const p=(y*width+x)*4;for(let k=0;k<3;k++)b.rgba[p+k]+=6;}
  return [a,b];
 }
 return {frame,schedule,diff,timeline,regions,sample,reviewVisual,interiorSample};
}
const RIPVision=createVision(typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPVision;else globalThis.RIPVision=RIPVision;
