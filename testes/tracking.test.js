function testTracking(TR,V){
 const rows=[],test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=f=>{try{f();return false;}catch{return true;}};
 const box=(x,y,color="#2090d0",w=10,h=10)=>({x,y,w,h,color});
 const a=box(10,10),b=box(20,10);
 test("associação próxima",()=>TR.associate([a],[b]).matches.length===1);
 test("distância impede associação",()=>TR.associate([a],[box(90,90)]).matches.length===0);
 test("cor impede associação",()=>TR.associate([a],[box(10,10,"#ff0000")]).matches.length===0);
 test("tamanho impede associação",()=>TR.associate([a],[box(10,10,a.color,2,2)]).matches.length===0);
 test("empate ambíguo não força identidade",()=>TR.associate([a],[box(5,10),box(15,10)]).matches.length===0);
 test("um para um",()=>{const r=TR.associate([a,box(80,80)],[b,box(75,80)]);return r.matches.length===2&&new Set(r.matches.map(m=>m.to)).size===2;});
 test("sem regiões",()=>TR.associate([],[]).matches.length===0);
 test("surgimento",()=>TR.associate([],[a]).unmatchedB[0]===0);
 test("desaparecimento",()=>TR.associate([a],[]).unmatchedA[0]===0);
 test("posição inválida",()=>reject(()=>TR.associate([box(95,95)],[a])));
 test("limiar inválido",()=>reject(()=>TR.associate([a],[b],{maxDistance:0})));
 test("demonstração de movimento",()=>{const r=TR.track(V.sample());return r.tracks.length===1&&r.tracks[0].observations.length===4&&r.transitions.every(t=>t.events[0].dx===12.5);});
 test("ordem inválida",()=>reject(()=>TR.track(V.sample().reverse())));
 test("quadro único",()=>reject(()=>TR.track(V.sample().slice(0,1))));
 test("sem alteração de pixels",()=>{const f=V.sample(),before=f.map(x=>Array.from(x.rgba));TR.track(f);return f.every((x,i)=>x.rgba.every((v,j)=>v===before[i][j]));});
 test("oclusão não reidentifica",()=>{const f=V.sample(),blank={...f[1],rgba:new Uint8ClampedArray(f[1].rgba.length).fill(255)};const r=TR.track([f[0],blank,f[2]]);return r.tracks.length===2&&r.transitions[0].events[0].event==="sem-correspondência";});
 for(let i=0;i<40;i++)test("deslocamento-"+i,()=>{const x=box(i,10),y=box(i+5,10);return TR.associate([x],[y]).matches.length===1;});
 return rows;
}
const r=testTracking(require("../src/core/tracking.js"),require("../src/core/vision.js"));const failed=r.filter(t=>!t.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
