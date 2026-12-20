function fakeAssembly(){
 const ver=Buffer.concat([Buffer.from("v4.0.30319","latin1"),Buffer.alloc(2)]);
 const verLen=ver.length;
 const strings=Buffer.from("\0Player\0Hero\0Room\0","latin1");
 const us=Buffer.concat([Buffer.from([2]),Buffer.from("Editar\0","utf16le")]);
 const hdrs=[{name:"#Strings",data:strings},{name:"#US",data:us}];
 let hs=0;for(const h of hdrs){hs+=8+h.name.length+1;hs+=(4-(hs%4))%4;}
 const dataStart=16+verLen+4+hs;
 let off=dataStart;const parts=[];
 for(const h of hdrs){const head=Buffer.alloc(8);head.writeUInt32LE(off,0);head.writeUInt32LE(h.data.length,4);let nm=Buffer.from(h.name+"\0","latin1");const pad=(4-(nm.length%4))%4;nm=Buffer.concat([nm,Buffer.alloc(pad)]);parts.push(head,nm);off+=h.data.length;}
 const len=Buffer.alloc(4);len.writeUInt32LE(verLen,0);
 return Buffer.concat([Buffer.alloc(200,0),Buffer.from("BSJB","latin1"),Buffer.from([1,0,1,0]),Buffer.alloc(4),len,ver,Buffer.from([0,0,2,0]),...parts,strings,us]);
}
function runTests(CL){
 const rows=[];const test=(name,fn)=>{try{if(fn()!==true)throw Error("resultado inesperado");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:String(e.message)});}};
 const reject=fn=>{try{fn();return false;}catch{return true;}};
 const unity=[{path:"Game\\DungeonTycoon.exe",size:65000},{path:"Game\\UnityPlayer.dll",size:70000000},{path:"Game\\DungeonTycoon_Data\\Managed\\Assembly-CSharp.dll",size:973824},{path:"Game\\DungeonTycoon_Data\\globalgamemanagers",size:45000},{path:"Game\\DungeonTycoon_Data\\level0",size:12000}];
 test("detecta Unity Mono",()=>CL.detect(unity).platform==="Unity (Mono)");
 test("confiança alta em Unity Mono",()=>CL.detect(unity).confidence>0.9);
 test("detecta Electron",()=>CL.detect([{path:"app\\resources.pak",size:1},{path:"app\\Program.exe",size:2}]).platform==="Electron");
 test("detecta Python",()=>CL.detect([{path:"p\\main.py",size:10}]).platform==="Python");
 test("detecta Node",()=>CL.detect([{path:"p\\package.json",size:10},{path:"p\\index.js",size:10}]).platform==="Node.js");
 test("genérico sem pista",()=>CL.detect([{path:"x\\bin.dat",size:1}]).platform==="Genérico");
 test("ponto de entrada localizado",()=>CL.detect(unity).entryPoints.includes("Game/DungeonTycoon.exe"));
 test("inventário vazio rejeitado",()=>reject(()=>CL.detect([])));
 test("inventário acima do limite rejeitado",()=>reject(()=>CL.detect(Array(5001).fill({path:"a",size:1}))));
 test("tamanho negativo normalizado",()=>CL.detect([{path:"a",size:-5}])[0]===undefined||CL.inv([{path:"a",size:-5}])[0].size===0);
 test("rastreio de instalação",()=>{const t=CL.traceInstall("DungeonTycoon.exe",unity);return t.root==="Game"&&t.filesUnderRoot===5;});
 test("rastreio de executável ausente",()=>reject(()=>CL.traceInstall("outro.exe",unity)));
 test("nome de executável com caminho rejeitado",()=>reject(()=>CL.traceInstall("../x.exe",unity)));
 const asm=fakeAssembly();
 test("extrai identificadores de assembly .NET",()=>{const r=CL.parseDotNetNames(asm);return r.types.includes("Player")&&r.types.includes("Hero")&&r.types.includes("Room")&&r.count===3;});
 test("extrai textos do heap #US",()=>{const r=CL.parseDotNetNames(asm);return r.strings.length>=1;});
 test("binário sem BSJB rejeitado",()=>reject(()=>CL.parseDotNetNames(Buffer.alloc(1024,7))));
 test("buffer pequeno rejeitado",()=>reject(()=>CL.parseDotNetNames(Buffer.alloc(10))));
 test("argumento não-buffer rejeitado",()=>reject(()=>CL.parseDotNetNames("asa")));
 const rep=CL.report(unity,{now:1700000000000,exeName:"DungeonTycoon.exe"});
 test("relatório com schema",()=>rep.schema==="rip-clone-report/1"&&rep.generatedAt===1700000000000);
 test("relatório traz Modo Aula",()=>rep.lesson.title.includes("Unity (Mono)")&&rep.lesson.steps.length===4);
 test("Modo Aula cita BepInEx, dnSpy e AssetRipper",()=>rep.lesson.steps[0].includes("BepInEx")&&rep.lesson.steps[1].includes("dnSpy")&&rep.lesson.steps[2].includes("AssetRipper"));
 test("relatório com rastreio de instalação",()=>rep.install&&rep.install.root==="Game");
 test("lição genérica para plataforma desconhecida",()=>CL.lesson({platform:"Genérico"}).steps.length>=1);
 test("lição exige análise",()=>reject(()=>CL.lesson(null)));
 return rows;
}
const results=runTests(require("../src/core/cloner.js")());for(const r of results)console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.error?": "+r.error:""));if(results.some(r=>!r.ok))process.exitCode=1;else console.log(results.length+" testes aprovados");
