
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}


function audit(s){
 const o=s.objective??{},ctx=o.context??{},out=[];
 if(!o.task)return [u('UX01','CONTEXTO_NAO_DECLARADO','Tipo de tarefa não fornecido.','Identificar objetivo/aba antes de avaliar.')];
 const ocr=find(s,'ocr').filter(q=>typeof q.text==='string'&&q.confidence>=.65&&box(q));
 const textMatch=(q,patterns)=>patterns.some(t=>norm(q.text).includes(norm(t)));
 const rules=Array.isArray(ctx.incompatibleLabels)?ctx.incompatibleLabels:[];
 for(const rule of rules){if(rule.task!==o.task||!Array.isArray(rule.patterns))continue;const hits=ocr.filter(q=>textMatch(q,rule.patterns));
 if(hits.length)out.push(f('UX01','hipotese','CONTEXTO_INCOMPATIVEL','Rótulo OCR incompatível com o objetivo declarado: '+rule.label,hits.map(q=>({...ev(q),text:q.text,confidence:q.confidence})),'Confirmar função real; mover ferramenta se não for necessária.'));
 }
 const top=Number.isFinite(ctx.topBandY)?ctx.topBandY:null;
 for(const rule of Array.isArray(ctx.requiredTopLabels)?ctx.requiredTopLabels:[]){
 if(rule.task!==o.task||!Array.isArray(rule.patterns)||top===null)continue;
 const found=ocr.filter(q=>q.box.y<top&&textMatch(q,rule.patterns));
 if(found.length)out.push(f('UX01','observado','ROTULO_VISIVEL_NO_TOPO','Rótulo OCR localizado antes do limite declarado: '+rule.label,found.map(q=>({...ev(q),text:q.text,confidence:q.confidence}))));
 else out.push(u('UX01','ACAO_NAO_LOCALIZADA_NO_TOPO','OCR não encontrou rótulo de '+rule.label+' na faixa superior visível; isso não prova ausência do controle.','Testar controles, ícones, scroll e posição sticky.'));
 }
 for(const rule of Array.isArray(ctx.duplicateActions)?ctx.duplicateActions:[]){
 if(rule.task!==o.task||!Array.isArray(rule.patterns))continue;const hits=ocr.filter(q=>textMatch(q,rule.patterns));
 if(hits.length>=2)out.push(f('UX01','hipotese','ROTULO_REPETIDO','Rótulo repetido: '+rule.label,hits.map(q=>({...ev(q),text:q.text,confidence:q.confidence})),'Confirmar se ações são funcionalmente redundantes.'));
 else if(hits.length===1)out.push(u('UX01','REDUNDANCIA_NAO_VERIFICAVEL','Somente um rótulo OCR de '+rule.label+'; significado semântico do ícone não confirmado.','Testar botão textual e ícone; não inferir duplicidade pelo desenho.'));
 }
 const r=s.runtime??{};
 if(o.checkPropertiesPopup){if(typeof r.propertiesPopup?.openedByExplicitAction==='boolean'&&typeof r.propertiesPopup?.closedByEscape==='boolean'&&typeof r.propertiesPopup?.canvasPreserved==='boolean')out.push(f('UX03','observado',r.propertiesPopup.openedByExplicitAction&&r.propertiesPopup.closedByEscape&&r.propertiesPopup.canvasPreserved?'POPUP_PROPRIEDADES_OK':'POPUP_PROPRIEDADES_FALHOU','Prova explicitamente instrumentada.',[{source:'runtime',...r.propertiesPopup}]));else out.push(u('UX03','POPUP_NAO_VERIFICAVEL','Sem trace de abertura/fechamento e preservação de foco.','Instrumentar popup.'))}
 if(o.comparePalette){out.push(u('UX01','PALETA_NAO_VERIFICAVEL','Cores observadas sem referência autorizada do ícone e sem perfil de cor não comprovam aderência.','Comparar com o ícone original, tolerância declarada e papéis de cor.'))}
 return out.length?out:[u('UX01','CONTEXTO_NAO_MEDIDO','Nenhum conflito contextual confirmado nesta amostra.','Validar objetivo e rótulos por aba.')];
}

