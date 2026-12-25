
const fail=(code,detail,evidence={})=>({status:'observado',code,detail,evidence});
const abstain=(code,detail)=>({status:'nao_verificavel',code,detail});
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&JSON.stringify([...new Set(a)].sort())===JSON.stringify([...new Set(b)].sort());
export function executar(entrada){const e=entrada?.evidence;if(!e||typeof e!=='object'||!['browser-instrumented','file-instrumented','synthetic'].includes(e.kind))return {erro:'evidência instrumentada inválida'};const findings=audit(e);return {findings,codes:findings.map(x=>x.code),count:findings.length};}

function audit(e){if(!Array.isArray(e.files))return[abstain('ARQUIVOS_NAO_MEDIDOS','Sem arquivo local autorizado e decodificado')];let out=[];for(const x of e.files){if(x.authorized!==true){out.push(abstain('AUTORIZACAO_NAO_COMPROVADA','Não avaliar conteúdo sem autorização registrada.'));continue}let d=x.decoded,m=x.displayed;
if(d&&m&&m.claim==='original'&&(d.width!==m.width||d.height!==m.height))out.push(fail('DIMENSAO_ORIGINAL_INCORRETA','Dimensão anunciada como original difere do arquivo decodificado.',{id:x.id,decoded:d,displayed:m}));
if(d&&m&&m.mime&&typeof d.mime==='string'&&d.mime.toLowerCase()!==m.mime.toLowerCase())out.push(fail('FORMATO_DIVERGENTE','Formato anunciado difere do formato decodificado.',{id:x.id,decoded:d.mime,displayed:m.mime}));
if(x.sourceRequired&&!(typeof x.source==='string'&&x.source.trim()))out.push(fail('PROVENIENCIA_AUSENTE','Origem exigida ausente do registro observado.',{id:x.id}));
if(x.conversion?.attempted&&x.conversion.result==='failed'&&x.conversion.preserveOriginal===true&&x.conversion.beforeSha&&x.conversion.afterSha&&x.conversion.beforeSha!==x.conversion.afterSha)out.push(fail('ORIGINAL_ALTERADO_NA_FALHA','SHA do original mudou após falha de conversão.',{id:x.id,before:x.conversion.beforeSha,after:x.conversion.afterSha}));}
return out;}

