const obs=(code,detail,evidence={})=>({status:"observado",code,detail,evidence});
const abst=(code,detail,evidence={})=>({status:"nao_verificavel",code,detail,evidence});
const num=x=>Number.isInteger(x)&&x>=0;
export function executar({evidence}={}){
 if(!evidence||typeof evidence!=="object"||!["browser-instrumented","file-instrumented","synthetic"].includes(evidence.kind))return {erro:"Evidência instrumentada inválida."};const r=evidence.release;if(!r||typeof r!=="object"||!r.operation||!r.validation)return {erro:"Contrato de entrega ausente ou inválido."};
 const out=[],x=r.operation||{},v=r.validation||{};
 if(num(x.detected)&&num(x.shown)&&x.shown<x.detected&&x.scopeSame===true)out.push(obs("REGRESSAO_DETECCAO_VISUAL","Itens detectados desapareceram na apresentação.",{detected:x.detected,shown:x.shown}));
 if(num(x.renderable)&&num(x.thumbnailNodes)&&x.thumbnailNodes<x.renderable)out.push(obs("MINIATURAS_AUSENTES","Itens apresentados como renderizáveis não receberam miniatura.",{renderable:x.renderable,thumbnailNodes:x.thumbnailNodes}));
 if(num(x.eligible)&&num(x.selected)&&x.selectAllObserved===true&&x.selected!==x.eligible)out.push(obs("SELECAO_TOTAL_DIVERGENTE","Selecionar todos não selecionou os itens elegíveis.",{eligible:x.eligible,selected:x.selected}));
 if(num(x.detected)&&x.detected>0&&x.eligible===0&&x.priorUseReported===true)out.push(obs("NEGACAO_TOTAL_APOS_DETECCAO","Revisar a regra de admissão: detecção positiva e elegibilidade zero após uso anterior relatado. Não pressupõe autorização.",{detected:x.detected}));
 if(x.batchInvoked===true&&x.statusVisible!==true)out.push(obs("LOTE_SEM_RETORNO","Lote iniciado sem estado visível nem indicação de erro."));
 if(num(x.accepted)&&[x.completed,x.failed,x.running,x.waiting].every(num)&&x.accepted!==x.completed+x.failed+x.running+x.waiting)out.push(obs("LOTE_CONTAGEM_DIVERGENTE","Contagem do lote não conserva os itens aceitos.",{accepted:x.accepted,completed:x.completed,failed:x.failed,running:x.running,waiting:x.waiting}));
 if(Array.isArray(x.uiErrors)&&x.uiErrors.length)out.push(obs("ERRO_RUNTIME_UI","A interface real registrou exceção.",{count:x.uiErrors.length}));
 if(x.accessDeniedSourceDownloaded===true)out.push(obs("CONTROLE_DE_ACESSO_VIOLADO","Um recurso comprovadamente negado foi transferido."));
 if(v.expectedVersion&&v.activeVersion&&v.expectedVersion!==v.activeVersion)out.push(obs("VERSAO_ATIVA_DIVERGENTE","A versão executada é diferente da versão testada.",{expected:v.expectedVersion,active:v.activeVersion}));
 if(Array.isArray(v.requiredCases)){const covered=new Set(Array.isArray(v.provenCases)?v.provenCases:[]),missing=v.requiredCases.filter(c=>!covered.has(c));if(missing.length)out.push(abst("VARIACOES_NAO_COBERTAS","Há caminhos relevantes que a bateria não exercitou.",{missing}));}
 if(v.realRequired===true&&(v.realUI!==true||v.accessChallenge===true||v.realActionVerified!==true))out.push(abst("HOMOLOGACAO_REAL_INCOMPLETA","Sem verificação do fluxo real de ponta a ponta não aprovar a entrega.",{realUI:v.realUI===true,challenge:v.accessChallenge===true,actionVerified:v.realActionVerified===true}));
 return {findings:out,codes:out.map(q=>q.code),count:out.length,releaseReady:out.length===0&&v.realRequired===true&&v.realUI===true&&v.realActionVerified===true};
}
