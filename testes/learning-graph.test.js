const create=require("../src/core/learning-graph.js");
const G=create(),fail=[];
function ok(name,value){if(!value)fail.push(name);}
let s=G.empty();
s=G.record(s,{kind:"lesson_open",projectId:52,projectLabel:"Studio-Games",courseId:52,courseLabel:"Studio-Games",lesson:1,topic:"arquitetura",source:"README"});
s=G.record(s,{kind:"quiz_answer",projectId:52,courseId:52,lesson:1,topic:"arquitetura",outcome:"correct"});
s=G.record(s,{kind:"editor_open",projectId:52,file:"src/runtime.js",topic:"VS Code"});
s=G.record(s,{kind:"question",projectId:52,courseId:52,topic:"programação",question:"Como funciona o runtime?"});
const m=G.summary(s),g=G.graph(s),round=G.restore(JSON.parse(JSON.stringify(s)));
ok("ativo",m.enabled===true);
ok("nós criados",m.nodes>=5);
ok("relações criadas",m.edges>=3);
ok("eventos criados",m.events===4);
ok("roundtrip",JSON.stringify(round)===JSON.stringify(s));
ok("tipos",Object.keys(m.types).includes("projeto")&&Object.keys(m.types).includes("curso")&&Object.keys(m.types).includes("pergunta"));
ok("grafo exportável",g.schema==="rip-learning-graph-view/1"&&g.vertices.length===m.nodes);
let rejected=false;try{G.restore({...s,nodes:[...s.nodes,{id:"bad id",type:"tema",label:"x"}]});}catch{rejected=true;}ok("validação",rejected);
console.log(JSON.stringify({summary:m,failed:fail},null,2));if(fail.length)process.exitCode=1;
