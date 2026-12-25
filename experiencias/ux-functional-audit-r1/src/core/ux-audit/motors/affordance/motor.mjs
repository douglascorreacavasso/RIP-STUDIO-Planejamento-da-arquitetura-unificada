
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

function lum(h){if(!/^#[0-9a-f]{6}$/i.test(h??''))return null;const rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
function audit(s){const cs=find(s,'control').filter(trust),out=[];if(s.kind==='screenshot'||!cs.length)return[u('UX06','AFFORDANCE_NAO_VERIFICAVEL','Rótulo visual não prova nome acessível ou clique.','Consultar árvore de acessibilidade e hit-test.')];for(const c of cs){if(c.interactive===true&&c.accessibleName==='')out.push(f('UX06','observado','NOME_ACESSIVEL_AUSENTE','Nome acessível vazio.',[ev(c)]));if(c.interactive===true&&c.keyboardReachable===false)out.push(f('UX06','observado','TECLADO_INALCANCAVEL','Controle não atingido por teclado.',[ev(c)]));if(c.interactive===true&&c.hitTest===false)out.push(f('UX06','observado','HIT_TEST_FALHOU','Controle não recebeu clique.',[ev(c)]));if(c.colorSource==='computed-solid'&&typeof c.largeText==='boolean'){let a=lum(c.foreground),b=lum(c.background);if(a!==null&&b!==null){let ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(ratio<(c.largeText?3:4.5))out.push(f('UX06','observado','CONTRASTE_ABAIXO_LIMIAR','Contraste computado '+ratio.toFixed(2)+':1.',[ev(c)]))}}}return out.length?out:[f('UX06','observado','SEM_FALHA_NAS_MEDIDAS','Nenhuma falha nas medidas instrumentadas; não homologação.',cs.slice(0,5).map(ev))];}

