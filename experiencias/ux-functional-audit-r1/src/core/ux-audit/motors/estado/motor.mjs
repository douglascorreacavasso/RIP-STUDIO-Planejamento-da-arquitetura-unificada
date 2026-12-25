
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

function audit(s){const rt=s.runtime||{},o=s.objective||{},out=[];
if(s.kind==='screenshot'||rt.instrumented!==true)return[u('UX06','ESTADO_NAO_VERIFICAVEL','Captura estática não prova estado ou clique.','Medir antes/depois.')];
if(o.requiredActions?.includes('selectall')){const a=rt.selection;if(a&&Number.isInteger(a.total)&&Number.isInteger(a.selected)&&a.total>=0&&a.selected>=0&&a.selected<=a.total&&typeof a.checked==='boolean'){out.push(f('UX06','observado',a.checked!==(a.selected===a.total&&a.total>0)?'SELECAO_INCONSISTENTE':'SELECAO_COERENTE','Total '+a.total+', selecionados '+a.selected+', marcado '+a.checked,[{source:'runtime',selection:a}]))}else out.push(u('UX06','CONTAGEM_NAO_VERIFICAVEL','Trace incompleto.','Instrumentar contagem.'))}
if(o.requiredActions?.includes('filter')||o.task==='imagem'){const a=rt.resolutionFilter;if(a&&['>=','=','<='].includes(a.operator)&&Number.isInteger(a.threshold)&&Array.isArray(a.results)&&a.results.every(Number.isInteger)){const ok=a.results.every(v=>a.operator==='>='?v>=a.threshold:a.operator==='<='?v<=a.threshold:v===a.threshold);out.push(f('UX06','observado',ok?'FILTRO_COERENTE':'FILTRO_INCORRETO','Comparador '+a.operator+' em '+a.results.length+' dimensões.',[{source:'runtime',filter:a}]))}else out.push(u('UX06','FILTRO_NAO_VERIFICAVEL','Valores reais não confirmados.','Testar os comparadores.'))}
return out.length?out:[u('UX06','ESTADO_NAO_MEDIDO','Sem estado declarado.','Fornecer interações.')];}

