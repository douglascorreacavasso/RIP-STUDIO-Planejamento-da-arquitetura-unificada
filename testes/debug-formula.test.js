function testsRound(C,B,F){
 const rows=[];const test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};const reject=f=>{try{f();return false;}catch{return true;}};
 const graph=(a=2,b=3,kind="multiply")=>({nodes:[{id:"a",kind:"constant",value:a},{id:"b",kind:"constant",value:b},{id:"m",kind},{id:"o",kind:"output"}],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"}]});
 test("inicio sem execução",()=>B.begin(graph()).snapshot().completed===0);
 test("passo individual",()=>{const d=B.begin(graph());return d.step().completed===1&&d.step().completed===2;});
 test("breakpoint antes do nó",()=>{const d=B.begin(graph(),["m"]);const s=d.resume();return s.next==="m"&&s.completed===2&&s.trace.every(x=>x.id!=="m");});
 test("continuar até saída",()=>{const d=B.begin(graph(),["m"]);d.resume();return d.resume().outputs[0].value===6;});
 test("breakpoint inicial",()=>B.begin(graph(),["a"]).snapshot().next==="a");
 test("diagnóstico de divisão por zero",()=>{const d=B.begin(graph(1,0,"divide")),r=d.resume();return r.status==="erro"&&r.error.id==="m"&&r.completed===2;});
 test("reiniciar sessão",()=>{const d=B.begin(graph());d.resume();return d.restart().completed===0&&d.resume().outputs[0].value===6;});
 test("preserva grafo",()=>{const g=graph(),d=B.begin(g);g.nodes[0].value=100;return d.resume().outputs[0].value===6;});
 test("rejeita breakpoint inválido",()=>reject(()=>B.begin(graph(),["x"])));
 test("rejeita grafo incompleto",()=>reject(()=>B.begin({nodes:graph().nodes,edges:[]})));
 test("snapshot independente",()=>{const d=B.begin(graph());d.step().trace[0].value=99;return d.resume().outputs[0].value===6;});
 test("breakpoint dinâmico",()=>{const d=B.begin(graph());d.setBreakpoints(["o"]);return d.resume().next==="o";});
 const cases=[["2+3*4",14],["(2+3)*4",20],["2^3^2",512],["-2^2",-4],["(-2)^2",4],["2^-2",.25],["10%3",1],["sqrt(81)",9],["abs(-5)",5],["min(3,8)",3],["max(3,8)",8],["round(1.6)",2],["floor(1.9)",1],["ceil(1.1)",2],["1e2+.5",100.5],["pi",Math.PI],["e",Math.E]];
 for(const [x,v] of cases)test("fórmula "+x,()=>F.calculate(x)===v);
 for(const x of ["1/0","sqrt(-1)","2^1024","1+","2 3","foo(2)","abs(1,2)","Math.random()","a.b","x=1","1;2","constructor","__proto__","(".repeat(70)+"1"+")".repeat(70)])test("rejeita "+x.slice(0,30),()=>reject(()=>F.calculate(x)));
 test("variáveis",()=>F.calculate("a*b+c",{a:2,b:3,c:4})===10);
 test("variável inválida",()=>reject(()=>F.calculate("a",{a:"2"})));
 test("variável não sobrescreve função",()=>reject(()=>F.calculate("abs",{abs:1})));
 test("comparação tolerante",()=>F.compare("0.1+0.2",[{expected:.3}])[0].verdict==="passou");
 test("comparação falha",()=>F.compare("2+2",[{expected:5}])[0].verdict==="falhou");
 test("comparação erro",()=>F.compare("1/x",[{variables:{x:0},expected:1}])[0].verdict==="erro");
 for(let i=0;i<160;i++){const a=i-80,b=i%13+1;test("depuração-equivalência-"+i,()=>JSON.stringify(B.begin(graph(a,b)).resume().outputs)===JSON.stringify(C.execute(graph(a,b)).outputs));test("expressão-"+i,()=>F.calculate("(a+b)*2-a",{a,b})===(a+b)*2-a);}
 return rows;
}
const r=testsRound(require("../src/core/core.js"),require("../src/core/debugger.js"),require("../src/core/formula.js"));const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
