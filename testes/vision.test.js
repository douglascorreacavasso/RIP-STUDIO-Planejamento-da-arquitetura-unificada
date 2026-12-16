function testVision(V){
 const rows=[];const test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};const reject=f=>{try{f();return false;}catch{return true;}};
 const frames=V.sample(),a=frames[0],b=frames[1];
 test("quadros sintéticos",()=>frames.length===4&&a.rgba.length===64*48*4);
 test("identidade",()=>{const d=V.diff(a,a);return d.changedPixels===0&&d.meanAbsoluteError===0&&d.box===null;});
 test("mudança de posição",()=>{const d=V.diff(a,b);return d.changedPixels===192&&d.box.x===6&&d.box.y===14&&d.box.w===20&&d.box.h===12;});
 test("mapa de calor",()=>{const d=V.diff(a,b);return d.heat[(14*64+6)*4]===255&&d.heat[0]===0;});
 test("simetria",()=>V.diff(a,b).meanAbsoluteError===V.diff(b,a).meanAbsoluteError);
 test("limiar alto",()=>V.diff(a,b,255).changedPixels===0);
 test("fração normalizada",()=>V.diff(a,b).changedFraction===192/(64*48));
 test("transparência ignora RGB oculto",()=>{const x={width:8,height:8,rgba:new Uint8Array(256)},y={...x,rgba:new Uint8Array(256)};y.rgba[0]=255;return V.diff(x,y).changedPixels===0;});
 test("dimensão divergente",()=>reject(()=>V.diff(a,{width:8,height:8,rgba:new Uint8Array(256)})));
 test("buffer inválido",()=>reject(()=>V.diff(a,{width:8,height:8,rgba:new Uint8Array(3)})));
 test("limiar inválido",()=>reject(()=>V.diff(a,b,0)));
 test("linha temporal",()=>{const t=V.timeline(frames);return t.length===3&&t[0].from===0&&t[2].to===3&&t.every(x=>x.changedFraction>0);});
 test("ordem temporal inválida",()=>reject(()=>V.timeline([b,a])));
 test("tempo repetido",()=>reject(()=>V.timeline([a,a])));
 test("apenas um quadro",()=>reject(()=>V.timeline([a])));
 test("região do quadro",()=>{const r=V.regions(a).regions[0];return r.x===6/64*100&&r.w===12/64*100&&r.pixels===144;});
 test("amostragem evita extremos",()=>{const t=V.schedule(12,6);return t.join(",")==="1,3,5,7,9,11";});
 test("duração inválida",()=>reject(()=>V.schedule(Infinity,6)));
 test("contagem inválida",()=>reject(()=>V.schedule(12,13)));
 test("entrada preservada",()=>{const s=a.rgba.slice();V.diff(a,b);V.regions(a);return s.every((v,i)=>a.rgba[i]===v);});
 for(let i=0;i<100;i++){const n=8+i%25,w=n,h=n,x=i%n,y=(i*3)%n;test("pixel-"+i,()=>{const a={width:w,height:h,rgba:new Uint8ClampedArray(w*h*4).fill(255)},b={...a,rgba:a.rgba.slice()};b.rgba.set([0,0,0,255],(y*w+x)*4);const d=V.diff(a,b);return d.changedPixels===1&&d.box.x===x&&d.box.y===y&&d.box.w===1&&d.box.h===1;});}
 for(let i=0;i<80;i++)test("amostragem-"+i,()=>{const duration=(i+1)*.37,n=2+i%11,t=V.schedule(duration,n);return t.length===n&&t[0]>0&&t.at(-1)<duration&&t.every((v,j)=>j===0||v>t[j-1]);});
 return rows;
}
const r=testVision(require("../src/core/vision.js"));const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
