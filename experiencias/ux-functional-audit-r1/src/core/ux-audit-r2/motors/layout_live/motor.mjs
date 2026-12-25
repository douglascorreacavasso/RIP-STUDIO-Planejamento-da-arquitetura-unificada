
const fail=(code,detail,evidence={})=>({status:'observado',code,detail,evidence});
const abstain=(code,detail)=>({status:'nao_verificavel',code,detail});
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&JSON.stringify([...new Set(a)].sort())===JSON.stringify([...new Set(b)].sort());
export function executar(entrada){const e=entrada?.evidence;if(!e||typeof e!=='object'||!['browser-instrumented','file-instrumented','synthetic'].includes(e.kind))return {erro:'evidência instrumentada inválida'};const findings=audit(e);return {findings,codes:findings.map(x=>x.code),count:findings.length};}

function audit(e){if(!Array.isArray(e.layouts))return[abstain('LAYOUT_LIVE_AUSENTE','Sem medições em viewport')];const out=[];for(const m of e.layouts){let v={width:m.width,height:m.height};if(m.noHorizontalExpected&&Number.isFinite(m.scrollWidth)&&Number.isFinite(m.clientWidth)&&m.scrollWidth>m.clientWidth+1)out.push(fail('OVERFLOW_HORIZONTAL','Largura rolável excede área disponível.',{...v,scrollWidth:m.scrollWidth,clientWidth:m.clientWidth}));if(m.stickyExpected&&m.toolbarInViewportAfterScroll===false)out.push(fail('TOOLBAR_STICKY_PERDIDA','Toolbar necessária saiu da área útil após rolagem real.',v));if(m.lastControlMeasured&&m.lastControlReachable===false)out.push(fail('ULTIMO_CONTROLE_INALCANCAVEL','Rolagem atingiu fim medido sem tornar controle acessível.',v));if(m.toolbarOcclusion===true)out.push(fail('TOOLBAR_OCLUI_CONTROLE','Hit-test verificou toolbar interceptando o controle.',v));}return out;}

