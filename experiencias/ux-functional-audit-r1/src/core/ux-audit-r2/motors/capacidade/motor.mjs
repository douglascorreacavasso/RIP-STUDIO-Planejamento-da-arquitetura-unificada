
const fail=(code,detail,evidence={})=>({status:'observado',code,detail,evidence});
const abstain=(code,detail)=>({status:'nao_verificavel',code,detail});
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&JSON.stringify([...new Set(a)].sort())===JSON.stringify([...new Set(b)].sort());
export function executar(entrada){const e=entrada?.evidence;if(!e||typeof e!=='object'||!['browser-instrumented','file-instrumented','synthetic'].includes(e.kind))return {erro:'evidência instrumentada inválida'};const findings=audit(e);return {findings,codes:findings.map(x=>x.code),count:findings.length};}

function audit(e){if(!Array.isArray(e.actions))return[abstain('ACAO_NAO_MEDIDA','Sem prova funcional de ação')];const out=[];for(const a of e.actions){if(a.requiredInState!==true||a.precondition!==true)continue;if(a.executed===true&&a.clickObserved===true&&a.expectedEffect!==undefined&&a.actualEffect!==undefined&&a.expectedEffect!==a.actualEffect)out.push(fail('ACAO_SEM_EFEITO_ESPERADO','Clique observado, efeito divergente do contrato de tarefa.',{id:a.id,expected:a.expectedEffect,actual:a.actualEffect}));else if(a.executed===false&&a.disabled===true)out.push(fail('ACAO_INATIVA_EM_ESTADO_VALIDO','Controle requerido desabilitado com pré-condição medida.',{id:a.id}));if(a.errorExpected===true&&a.errorShown===false)out.push(fail('ERRO_SEM_RETORNO','Falha medida sem mensagem de erro prevista.',{id:a.id}));}return out;}

