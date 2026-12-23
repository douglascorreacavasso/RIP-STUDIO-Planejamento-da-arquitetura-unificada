const assert=require("node:assert/strict");const R=require("../src/interface/logic-games-core.js");let n=0;function check(name,f){f();n++;console.log("PASS",name)}
for(const l of R.levels){check(l.id+" solução",()=>assert.equal(R.start(l.id,l.solution).run().status,"passed"));check(l.id+" incorreta",()=>assert.notEqual(R.start(l.id,l.mode==="factory"?'sort("B")':l.mode==="farm"?'move("W")':'move("N")').run().status,"passed"));}
check("while infinito aborta",()=>{let s=R.start("a1","while True:\n    n = 1").run();assert.equal(s.status,"error");assert.equal(s.steps,512)});
for(const code of ["eval('1')","window.alert()","import os","fetch(\"https://example.org\")","for i in range(1):\n  move(\"E\")","def __proto__():\n    harvest()","def while():\n    harvest()","else:\n    harvest()","x = 1.3","x = {1:2}","x = 1\n\twater()"]){check("recusa "+code.split("\n")[0],()=>{try{let s=R.start("f1",code).run();assert.notEqual(s.status,"passed")}catch(e){assert.ok(e instanceof Error)}})}
check("range limitado",()=>assert.equal(R.start("f1","for i in range(999):\n    harvest()").run().status,"error"));
check("recursão limitada",()=>assert.equal(R.start("f1","def f():\n    f()\nf()").run().status,"error"));
check("conceito obrigatório",()=>assert.equal(R.start("m3",'move("E")\nmove("E")\nmove("E")\nmove("E")').run().status,"failed"));
check("troca de modo",()=>assert.equal(R.start("a1","harvest()").run().status,"error"));
check("sem progresso automático",()=>{const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};let p=R.progress(storage);assert.equal(p.count("farm"),0);p.mark("f1");assert.equal(R.progress(storage).get("f1"),true);assert.equal(R.progress(storage).count("maze"),0);assert.equal(mem.size,1)});
console.log("PASS_TOTAL",n);
