'use strict';
// Candidate view adapter: inject an existing trusted preload call, not direct Node APIs.
function renderExternalCapability(host,projectId,call){
 if(!host||typeof call!=='function')throw Error('native preload unavailable');
 let busy=false,disposed=false;
 const p=document.createElement('p'),b=document.createElement('button');
 host.append(p,b);
 async function refresh(){
  if(disposed)return;
  try{
   const r=await call('preview',{projectId});
   if(disposed)return;
   if(r.capabilityComplete){p.textContent='Capacidade USB independente reconhecida. Demais objetivos continuam abertos.';b.hidden=true;return;}
   p.textContent='Recibo externo verificado ('+r.total+' comandos). Reconhecer somente esta capacidade, sem reproduzir o trabalho.';
   b.textContent='Reconhecer capacidade USB';b.hidden=false;b.onclick=async()=>{
    if(busy)return;busy=true;b.disabled=true;
    try{const a=await call('adopt',{projectId,previewId:r.previewId});if(a.state==='cancelled')p.textContent='Reconhecimento cancelado.';else await refresh();}
    catch{p.textContent='Recibo requer nova verificação.';}finally{busy=false;b.disabled=false;}
   };
  }catch{p.textContent='Capacidade ainda sem recibo verificável.';b.hidden=true;}
 }
 refresh();return {refresh,dispose(){disposed=true;p.remove();b.remove()}};
}
if(typeof module==='object'&&module.exports)module.exports={renderExternalCapability};
else window.RIPExternalCapabilityR10=Object.freeze({renderExternalCapability});
