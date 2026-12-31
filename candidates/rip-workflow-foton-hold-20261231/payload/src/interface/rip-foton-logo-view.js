'use strict';
(function(){
 function mount({host,call,getProject}){
  const el=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x},but=(t,fn)=>{const x=el('button',t);x.onclick=fn;return x};
  const root=el('section'),title=el('h3','Recolorir fonte autorizada — FOTON'),help=el('p','Preserva cada dimensão e transparência. Apenas altera a cor selecionada. Não use material de terceiro sem autorização de derivação.');
  const license=el('select');license.append(new Option('Fonte própria','proprio'),new Option('Licença/perm. explícita para alterar','licenca_derivacao'));
  const provenance=el('input');provenance.placeholder='Procedência/autorização documentada';provenance.maxLength=500;
  const color=el('input');color.type='color';color.value='#ff8000';const tolerance=el('input');tolerance.type='range';tolerance.min=0;tolerance.max=80;tolerance.value=24;
  const info=el('p','Selecione programa e fonte.');const gallery=el('div');let pending=null,source=null,sourceProject=null;
  function clear(){pending=null;source=null;sourceProject=null;gallery.replaceChildren();apply.disabled=true}
  const invoke=async(key,d)=>{const project=getProject();if(!project?.id)throw Error('Selecione o projeto');if(sourceProject&&sourceProject!==project.id)clear();return call(key,{id:project.id,...d})};
  async function guarded(fn){try{await fn()}catch(e){info.textContent=e.message;apply.disabled=true;pending=null}}
  const select=but('Selecionar PNG/ICO autorizado',()=>guarded(async()=>{clear();const project=getProject();const r=await invoke('fotonLogoSelect',{license:license.value,provenance:provenance.value});if(!r||r.cancelado)return;source=r;sourceProject=project.id;info.textContent=r.sourceName+' • '+r.dims.map(x=>x.join('×')).join(', ')+' • '+r.license+' • '+r.provenance}));
  const show=but('Prévia verde-limão (FOTON)',()=>guarded(async()=>{if(!source)throw Error('Escolha fonte autorizada');pending=null;apply.disabled=true;gallery.replaceChildren();
   const r=await invoke('fotonLogoPreview',{sourceColor:color.value,tolerance:Number(tolerance.value)});if(!r)return;
   pending=r.id;for(let i=0;i<r.previewFrames.length;i++){
    const row=el('figure');row.style.display='inline-block';const old=el('img'),now=el('img');old.src=r.sourceFrames[i];now.src=r.previewFrames[i];old.alt='Original';now.alt='Prévia FOTON';old.width=now.width=Math.max(32,Math.min(128,r.receipt.frames[i].dimensoes[0]));row.append(old,now,el('figcaption',r.receipt.frames[i].dimensoes.join('×')+' • '+r.receipt.frames[i].pixels_alterados+' px alterados'));gallery.append(row)
   }info.textContent='Prévia gerada; confira cada par original/verde. Confirmação final ainda necessária.';apply.disabled=false
  }));
  const apply=but('Aplicar prévia confirmada',()=>guarded(async()=>{if(!pending)throw Error('Gere e revise a prévia');const id=pending;pending=null;apply.disabled=true;const r=await invoke('fotonLogoApply',{previewId:id});if(!r||r.cancelado){info.textContent='Cancelado; nada gravado.';return}clear();info.textContent='Integrado • '+r.files.join(' e ')+' • backup '+r.backup}));
  apply.disabled=true;const cancel=but('Cancelar fonte/prévia',()=>guarded(async()=>{if(getProject()?.id)await invoke('fotonLogoCancel',{});clear();info.textContent='Cancelado; nada gravado.'}));
  for(const input of [color,tolerance])input.oninput=()=>{pending=null;apply.disabled=true;gallery.replaceChildren();info.textContent='Seleção mudou. Crie nova prévia.'};
  root.append(title,help,license,provenance,select,el('label','Cor a substituir'),color,el('label','Tolerância de cor'),tolerance,show,apply,cancel,info,gallery);host.append(root);
 }
 window.RIPFotonLogoMesa=Object.freeze({mount});
})();
