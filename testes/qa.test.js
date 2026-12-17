function testQA(Q){
 const rows=[],test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=f=>{try{f();return false;}catch{return true;}};
 const g={nodes:[{id:"a",kind:"constant",value:2},{id:"b",kind:"constant",value:3},{id:"m",kind:"multiply"},{id:"o",kind:"output"}],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"}]},p={schema:"rip-project/1",graph:g,cells:[],code:""},s=Q.sample();
 test("suíte roundtrip",()=>JSON.stringify(Q.restore(JSON.parse(JSON.stringify(s))))===JSON.stringify(s));
 test("dois modos passam",()=>{const r=Q.run(g,s);return r.passed===2&&r.cases.every(c=>c.modes.length===2);});
 test("regressão detectada",()=>{const x=JSON.parse(JSON.stringify(g));x.nodes[0].value=3;const r=Q.run(x,s);return r.failed===1&&r.passed===1;});
 test("saída ausente",()=>Q.run(g,{...s,cases:[{id:"x",inputs:{},expected:{missing:6}}]}).failed===1);
 test("saída extra",()=>Q.run(g,{...s,cases:[{id:"x",inputs:{},expected:{o:6,extra:1}}]}).failed===1);
 test("tipo estrito",()=>Q.run(g,{...s,cases:[{id:"x",inputs:{},expected:{o:"6"}}]}).failed===1);
 test("entrada desconhecida",()=>Q.run(g,{...s,cases:[{id:"x",inputs:{missing:1},expected:{o:6}}]}).errors===1);
 test("erro não passa",()=>Q.run(g,{...s,cases:[{id:"x",inputs:{a:"erro"},expected:{o:6}}]}).errors===1);
 test("sem mutação",()=>{const before=JSON.stringify({g,s});Q.run(g,s);return before===JSON.stringify({g,s});});
 test("duplicidade",()=>reject(()=>Q.restore({...s,cases:[s.cases[0],s.cases[0]]})));
 test("expectativa obrigatória",()=>reject(()=>Q.restore({...s,cases:[{id:"x",inputs:{},expected:{}}]})));
 test("valor não finito",()=>reject(()=>Q.restore({...s,cases:[{id:"x",inputs:{a:Infinity},expected:{o:6}}]})));
 test("limite de casos",()=>reject(()=>Q.restore({...s,cases:Array.from({length:101},(_,i)=>({...s.cases[0],id:"x"+i}))})));
 test("sem saídas",()=>reject(()=>Q.run({nodes:[{id:"a",kind:"constant",value:1}],edges:[]},s)));
 test("documentação válida",()=>Q.document(p).summary.validation==="válido"&&Q.document(p).summary.metrics.nodes===4);
 test("diagrama arestas",()=>Q.document(p).mermaid.includes("N1 -->|a| N3")&&Q.document(p).mermaid.includes("N3 -->|a| N4"));
 test("rascunho incompleto documentado",()=>{const d=Q.document({...p,graph:{nodes:g.nodes,edges:g.edges.slice(1)}});return d.summary.missing.length===1&&d.summary.validation!=="válido";});
 test("ciclo documentado",()=>Q.document({...p,graph:{nodes:[{id:"o",kind:"output"}],edges:[{from:"o",to:"o",port:"a"}]}}).summary.validation!=="válido");
 test("sem divulgação de conteúdo",()=>{const x={...p,code:"SEGREDO",cells:[{x:0,y:0,w:10,h:10,text:"SEGREDO",color:"#123456"}],graph:{nodes:[{id:"SEGREDO",kind:"constant",value:"SEGREDO"}],edges:[]}};return !JSON.stringify(Q.document(x)).includes("SEGREDO");});
 test("vazio documentado",()=>Q.document({...p,graph:{nodes:[],edges:[]}}).summary.metrics.nodes===0);
 test("markdown contém diagrama",()=>Q.document(p).markdown.includes("```mermaid")&&Q.document(p).markdown.includes("N4"));
 for(let i=0;i<80;i++)test("regressão-"+i,()=>Q.run(g,{...s,cases:[{id:"x",inputs:{a:i-40,b:3},expected:{o:(i-40)*3}}]}).passed===1);
 return rows;
}
const r=testQA(require("../src/core/qa.js"));const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
