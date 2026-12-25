
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

function audit(s){const o=s.objective||{},p=find(s,'panel').filter(box),out=[];
if(!o.task)return[u('UX01','OBJETIVO_NAO_DECLARADO','Sem objetivo não é possível julgar hierarquia.','Coletar objetivo.')];
if(o.requiresLargePreview){const a=p.find(x=>x.role==='preview'),w=p.find(x=>x.role==='workspace');if(a&&w&&trust(a)&&trust(w)&&Number.isFinite(o.minPreviewFraction)){const ratio=a.box.w*a.box.h/(w.box.w*w.box.h);out.push(f('UX01','observado',ratio<o.minPreviewFraction?'PREVIEW_SUBDIMENSIONADO':'PREVIEW_AREA_OK','Área relativa '+ratio.toFixed(3)+'; mínimo declarado '+o.minPreviewFraction,[ev(a),ev(w)]));}else out.push(u('UX01','PREVIEW_NAO_VERIFICAVEL','Área/função/mínimo não confirmados.','Medir preview e workspace.'));}
if(o.requiresComparison){const a=p.find(x=>x.role==='original'),b=p.find(x=>x.role==='candidate');if(a&&b&&trust(a)&&trust(b)){const ok=a.visible===true&&b.visible===true&&(a.box.x+a.box.w<=b.box.x||b.box.x+b.box.w<=a.box.x);out.push(f('UX02','observado',ok?'COMPARACAO_LADO_A_LADO':'COMPARACAO_NAO_SIMULTANEA','Comparação simultânea medida: '+ok,[ev(a),ev(b)]))}else out.push(u('UX02','COMPARACAO_NAO_VERIFICAVEL','Referências não confirmadas.','Medir duas referências reais.'))}
return out.length?out:[u('UX01','HIERARQUIA_NAO_MEDIDA','Não há requisito quantitativo.','Instrumentar área útil.')];}

