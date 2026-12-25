
const valid=s=>s&&typeof s==='object'&&['screenshot','instrumented','synthetic'].includes(s.kind)&&s.viewport&&Number.isFinite(s.viewport.width)&&Number.isFinite(s.viewport.height)&&s.viewport.width>0&&s.viewport.height>0&&Array.isArray(s.observations)&&s.observations.length<=1500;
const norm=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const find=(s,k)=>s.observations.filter(o=>o&&o.kind===k);
const trust=o=>o&&['dom','runtime','fixture','confirmed'].includes(o.source);
const f=(rule,status,code,detail,evidence=[],next='')=>({rule,status,code,detail,evidence,next});
const ev=o=>({id:o.id??null,source:o.source??'unknown',box:o.box??null});
const u=(r,c,d,n)=>f(r,'nao_verificavel',c,d,[],n);
const box=o=>o&&o.box&&['x','y','w','h'].every(k=>Number.isFinite(o.box[k]))&&o.box.w>0&&o.box.h>0;
export function executar(entrada,parametros={}){const s=entrada?.snapshot;if(!valid(s))return {erro:'snapshot inválido'};const out=audit(s);return {findings:out,codes:out.map(o=>o.code),count:out.length};}

const aliases={preview:['preview','visualizar','previa','reproduzir','amostra'],download:['download','baixar','salvar arquivo'],selectall:['selecionar todos','selecionar tudo','marcar todos'],filter:['filtrar','filtro','resolucao'],convert:['converter','conversao'],compare:['comparar'],zoom:['zoom','ampliar']};
function audit(s){const req=s.objective?.requiredActions??[],controls=find(s,'control'),ocr=find(s,'ocr').filter(o=>typeof o.text==='string'&&o.confidence>=.65);
if(!req.length)return[u('UX01','OBJETIVO_NAO_DECLARADO','Sem objetivo e ações necessárias.','Solicitar objetivo.')];
return req.map(action=>{let c=controls.find(x=>trust(x)&&x.action===action);if(c)return f('UX01','observado','ACAO_IDENTIFICADA',action+' no inventário instrumentado',[ev(c)]);
const clues=ocr.filter(x=>!['title','heading','tab'].includes(x.role)&&(aliases[action]??[action]).some(a=>norm(x.text).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,'')===norm(a)));if(clues.length)return f('UX06','hipotese','ROTULO_POSSIVEL',action+' indicado por OCR; não prova funcionalidade.',clues.slice(0,5).map(ev),'Testar role/clique/saída.');
if(s.kind!=='screenshot'&&s.runtime?.completeControls===true)return f('UX01','observado','ACAO_REQUERIDA_AUSENTE',action+' ausente do inventário completo.');
return u('UX01','ACAO_NAO_VERIFICAVEL',action+' não confirmado.','Obter OCR/DOM e interação.');});}



