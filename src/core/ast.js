"use strict";
function createAST(C){
 const scalar=v=>v===null||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v)||typeof v==="string"&&v.length<=10000;
 function parse(source,mode,parser){
  if(typeof source!=="string"||source.length>100000||!["script","module"].includes(mode))throw Error("Fonte ou modo inválido; limite 100 mil caracteres");
  return parser.parse(source,{ecmaVersion:2024,sourceType:mode,locations:true});
 }
 function inspectTree(tree){
  if(tree?.type!=="Program")throw Error("AST inválida");
  const stack=[{node:tree,depth:0}],counts=Object.create(null),declarations=[],imports=[],calls=[];let total=0,maxDepth=0;
  const pos=n=>({line:n.loc?.start?.line??null,column:n.loc?.start?.column??null});
  while(stack.length){
   const {node:n,depth}=stack.pop();if(!n||typeof n.type!=="string")continue;
   if(++total>20000||depth>256)throw Error("AST acima do orçamento");
   maxDepth=Math.max(maxDepth,depth);counts[n.type]=(counts[n.type]??0)+1;
   if(["FunctionDeclaration","ClassDeclaration","VariableDeclarator"].includes(n.type)&&declarations.length<500)declarations.push({kind:n.type,name:n.id?.type==="Identifier"?n.id.name:null,...pos(n)});
   if(["ImportDeclaration","ImportExpression","ExportAllDeclaration"].includes(n.type)&&imports.length<500)imports.push({kind:n.type,...pos(n)});
   if(["CallExpression","NewExpression"].includes(n.type)&&calls.length<500)calls.push({kind:n.type,calleeKind:n.callee?.type??null,...pos(n)});
   for(const v of Object.values(n)){if(Array.isArray(v)){for(let i=v.length-1;i>=0;i--)if(v[i]&&typeof v[i].type==="string")stack.push({node:v[i],depth:depth+1});}else if(v&&typeof v==="object"&&typeof v.type==="string")stack.push({node:v,depth:depth+1});}
  }
  return {schema:"rip-ast-inspection/1",total,maxDepth,counts,declarations,imports,calls,scope:"estrutura sintática; não resolve escopos, dependências, chamadas, execução ou tipos; omite valores literais e destinos de importação"};
 }
 function convertTree(tree){
  inspectTree(tree);
  const nodes=[],edges=[],bindings=new Map(),sourceMap=[];
  const fail=(n,msg)=>{throw Error(msg+" (linha "+(n?.loc?.start?.line??"?")+")");};
  function add(kind,type,n,value,inputs=[]){
   if(nodes.length>=200)fail(n,"Limite de 200 nós");
   const id="ast_"+(nodes.length+1);
   nodes.push({id,kind,...(kind==="constant"?{value}:{})});
   inputs.forEach((ref,i)=>edges.push({from:ref.id,to:id,port:["a","b","c"][i]}));
   sourceMap.push({node:id,line:n?.loc?.start?.line??null,column:n?.loc?.start?.column??null});
   return {id,type};
  }
  function expr(n,depth=0){
   if(!n||depth>64)fail(n,"Expressão acima do limite");
   if(n.type==="Literal"&&scalar(n.value)&&!n.regex&&!Object.hasOwn(n,"bigint"))return add("constant",n.value===null?"null":typeof n.value,n,n.value);
   if(n.type==="Identifier"){if(!bindings.has(n.name))fail(n,"Referência não declarada anteriormente");return bindings.get(n.name);}
   if(n.type==="UnaryExpression"&&["-","+"].includes(n.operator)&&n.argument?.type==="Literal"&&typeof n.argument.value==="number"&&Number.isFinite(n.argument.value)){
    return add("constant","number",n,n.operator==="-"?-n.argument.value:n.argument.value);
   }
   if(n.type==="BinaryExpression"){
    const a=expr(n.left,depth+1),b=expr(n.right,depth+1);
    if(n.operator==="===")return add("equals","boolean",n,undefined,[a,b]);
    if(n.operator==="+"&&a.type==="string"&&b.type==="string")return add("concat","string",n,undefined,[a,b]);
    const op={"+":"add","-":"subtract","*":"multiply","/":"divide","%":"modulo",">":"greater","<":"less"};
    if(Object.hasOwn(op,n.operator)&&a.type==="number"&&b.type==="number")return add(op[n.operator],[">","<"].includes(n.operator)?"boolean":"number",n,undefined,[a,b]);
    fail(n,"Operador ou tipos não suportados");
   }
   fail(n,"Expressão não suportada: "+n.type);
  }
  if(!Array.isArray(tree.body)||!tree.body.length)fail(tree,"Programa vazio");
  for(let i=0;i<tree.body.length;i++){
   const n=tree.body[i],last=i===tree.body.length-1;
   if(n.type==="VariableDeclaration"&&n.kind==="const"&&!last){
    for(const d of n.declarations){if(d.id?.type!=="Identifier"||!d.init||bindings.has(d.id.name))fail(d,"Declaração const simples exigida");bindings.set(d.id.name,expr(d.init));}
   }else if(last&&(n.type==="ExpressionStatement"||n.type==="ExportDefaultDeclaration")){
    const e=expr(n.type==="ExpressionStatement"?n.expression:n.declaration);add("output",e.type,n,undefined,[e]);
   }else fail(n,"Apenas const seguidas de uma expressão final ou export default");
  }
  const graph={nodes,edges};C.validate(graph);const result=C.execute(graph);
  const layout=Object.fromEntries(nodes.map((n,i)=>[n.id,{x:24+(i%4)*230,y:24+Math.floor(i/4)*200}]));
  return {schema:"rip-ast-conversion/1",graph,layout,sourceMap,outputs:result.outputs,scope:"subconjunto escalar puro; exige resultado finito e limites do RIP; não executa JavaScript original"};
 }
 function analyze(source,mode,parser,convert=false){const tree=parse(source,mode,parser),report=inspectTree(tree);return convert?{report,conversion:convertTree(tree)}:{report};}
 return {parse,inspectTree,convertTree,analyze};
}
module.exports=createAST(require("./core.js"));
