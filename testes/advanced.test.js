function runAdvanced(C,A){
 const results=[];const test=(name,fn)=>{try{if(!fn())throw Error("resultado divergente");results.push({name,ok:true});}catch(e){results.push({name,ok:false,error:e.message});}};
 const reject=fn=>{try{fn();return false;}catch{return true;}};
 function branch(flag,denom){return {nodes:[{id:"flag",kind:"constant",value:flag},{id:"safe",kind:"constant",value:42},{id:"num",kind:"constant",value:12},{id:"den",kind:"constant",value:denom},{id:"div",kind:"divide"},{id:"if",kind:"choose"},{id:"o",kind:"output"}],edges:[{from:"num",to:"div",port:"a"},{from:"den",to:"div",port:"b"},{from:"flag",to:"if",port:"a"},{from:"safe",to:"if",port:"b"},{from:"div",to:"if",port:"c"},{from:"if",to:"o",port:"a"}]};}
 test("ramo não escolhido não executa divisão por zero",()=>A.executeDemand(branch(true,0)).outputs[0].value===42);
 test("ramo escolhido falha",()=>reject(()=>A.executeDemand(branch(false,0))));
 test("ramo alternativo válido",()=>A.executeDemand(branch(false,3)).outputs[0].value===4);
 test("trace e decisão",()=>{const r=A.executeDemand(branch(true,0));return r.skipped.includes("div")&&r.decisions[0].port==="b"&&!r.trace.some(x=>x.id==="div");});
 test("compatibilidade modo eager",()=>reject(()=>C.execute(branch(true,0))));
 test("comparação equivalente",()=>A.compareModes(branch(true,3)).equivalent===true);
 test("comparação inconclusiva",()=>A.compareModes(branch(true,0)).equivalent===null);
 test("validação estrutural ramo não usado",()=>{const g=branch(true,0);g.edges.shift();return reject(()=>A.executeDemand(g));});
 test("saída ausente",()=>reject(()=>A.executeDemand({nodes:[],edges:[]})));
 test("condição estrita",()=>reject(()=>A.executeDemand(branch(1,1))));
 test("duas saídas exigem ramo",()=>{const g=branch(true,0);g.nodes.push({id:"second",kind:"output"});g.edges.push({from:"div",to:"second",port:"a"});return reject(()=>A.executeDemand(g));});
 test("grafo de evidência com proveniência",()=>{const g=A.evidenceGraph(branch(true,3)),ids=new Set(g.vertices.map(v=>v.id));return g.edges.every(e=>ids.has(e.from)&&ids.has(e.to))&&g.edges.some(e=>e.type==="supports")&&!JSON.stringify(g).includes("42");});
 test("grafo não declara sucesso para erro",()=>!A.evidenceGraph(branch(true,0)).edges.some(e=>e.type==="supports"));
 function image(w,h,rects){const a=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=rects.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);a.set([...(r?r.color:[240,240,240]),255],(y*w+x)*4);}return a;}
 test("duas regiões sintéticas",()=>{const r=A.detectRegions(100,80,image(100,80,[{x:5,y:10,w:20,h:12,color:[20,50,70]},{x:50,y:40,w:30,h:10,color:[200,20,50]}]));return r.regions.length===2&&r.regions[0].x===50&&r.regions[1].w===20;});
 test("imagem vazia",()=>A.detectRegions(50,50,image(50,50,[])).regions.length===0);
 test("ruído pequeno descartado",()=>A.detectRegions(50,50,image(50,50,[{x:10,y:10,w:1,h:1,color:[0,0,0]}])).regions.length===0);
 test("dimensões inválidas",()=>reject(()=>A.detectRegions(20,20,new Uint8Array(4))));
 test("cor média",()=>A.detectRegions(50,50,image(50,50,[{x:5,y:5,w:10,h:10,color:[12,34,56]}])).regions[0].color==="#0c2238");
 test("mesclagem não duplica célula",()=>{const c={x:5,y:5,w:20,h:20,color:"#123456",text:"manual"};const r=A.mergeRegions([c],[c]);return r.added===0&&r.cells[0].text==="manual";});
 test("mesclagem preserva original",()=>{const a=[];return A.mergeRegions(a,[{x:5,y:5,w:10,h:10,color:"#123456"}]).added===1&&a.length===0;});
 test("classifica pasta",()=>{const r=A.classifyFiles([{path:"src/main.py",size:100},{path:"tests/test.py",size:2},{path:"README.md",size:5},{path:"a.exe",size:8}]);return r.languages.Python===1&&r.categories.tests===1&&r.categories.docs===1&&r.categories.binary===1;});
 test("metadado inválido",()=>reject(()=>A.classifyFiles([{path:"a",size:-1}])));
 for(let i=0;i<200;i++){const f=i%2===0,d=i%19+1;test("ramificação-"+i,()=>{const r=A.executeDemand(branch(f,d));return r.outputs[0].value===(f?42:12/d)&&A.compareModes(branch(f,d)).equivalent===true;});}
 for(let i=0;i<120;i++){const x=3+i%25,y=3+i%19,w=6+i%11,h=6+i%7;test("geometria-"+i,()=>{const r=A.detectRegions(64,64,image(64,64,[{x,y,w,h,color:[30,60,90]}]));return r.regions.length===1&&r.regions[0].x===x/64*100&&r.regions[0].w===w/64*100&&r.regions[0].pixels===w*h;});}
 return results;
}
const results=runAdvanced(require("../src/core/core.js"),require("../src/core/advanced.js"));const failed=results.filter(x=>!x.ok);console.log(JSON.stringify({total:results.length,failed},null,2));if(failed.length)process.exitCode=1;
