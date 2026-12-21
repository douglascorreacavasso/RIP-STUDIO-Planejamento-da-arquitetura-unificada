"use strict";
function createTools(C){
 function layout(graph,previous={}){
  const result=Object.create(null);
  graph.nodes.forEach((n,i)=>{const p=Object.hasOwn(previous,n.id)?previous[n.id]:null;result[n.id]=p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=1000000&&Math.abs(p.y)<=1000000?{x:p.x,y:p.y}:{x:24+(i%4)*230,y:24+Math.floor(i/4)*180};});
  return result;
 }
 function connect(graph,from,to,port){
  if(from===to||!graph.nodes.some(n=>n.id===from)||!graph.nodes.some(n=>n.id===to&&C.kinds[n.kind]?.includes(port)))throw Error("Ligação inválida");
  const edges=graph.edges.filter(e=>e.to!==to||e.port!==port).concat({from,to,port});
  const seen=new Set(),stack=[to];
  while(stack.length){const n=stack.pop();if(n===from)throw Error("Ligação criaria ciclo");if(seen.has(n))continue;seen.add(n);for(const e of edges)if(e.from===n)stack.push(e.to);}
  if(edges.length>400)throw Error("Limite de ligações");return {...graph,edges};
 }
 function scenario(graph,overrides={}){
  const ids=new Set(graph.nodes.filter(n=>n.kind==="constant").map(n=>n.id));
  for(const k of Object.keys(overrides))if(!ids.has(k))throw Error("Constante desconhecida: "+k);
  return C.execute({nodes:graph.nodes.map(n=>n.kind==="constant"&&Object.hasOwn(overrides,n.id)?{...n,value:overrides[n.id]}:{...n}),edges:graph.edges.map(e=>({...e}))});
 }
 function compare(graph,cases){
  if(!Array.isArray(cases)||cases.length<1||cases.length>100)throw Error("Use 1 a 100 cenários");
  return cases.map((c,i)=>{try{if(!c||typeof c!=="object"||Array.isArray(c)||!c.inputs||typeof c.inputs!=="object"||Array.isArray(c.inputs))throw Error("Cenário inválido");const result=scenario(graph,c.inputs);const actual=Object.fromEntries(result.outputs.map(x=>[x.id,x.value]));let verdict="observado";if(Object.hasOwn(c,"expected")){if(!c.expected||typeof c.expected!=="object"||Array.isArray(c.expected))throw Error("Expectativa inválida");const keys=Object.keys(c.expected);verdict=keys.length===Object.keys(actual).length&&keys.every(k=>Object.hasOwn(actual,k)&&actual[k]===c.expected[k])?"passou":"falhou";}return {case:i+1,verdict,actual};}catch(e){return {case:i+1,verdict:"erro",error:e.message};}});
 }
 // Export an independent, declarative JavaScript program using only the approved node vocabulary.
 function generate(graph){
  const {order,nodes,incoming}=C.validate(graph);
  const lines=['"use strict";','const v = Object.create(null);'];
  const ref=id=>"v["+JSON.stringify(id)+"]";
  const expr={add:"a+b",multiply:"a*b",subtract:"a-b",divide:"a/b",modulo:"a%b",greater:"a>b",less:"a<b",equals:"a===b",concat:"a+b",upper:"a.toUpperCase()",lower:"a.toLowerCase()",trim:"a.trim()",length:"Array.from(a).length",and:"a&&b",or:"a||b",not:"!a",choose:"a?b:c",number:"Number(a)",text:"String(a)",output:"a"};
  for(const id of order){const n=nodes.get(id);if(n.kind==="constant"){lines.push(ref(id)+" = "+JSON.stringify(n.value)+";");continue;}
   lines.push("{");for(const p of C.kinds[n.kind])lines.push("const "+p+" = "+ref(incoming.get(id).get(p))+";");
   if(["add","multiply","subtract","divide","modulo","greater","less"].includes(n.kind))lines.push('if(typeof a!=="number"||typeof b!=="number") throw Error("Operação exige números");');
   if(["divide","modulo"].includes(n.kind))lines.push('if(b===0) throw Error("Divisor zero");');
   if(["concat","upper","lower","trim","length"].includes(n.kind))lines.push('if(typeof a!=="string"'+(n.kind==="concat"?'||typeof b!=="string"':'')+') throw Error("Operação exige texto");');
   if(["and","or","not","choose"].includes(n.kind))lines.push('if(typeof a!=="boolean"'+(["and","or"].includes(n.kind)?'||typeof b!=="boolean"':'')+') throw Error("Operação exige booleano");');
   if(n.kind==="number")lines.push('if(typeof a!=="number"&&(typeof a!=="string"||!/^[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?$/.test(a.trim())))throw Error("Número decimal inválido");');
   lines.push("const result = "+expr[n.kind]+";","if(typeof result==='number'&&!Number.isFinite(result)||typeof result==='string'&&result.length>100000) throw Error('Limite de resultado');",ref(id)+" = result;","}");
  }
  lines.push("const outputs = "+JSON.stringify(order.filter(id=>nodes.get(id).kind==="output"))+".map(id=>({id,value:v[id]}));","if(typeof module!==\"undefined\") module.exports=outputs;","else console.log(outputs);");return lines.join("\n")+"\n";
 }
 function audit(graph){
  const findings=[];try{const r=C.execute(graph);for(const x of C.inspect(graph))findings.push({rule:"unused",node:x.node,detail:x.reason,evidence:"estrutura do grafo",status:"hipótese"});if(!r.outputs.length)findings.push({rule:"no-output",detail:"Fluxo não tem saída explícita",evidence:"execução",status:"observado"});}catch(e){findings.push({rule:"invalid",detail:e.message,evidence:"validação/execução",status:"observado"});}return findings;
 }
 function journal(previous,event){
  if(!Array.isArray(previous)||!event||typeof event.kind!=="string"||!["execution","scenario","validation"].includes(event.kind)||!Number.isSafeInteger(event.pass)||!Number.isSafeInteger(event.fail)||event.pass<0||event.fail<0||event.pass+event.fail>100)throw Error("Registro inválido");
  const safe=previous.filter(x=>x&&["execution","scenario","validation"].includes(x.kind)&&Number.isSafeInteger(x.pass)&&Number.isSafeInteger(x.fail)&&x.pass>=0&&x.fail>=0&&x.pass+x.fail<=100).slice(-199).map(x=>({kind:x.kind,pass:x.pass,fail:x.fail}));
  return safe.concat({kind:event.kind,pass:event.pass,fail:event.fail});
 }
 return {layout,connect,scenario,compare,generate,audit,journal};
}
const RIPTools=createTools(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPTools;else globalThis.RIPTools=RIPTools;
