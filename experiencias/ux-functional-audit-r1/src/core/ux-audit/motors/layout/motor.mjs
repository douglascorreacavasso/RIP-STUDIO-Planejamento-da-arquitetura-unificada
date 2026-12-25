
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

function audit(s){let out=[];
if(s.kind==='screenshot'){for(const o of find(s,'visual_region').filter(box)){const b=o.box;if(['control','content'].includes(o.role)&&trust(o)&&(b.x<0||b.y<0||b.x+b.w>s.viewport.width||b.y+b.h>s.viewport.height))out.push(f('UX04','hipotese','REGIAO_POSSIVELMENTE_CORTADA','Região excede quadro, scroll desconhecido.',[ev(o)],'Testar rolagem/hit-test.'))}return [...out,u('UX04','SCROLL_NAO_VERIFICAVEL','Captura não prova rolagem, oclusão ou reachability.','Testar em duas dimensões.')]}
for(const m of s.runtime?.layouts??[]){if(m.overflow===true&&m.lastControlReachable===false)out.push(f('UX04','observado','CONTROLE_INALCANCAVEL','Overflow e último controle inalcançável.',[{source:'runtime',id:m.id}]));else if(m.overflow===true&&m.lastControlReachable===true)out.push(f('UX04','observado','SCROLL_FUNCIONAL','Controle alcançado apesar do overflow.',[{source:'runtime',id:m.id}]));if(m.hitTest===false&&m.controlOccluded===true)out.push(f('UX06','observado','CONTROLE_OCULTO','Hit-test falhou por oclusão.',[{source:'runtime',id:m.id}]));if(Number.isFinite(m.alignmentDelta)&&Number.isFinite(m.tolerance)&&m.alignmentDelta>m.tolerance)out.push(f('UX01','observado','ALINHAMENTO_FORA_TOLERANCIA','Desvio medido excede tolerância declarada.',[{source:'runtime',...m}]))}
return out.length?out:[u('UX04','LAYOUT_NAO_MEDIDO','Sem prova de overflow/hit-test.','Instrumentar dimensões.')];}

