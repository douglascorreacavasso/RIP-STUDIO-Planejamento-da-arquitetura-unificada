function memIO(){let d=null;return {read:()=>d,write:x=>{d=x;}};}
function runTests(){
 const F=require("../src/core/melhorias.js");
 const M=F(memIO());
 const rows=[];const test=(name,fn)=>{try{if(fn()!==true)throw Error("resultado inesperado");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:String(e.message)});}};
 const reject=fn=>{try{fn();return false;}catch{return true;}};
 const BAD="var x=1;\nif(x==1){}\n// TODO arrumar isto depois\nconst zzz='"+"a".repeat(130)+"';\n";
 const FUNCAO_LONGA="function f(){\n"+Array.from({length:45},(_,i)=>"  v"+i+"+=1;").join("\n")+"\n}\n";
 const PROFUNDA="function g(a){\n if(a){\n  if(a>1){\n   if(a>2){\n    if(a>3){\n     if(a>4){\n      if(a>5){\n       return a;\n      }\n     }\n    }\n   }\n  }\n }\n return 0;\n}\n";
 const DUP="const mesmoValorDeTeste=12345;\nconst mesmoValorDeTeste=12345;\nconst mesmoValorDeTeste=12345;\n";
 const LIMPO='"use strict";\nfunction soma(a,b){\n return a + b;\n}\n';
 /* análise */
 test("achado: var",()=>M.analyze(BAD).some(a=>a.regra==="var"&&a.severidade==="media"));
 test("achado: == frouxo",()=>M.analyze(BAD).some(a=>a.regra==="igual-frouxo"));
 test("achado: TODO",()=>M.analyze(BAD).some(a=>a.regra==="pendente"));
 test("achado: linha longa",()=>M.analyze(BAD).some(a=>a.regra==="linha-longa"));
 test("achado: strict ausente",()=>M.analyze("var x=1;\n").some(a=>a.regra==="strict"));
 test("achado: função longa (alta)",()=>{const a=M.analyze(FUNCAO_LONGA);return a.some(x=>x.regra==="funcao-longa"&&x.severidade==="alta"&&x.msg.includes("f "));});
 test("achado: profundidade > 4",()=>{const a=M.analyze(PROFUNDA);return a.some(x=>x.regra==="profundidade"&&x.severidade==="alta");});
 test("achado: duplicação 3x",()=>M.analyze(DUP).some(a=>a.regra==="duplicacao"));
 test("código limpo: zero achados",()=>M.analyze(LIMPO).length===0);
 test("código limpo: nota 100",()=>M.nota(LIMPO)===100);
 test("código ruim: nota abaixo de 100",()=>M.nota(BAD)<100);
 test("analyze rejeita não-texto",()=>reject(()=>M.analyze(42)));
 test("analyze rejeita vazio",()=>reject(()=>M.analyze("   ")));
 test("nota é número",()=>typeof M.nota(BAD)==="number");
 /* sugestões de teste */
 test("sugere casos para function",()=>{const s=M.suggestTests("function soma(a,b){return a+b;}");return s.length===1&&s[0].fn==="soma"&&s[0].casos.length===4;});
 test("sugere casos para arrow const",()=>{const s=M.suggestTests("const dobro=(x)=>x*2;");return s.length===1&&s[0].fn==="dobro";});
 test("sugestões rejeitam vazio",()=>reject(()=>M.suggestTests("")));
 /* estresse */
 test("estresse aprovado com orçamento",()=>{const r=M.stress(()=>{let s=0;for(let i=0;i<50;i++)s+=i;return s;},{repetitions:500,budgetMs:2000});return r.ok===true&&r.runs===500;});
 test("estresse rejeita não-função",()=>reject(()=>M.stress(null)));
 test("estresse rejeita repetição inválida",()=>reject(()=>M.stress(()=>1,{repetitions:0})));
 test("estresse captura erro da função",()=>{const r=M.stress(()=>{throw Error("boom");},{repetitions:10});return r.ok===false&&r.erro.includes("boom");});
 // Exercise the actual stress classifier with a deterministic clock; the previous CPU loop
 // sometimes ran below Date.now's minimum 5ms sample in Windows CI. Real budget smoke remains above.
 const stressClock=(a,b,runs)=>{const original=Date.now;let now=0;try{Date.now=()=>now;return M.stress(i=>{now+=i<Math.ceil(runs/2)?a:b;},{repetitions:runs});}finally{Date.now=original;}};
 test("estresse detecta degradação",()=>{const r=stressClock(1,4,1000);return r.ok===false&&r.degradacao===4&&r.totalMs===2500&&r.runs===1000;});
 test("estresse mantém limite exato 2x",()=>{const r=stressClock(1,2,1000);return r.ok===true&&r.degradacao===2;});
 test("estresse se abstém em amostra inferior a 5 ms",()=>{const r=stressClock(1,4,4);return r.ok===true&&r.degradacao===null&&r.totalMs===10;});
 /* auto-teste */
 test("selfTest aprova lista válida",()=>{const r=M.selfTest([{name:"a",fn:()=>true},{name:"b",fn:()=>1+1===2}]);return r.ok&&r.passou===2&&r.total===2;});
 test("selfTest registra falha",()=>{const r=M.selfTest([{name:"ok",fn:()=>true},{name:"falha",fn:()=>false}]);return !r.ok&&r.falhou===1&&r.falhas[0].name==="falha";});
 test("selfTest captura exceção como falha",()=>{const r=M.selfTest([{name:"x",fn:()=>{throw Error("estourou");}}]);return r.falhou===1&&r.falhas[0].error.includes("estourou");});
 test("selfTest rejeita entrada inválida",()=>reject(()=>M.selfTest([{name:"só nome"}])));
 test("selfTest rejeita lista vazia",()=>reject(()=>M.selfTest([])));
 /* pontos */
 test("fábrica exige adaptador",()=>reject(()=>F(null)));
 test("addPoints acumula e sobe nível",()=>{const r=M.addPoints("primeiro lançamento",250,1700000000000);return r.pontos===250&&r.nivel===3;});
 test("addPoints rejeita qtd inválida",()=>reject(()=>M.addPoints("x",0,1)));
 test("addPoints rejeita motivo vazio",()=>reject(()=>M.addPoints("  ",1,1)));
 test("addPoints rejeita data inválida",()=>reject(()=>M.addPoints("x",1,"ontem")));
 test("estado corrompido cai no vazio",()=>{const M2=F({read:()=>({schema:"x"}),write:()=>{}});return M2.load().pontos===0;});
 test("histórico tem teto de "+M.MAX_HIST,()=>{for(let i=0;i<205;i++)M.addPoints("lançamento "+i,1,1700000000000+i);const st=M.load();return st.historico.length===M.MAX_HIST&&st.pontos===250+205;});
 /* aulas */
 test("lista de aulas tem 4 com pontos",()=>{const a=M.aulas();return a.length===4&&a.every(x=>x.pontos>=40&&x.pontos<=60&&x.passos.length===3);});
 test("completar aula dá pontos",()=>{const antes=M.load().pontos;const r=M.completarAula("guardas",1700001000000);return r.pontos===antes+50;});
 test("aula repetida rejeitada",()=>reject(()=>M.completarAula("guardas",1700002000000)));
 test("aula inexistente rejeitada",()=>reject(()=>M.completarAula("nao-existe",1)));
 test("aulaConcluida reflete estado",()=>M.aulaConcluida("guardas")===true&&M.aulaConcluida("estresse")===false);
 return rows;
}
const results=runTests();for(const r of results)console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.error?": "+r.error:""));if(results.some(r=>!r.ok))process.exitCode=1;else console.log(results.length+" testes aprovados");
