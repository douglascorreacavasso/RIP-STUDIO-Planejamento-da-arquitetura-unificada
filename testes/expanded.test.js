function runExtra(C,T,compile){
 const rows=[];const test=(name,fn)=>{try{if(!fn())throw Error("resultado incorreto");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};
 const reject=f=>{try{f();return false;}catch{return true;}};
 const g=(kind,a,b,c)=>{const vals={a,b,c};const ports=C.kinds[kind];return {nodes:[...ports.map(p=>({id:p,kind:"constant",value:vals[p]})),{id:"f",kind},{id:"o",kind:"output"}],edges:[...ports.map(p=>({from:p,to:"f",port:p})),{from:"f",to:"o",port:"a"}]};};
 const out=g=>C.execute(g).outputs[0].value;
 for(const [kind,a,b,c,w] of [["subtract",8,3,null,5],["divide",9,3,null,3],["modulo",9,4,null,1],["greater",9,4,null,true],["less",9,4,null,false],["and",true,false,null,false],["or",true,false,null,true],["not",true,null,null,false],["lower","AÇÃO",null,null,"ação"],["trim"," hi ",null,null,"hi"],["length","a😀",null,null,2],["choose",true,"yes","no","yes"],["choose",false,"yes","no","no"],["number"," 2.5e1 ",null,null,25],["text",false,null,null,"false"]]){
  test(kind+" "+JSON.stringify(a),()=>out(g(kind,a,b,c))===w);
  test("JS equivalente "+kind+" "+JSON.stringify(a),()=>compile(T.generate(g(kind,a,b,c)))[0].value===w);
 }
 test("divisão zero",()=>reject(()=>out(g("divide",1,0))));
 test("booleano estrito",()=>reject(()=>out(g("and",1,true))));
 test("seletor exige booleano",()=>reject(()=>out(g("choose","yes",1,2))));
 test("conversão vazia",()=>reject(()=>out(g("number",""))));
 test("conversão hexadecimal rejeitada",()=>reject(()=>out(g("number","0xff"))));
 test("JS erro equivalente",()=>reject(()=>compile(T.generate(g("divide",1,0)))));
 test("sem injeção JS",()=>compile(T.generate(g("text","');throw Error('bad');//")))[0].value==="');throw Error('bad');//");
 test("cenário sem mutação",()=>{const x=g("add",2,3);return T.scenario(x,{a:10}).outputs[0].value===13&&out(x)===5;});
 test("cenário inválido",()=>reject(()=>T.scenario(g("add",2,3),{x:2})));
 test("comparação correta",()=>T.compare(g("add",2,3),[{inputs:{a:5},expected:{o:8}},{inputs:{a:4},expected:{o:8}},{inputs:{}}]).map(x=>x.verdict).join()==="passou,falhou,observado");
 test("ciclo bloqueado na conexão",()=>reject(()=>T.connect(g("upper","a"),"o","f","a")));
 test("conexão substitui só uma porta",()=>{const x=g("add",2,3);return T.connect(x,"b","f","a").edges.length===x.edges.length&&out(T.connect(x,"b","f","a"))===6;});
 test("layout preservado",()=>T.layout(g("add",2,3),{a:{x:100,y:200}}).a.y===200);
 test("layout roundtrip",()=>C.project({schema:"rip-project/1",graph:g("add",2,3),cells:[],code:"",layout:{a:{x:12,y:20},ghost:{x:1,y:1}}}).layout.a.y===20);
 test("layout negativo dentro do canvas",()=>C.project({schema:"rip-project/1",graph:g("add",2,3),cells:[],code:"",layout:{a:{x:-1,y:20}}}).layout.a.x===-1);
 test("layout malicioso descartado",()=>Object.keys(C.project({schema:"rip-project/1",graph:g("add",2,3),cells:[],code:"",layout:{a:{x:-1000001,y:20},ghost:{x:1,y:1}}}).layout).length===0);
 test("auditoria erro",()=>T.audit(g("divide",1,0))[0].rule==="invalid");
 test("journal sem dados de entrada",()=>!Object.hasOwn(T.journal([],{kind:"execution",pass:1,fail:0,secret:"x"})[0],"secret"));
 test("journal limitado",()=>T.journal(Array(300).fill({kind:"execution",pass:1,fail:0}),{kind:"scenario",pass:2,fail:1}).length===200);
 let seed=42;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%2001-1000;}
 for(let i=0;i<1000;i++){const a=rand(),b=rand();const k=["add","subtract","multiply","greater","less"][i%5],expected=k==="add"?a+b:k==="subtract"?a-b:k==="multiply"?a*b:k==="greater"?a>b:a<b;test("seed42-"+i,()=>out(g(k,a,b))===expected);}
 return rows;
}
const C=require("../src/core/core.js"),T=require("../src/core/tools.js"),vm=require("node:vm");
const results=runExtra(C,T,src=>{const context={module:{exports:{}}};vm.runInNewContext(src,context,{timeout:1000});return context.module.exports;});
const failed=results.filter(x=>!x.ok);console.log(JSON.stringify({total:results.length,failed},null,2));if(failed.length)process.exitCode=1;
