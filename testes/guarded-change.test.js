function testGuard(G,P,Q,H,C){
 const rows=[],test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=f=>{try{f();return false;}catch{return true;}};
 const g=P.sample(),p=C.project({schema:"rip-project/1",graph:g,cells:[{x:0,y:0,w:10,h:10,text:"privado",color:"#123456"}],code:"const segredo = 1;"}),s=Q.sample(),h=H.empty(),m=P.empty(),r=G.inspect(p,s);
 test("poda verificada com duas regressões",()=>r.status==="verified"&&r.before.passed===2&&r.after.passed===2&&r.nodesBefore===7&&r.nodesAfter===4);
 test("aplicação com checkpoint",()=>{const a=G.apply(p,s,r,h,m,1);return a.project.graph.nodes.length===4&&a.history.items[0].project.graph.nodes.length===7&&a.memory.records[0].decision==="aplicado";});
 test("preserva código e células",()=>{const a=G.apply(p,s,r,h,m,1);return a.project.code===p.code&&JSON.stringify(a.project.cells)===JSON.stringify(p.cells);});
 test("não altera argumentos",()=>{const before=JSON.stringify({p,s,h,m});G.apply(p,s,r,h,m,1);return before===JSON.stringify({p,s,h,m});});
 test("bloqueia expectativa errada",()=>G.inspect(p,{...s,cases:[{id:"wrong",inputs:{},expected:{o:7}}]}).status==="blocked");
 test("bloqueia remoção de constante usada por suíte",()=>{const q={...s,cases:[{id:"unused",inputs:{unused:8},expected:{o:6}}]};const x=G.inspect(p,q);return x.before.passed===1&&x.after.errors===1&&x.status==="blocked";});
 test("bloqueia fluxo alterado",()=>reject(()=>G.apply({...p,code:"novo"},s,r,h,m,1)));
 test("bloqueia suíte alterada",()=>reject(()=>G.apply(p,{...s,name:"novo"},r,h,m,1)));
 test("não confia em status adulterado",()=>{const q={...s,cases:[{id:"wrong",inputs:{},expected:{o:7}}]},x=G.inspect(p,q);return reject(()=>G.apply(p,q,{...x,status:"verified"},h,m,1));});
 test("relatório não expõe assinaturas",()=>!JSON.stringify(G.publicReport(r)).includes("segredo")&&!JSON.stringify(G.publicReport(r)).includes("projectSignature"));
 test("sem poda não aprovável",()=>G.inspect({...p,graph:P.apply(g,P.plan(g))},s).status==="blocked");
 test("checkpoint cheio bloqueia sem efeito",()=>{let hh=h;for(let i=0;i<12;i++)hh=H.save(hh,p,"p",i);return reject(()=>G.apply(p,s,r,hh,m,20))&&hh.items.length===12;});
 test("rollback recupera original",()=>{const a=G.apply(p,s,r,h,m,1);return JSON.stringify(H.recover(a.history,1,a.project,2).project)===JSON.stringify(p);});
 for(let i=0;i<40;i++)test("variação-"+i,()=>{const x={...p,graph:P.sample()};x.graph.nodes[0].value=i-20;const q={...s,cases:[{id:"v",inputs:{},expected:{o:(i-20)*3}}]};return G.inspect(x,q).status==="verified";});
 return rows;
}
const r=testGuard(require("../src/core/guarded-change.js"),require("../src/core/companion.js"),require("../src/core/qa.js"),require("../src/core/history.js"),require("../src/core/core.js"));const failed=r.filter(t=>!t.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
