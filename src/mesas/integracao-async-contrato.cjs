'use strict';
/* Native RIP capability candidate. No arbitrary source execution or model. */
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x); const validId=x=>typeof x==='string'&&/^[A-Za-z_$][\w$]{0,50}$/.test(x);
const validFile=x=>typeof x==='string'&&x.length<160&&/^[A-Za-z0-9_./-]+\.(m?js)$/.test(x)&&x.split('/').every(a=>a&&a!=='.'&&a!=='..'&&!a.startsWith('.')&&!/^(node_modules|vendor|dados|data|projects|backup|assets)$/i.test(a));
const scalar=x=>typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000000||typeof x==='string'&&x.length<=100;
function assert(v,m){if(!v)throw Error(m)}
function create({acorn,A,M,C,V,TX}){
 assert([acorn,A,M,C,V,TX].every(Boolean),'Motores RIP ausentes');
 const abstain=(reason,details={})=>({geral:true,integracao:true,pode:false,situacao:'abstencao',recusa:reason,resumo:reason,itens:[],...details});
 function safeRead(root,file){
  assert(validFile(file),'Arquivo fora do recorte');
  const f=TX.dentro(root,file),st=fs.lstatSync(f);assert(st.isFile()&&!st.isSymbolicLink()&&st.size<100000,'Fonte inválida');
  assert(fs.realpathSync(f)===f,'Atalho/raiz não canônica');
  return fs.readFileSync(f,'utf8');
 }
 function contract(c){
  assert(c&&c.schema==='rip.integration-async-contract/1'&&typeof c.objective==='string'&&c.objective.trim().length>=6&&c.objective.length<=1000,'Objetivo/contrato explícito obrigatórios');
  assert(validId(c.field)&&c.field!=='__proto__'&&c.field!=='constructor'&&c.field!=='prototype','Campo explícito do DTO obrigatório');
  assert(['consumer','provider'].every(k=>validFile(c[k]?.file)&&validId(c[k]?.export))&&c.consumer.file!==c.provider.file,'Endpoints distintos e verificáveis exigidos');
  assert(Array.isArray(c.arguments)&&c.arguments.length>=1&&c.arguments.length<=5&&c.arguments.every(validId)&&new Set(c.arguments).size===c.arguments.length,'Mapeamento explícito de parâmetros exigido');
  assert(typeof c.proofSource==='string'&&c.proofSource.trim().length>=6&&c.proofSource.length<=200,'Origem independente dos casos de aceitação exigida');
  assert(Array.isArray(c.tests)&&c.tests.length>=2&&c.tests.length<=20,'Mínimo de dois casos de aceitação independentes');
  assert(c.tests.every(t=>t&&Array.isArray(t.inputs)&&t.inputs.length===c.arguments.length&&t.inputs.every(scalar)&&scalar(t.before)&&scalar(t.after)),'Casos de aceitação escalares A/B inválidos');
  assert(new Set(c.tests.map(t=>canon(t.inputs))).size===c.tests.length,'Casos repetidos não formam prova');
  assert(c.tests.some(t=>!Object.is(t.before,t.after)),'A/B sem diferença não prova integração');
  return JSON.parse(canon(c));
 }
 function endpoint(source,name,allowImport=false){
  const t=A.parse(source,'module',acorn),exports=t.body.filter(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.type==='FunctionDeclaration');
  const imports=t.body.filter(n=>n.type==='ImportDeclaration');
  assert(exports.length===1&&exports[0].declaration.id?.name===name&&t.body.length===exports.length+imports.length,'Recorte: função exportada pura e única');
  assert(allowImport?imports.length===1:imports.length===0,'Importações preexistentes/ambíguas: revisão necessária');
  const f=exports[0].declaration;
  assert(f.async&&!f.generator&&f.params.every(x=>x.type==='Identifier')&&f.params.length>=1&&f.params.length<=5&&new Set(f.params.map(x=>x.name)).size===f.params.length,'Parâmetros simples exigidos');
  assert(f.body.body.length===1&&f.body.body[0].type==='ReturnStatement'&&f.body.body[0].argument,'Recorte: retorno puro único');
  return {f,ret:f.body.body[0].argument,params:f.params.map(x=>x.name),imports};
 }
 function evaluate(ep,source,values){
  assert(values.length===ep.params.length,'Aridade divergente');
  const expr=source.slice(ep.ret.start,ep.ret.end);
  const text=ep.params.map((x,i)=>'const '+x+' = '+JSON.stringify(values[i])+';').join('\n')+'\n'+expr+';';
  const r=A.analyze(text,'script',acorn,true).conversion.outputs;
  assert(r.length===1&&scalar(r[0].value),'Expressão não comprovada no motor escalar nativo');return r[0].value;
 }
 function providerField(ep,c){
  assert(ep.ret.type==='ObjectExpression'&&ep.ret.properties.length>=1&&ep.ret.properties.length<=12,'DTO explícito de retorno exigido');
  assert(ep.ret.properties.every(n=>n.type==='Property'&&!n.computed&&!n.method&&n.kind==='init'&&(n.key.type==='Identifier'||n.key.type==='Literal')),'DTO com campos estáticos exigido');
  const fields=ep.ret.properties.map(n=>n.key.name??n.key.value);
  assert(new Set(fields).size===fields.length&&fields.every(k=>validId(k)&&!['__proto__','prototype','constructor'].includes(k)),'Campos DTO ambíguos/inseguros');
  const prop=ep.ret.properties.find(n=>(n.key.name??n.key.value)===c.field);
  assert(prop,'Campo solicitado ausente do DTO');
  return {...ep,ret:prop.value,allDtoFields:ep.ret.properties.map(n=>n.value)};
 }
 function candidateCheck(after,provider,c,base){
  const ep=endpoint(after,c.consumer.export,true),pr=providerField(endpoint(provider,c.provider.export,false),c);
  const rel=p.posix.relative(p.posix.dirname(c.consumer.file),c.provider.file);const module=rel.startsWith('.')?rel:'./'+rel;
  const i=ep.imports[0],s=i.specifiers[0];
  assert(i.source.value===module&&i.specifiers.length===1&&s.type==='ImportSpecifier'&&s.imported.name===c.provider.export,'Importação contratual não provada');
  assert(ep.ret.type==='MemberExpression'&&!ep.ret.computed&&ep.ret.property.name===c.field&&ep.ret.object.type==='AwaitExpression','Campo/await contratual não provado');
  const call=ep.ret.object.argument;assert(call.type==='CallExpression'&&call.callee.type==='Identifier'&&call.callee.name===s.local.name,'Chamada assíncrona não provada');
  assert(call.arguments.length===c.arguments.length&&call.arguments.every((a,k)=>a.type==='Identifier'&&a.name===c.arguments[k]),'Mapeamento da chamada divergente');
  assert(ep.params.every((x,i)=>x===c.arguments[i])&&pr.params.length===c.arguments.length,'Assinatura divergente');
  const rows=c.tests.map(t=>{for(const field of pr.allDtoFields)evaluate({...pr,ret:field},provider,t.inputs);const a=evaluate(base.ep,base.source,t.inputs),b=evaluate(pr,provider,t.inputs);return {inputs:t.inputs,baseline:a,candidate:b,expectedBefore:t.before,expectedAfter:t.after,ok:Object.is(a,t.before)&&Object.is(b,t.after),changed:!Object.is(a,b)}});
  assert(rows.every(t=>t.ok)&&rows.some(t=>t.changed),'Casos de aceitação independentes A/B não passaram');
  return rows;
 }
 function prepare(root,raw){
  let c,baseline;
  try{
   c=contract(raw);root=p.resolve(root);assert(fs.realpathSync(root)===root&&!fs.lstatSync(root).isSymbolicLink(),'Raiz não canônica');
   const consumer=safeRead(root,c.consumer.file),provider=safeRead(root,c.provider.file);
   const base=endpoint(consumer,c.consumer.export),service=providerField(endpoint(provider,c.provider.export),c);
   assert(c.arguments.every((x,i)=>x===base.params[i])&&c.arguments.length===base.params.length&&c.arguments.length===service.params.length,'Mapeamento/assinatura divergente');
   const before=M.graph([{path:c.consumer.file,source:consumer},{path:c.provider.file,source:provider}],acorn);baseline=before;
   assert(!before.metrics.parseErrors&&before.edges.length===0,'Dependências prévias no recorte exigem análise específica');
   // One deterministic transform; original fallback replaced only by explicit contracted pure provider.
   let alias='ripIntegratedProvider';while(base.params.includes(alias)||alias===base.f.id.name)alias+='_';
   const rel=p.posix.relative(p.posix.dirname(c.consumer.file),c.provider.file),module=rel.startsWith('.')?rel:'./'+rel;
   const after='import { '+c.provider.export+' as '+alias+' } from '+JSON.stringify(module)+';\n'+consumer.slice(0,base.ret.start)+'(await '+alias+'('+c.arguments.join(', ')+')).'+c.field+consumer.slice(base.ret.end);
   V.lerJS(after);
   const graph=M.graph([{path:c.consumer.file,source:after},{path:c.provider.file,source:provider}],acorn);
   const structural=C.augment(graph,{file:null});
   assert(!graph.metrics.parseErrors&&graph.metrics.resolved===1&&graph.cycles.length===0&&graph.edges.some(e=>e.from===c.consumer.file&&e.to===c.provider.file&&e.status==='resolvido'),'Vínculo estrutural não provado');
   const proof=candidateCheck(after,provider,c,{ep:base,source:consumer});
   const token=sha(canon([root,c,sha(consumer),sha(provider),sha(after),proof]));
   return {schema:'rip.integration-plan/1',geral:true,integracao:true,pode:true,raiz:root,alvo:root,nome:p.basename(root),texto:c.objective,token,itens:[{tipo:'integracao',nome:'Conectar endpoint async/DTO por contrato explícito',chave:token}],resumo:'Integração estrutural e provas escalares A/B verificadas; aguarda revisão.',recusa:null,analise:{propostas:[{arquivo:c.consumer.file,regra:'pure-async-dto-provider-import',nota:'Trocar retorno pelo provedor explícito.',antes:consumer,depois:after}],estrutura:{antes:before.metrics,depois:graph.metrics,cain:structural.cain.status},semantica:{escopo:'contrato assíncrono DTO escalar puro, sem HTTP e sem execução arbitrária',origem:c.proofSource,casos:proof}},_contract:c,_change:{nome:c.consumer.file,antes:consumer,depois:after},_providerSha:sha(provider)};
  }catch(e){return {...abstain(e.message),texto:c?.objective||'',raiz:root,analise:{estrutura:baseline?.metrics||null,semantica:'não comprovada'},token:sha(canon([raw?.objective||'',e.message]))}}
 }
 function publicPlan(plan){const {_contract,_change,_providerSha,...x}=plan;return x}
 function execute(root,raw,{token,base,approved=false,itens}={}){
  assert(approved===true,'Confirmação explícita obrigatória');
  const plan=prepare(root,raw);assert(plan.pode&&plan.token===token,'Plano ausente, inválido ou desatualizado');
  assert(Array.isArray(itens)&&itens.length===1&&itens[0].tipo==='integracao'&&itens[0].chave===token,'Seleção de item divergente');
  const c=plan._contract,m=plan._change,provider=safeRead(plan.raiz,c.provider.file);
  assert(sha(provider)===plan._providerSha,'Fonte provedora mudou');
  // The candidate is checked independently before writing; transaction backup outside root.
  assert(typeof base==='string'&&!p.resolve(base).startsWith(plan.raiz+p.sep)&&p.resolve(base)!==plan.raiz,'Backup deve ficar fora da raiz do projeto');
  candidateCheck(m.depois,provider,c,{ep:endpoint(m.antes,c.consumer.export),source:m.antes});
  const rec=TX.aplicar(plan.raiz,[m],base,{mesa:'melhorias',titulo:plan.nome,resumo:plan.resumo,integracao:true,token,aprendeu:[]});
  try{
   const current=safeRead(plan.raiz,c.consumer.file),currentProvider=safeRead(plan.raiz,c.provider.file);
   assert(sha(current)===sha(m.depois)&&sha(currentProvider)===plan._providerSha,'Hash pós-gravação divergente');
   const actual=candidateCheck(current,currentProvider,c,{ep:endpoint(m.antes,c.consumer.export),source:m.antes});
   const graph=M.graph([{path:c.consumer.file,source:current},{path:c.provider.file,source:currentProvider}],acorn);
   assert(graph.metrics.resolved===1&&!graph.metrics.parseErrors&&!graph.cycles.length,'Grafo final divergente');
   const provas=[{nome:'Hash final e provedor preservado',ok:true},{nome:'Vínculo estrutural nativo',ok:true},...actual.map((q,i)=>({nome:'Caso independente A/B '+(i+1),ok:q.ok}))];
   TX.marcar(base,rec.id,{provas,analise:plan.analise});
   return {raiz:plan.raiz,nome:plan.nome,situacao:'feito',recibo:rec.id,provas,analise:plan.analise,itens:plan.itens};
  }catch(e){TX.desfazer(base,rec.id);throw Error('Prova final falhou; rollback nativo realizado: '+e.message)}
 }
 return {prepare,publicPlan,execute};
}
module.exports={create};

