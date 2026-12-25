
(function(){
'use strict';
function e(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x}
function mount(host){if(!host||host.querySelector('[data-rip-ux-r2]'))return;
const details=e('details');details.dataset.ripUxR2='true';details.className='card';details.append(e('summary','Auditoria de interface (R2)'),e('p','Importe um recibo JSON de uma inspeção autorizada (snapshot + evidence). Uma imagem sem instrumentação não prova funcionalidades. Nenhuma alteração é aplicada.'));
const label=e('label','Recibo de evidências '),file=e('input');file.type='file';file.accept='.json,application/json';label.append(file);
const run=e('button','Auditar evidências');run.type='button';run.disabled=true;
const stat=e('p','Aguardando recibo.');stat.setAttribute('role','status');stat.setAttribute('aria-live','polite');
const pre=e('pre');pre.style.whiteSpace='pre-wrap';details.append(label,run,stat,pre);
let payload=null;file.onchange=async()=>{run.disabled=true;pre.textContent='';payload=null;try{const f=file.files[0];if(!f||f.size>1500000)throw Error('Use JSON até 1,5 MB');const d=JSON.parse(await f.text());if(!d.snapshot||!d.evidence)throw Error('Recibo sem snapshot/evidence');payload=d;run.disabled=false;stat.textContent='Recibo carregado; clique para auditar.'}catch(x){stat.textContent=String(x.message)}};
run.onclick=async()=>{if(!payload)return;run.disabled=true;stat.textContent='Auditando…';try{if(!window.Oficina?.call)throw Error('Ponte RIP indisponível');const r=await window.Oficina.call('uxAuditR2',payload);stat.textContent='Observados '+(r.counts?.observado??0)+' · não verificáveis '+(r.counts?.nao_verificavel??0)+' · revisão humana necessária.';pre.textContent=JSON.stringify({findings:r.findings,baseline:r.baseline?.counts},null,2)}catch(x){stat.textContent='Erro: '+String(x.message)}finally{run.disabled=false}};
host.append(details);}
window.RIPUXAuditR2=Object.freeze({mount});
})();

