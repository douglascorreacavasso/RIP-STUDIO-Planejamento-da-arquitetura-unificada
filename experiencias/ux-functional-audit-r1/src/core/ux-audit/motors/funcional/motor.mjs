
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

const req={imagem:['preview','selectall','filter','format','download','stickyDownload','persistentDownload'],video:['inlinePreview','returnToList','persistentDownload'],documento:['pagePreview','zoom','persistentDownload'],modelo3d:['authorizedFile','localPreview','persistentDownload'],conversao:['authorizedInput','integrityResult','confirmedLossless'],downloads:['persistentDownload']};
function audit(s){const o=s.objective||{},r=s.runtime||{},keys=o.functionalChecks??req[o.task]??[];if(!keys.length)return[u('UX01','FUNCAO_NAO_DECLARADA','Sem tarefa/checks declarados.','Definir resultado.')];return keys.map(k=>{const v=r.functional?.[k];if(s.kind!=='screenshot'&&r.instrumented===true&&typeof v?.pass==='boolean'&&typeof v.trace==='string'&&v.trace.trim())return f('UX07','observado',v.pass?'FUNCAO_CONFIRMADA':'FUNCAO_REPROVADA',k+': '+(v.pass?'passou':'falhou'),[{source:'runtime',key:k,trace:v.trace}]);return u('UX07','FUNCAO_NAO_VERIFICAVEL',k+' não inferível da imagem.','Executar cenário autorizado e guardar recibo.');});}

