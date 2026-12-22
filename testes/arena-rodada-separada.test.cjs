"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path"),os=require("node:os"),{EventEmitter}=require("node:events");
const R=require("../src/arena.cjs");
(async()=>{
 const fake=fs.mkdtempSync(p.join(os.tmpdir(),"rip-arena-fixture-")),game=p.join(fake,"DungeonTycoon.exe");
 const dll=p.join(fake,"BepInEx","plugins","RipMod","RipMod.dungeon-tycoon-caveira-as.dll"),old=p.join(fake,"RIP_arena");
 fs.mkdirSync(p.dirname(dll),{recursive:true});fs.mkdirSync(old);
 fs.writeFileSync(game,"not an executable; test never spawns the target");fs.writeFileSync(dll,"dummy");
 fs.writeFileSync(p.join(old,"baseline.txt"),"history");
 const spawnFn=(exe,args,config)=>{
  A.equal(exe,game);A.equal(config.cwd,fake);A(args.includes("-batchmode"));A(args.includes("-logFile"));
  const out=args[args.indexOf("-ripArena")+1];A.equal(p.dirname(out),fake);A.match(p.basename(out),/^RIP_arena_rodada_/);
  const event=new EventEmitter();event.pid=1234567;
  setTimeout(()=>{fs.writeFileSync(p.join(out,"arena-relatorio.json"),JSON.stringify({fim:true,etapa:"fim",provas:[{nome:"fixture",ok:true}],erros:[],fotos:[]}));event.emit("exit",0);},10);
  return event;
 };
 const opt={clone:fake,exe:game,dll,spawnFn,rodadaSeparada:true,limite:4500};
 const one=await R.rodarArena(opt),two=await R.rodarArena(opt);A(one.ok&&two.ok);A.notEqual(one.pasta,two.pasta);
 A.equal(fs.readFileSync(p.join(old,"baseline.txt"),"utf8"),"history");
 A.equal(JSON.parse(fs.readFileSync(p.join(one.pasta,"selo.json"),"utf8")).ok,true);
 const wrong=p.join(fake,"not-dungeon.exe");fs.writeFileSync(wrong,"fixture");
 await A.rejects(()=>R.rodarArena({...opt,exe:wrong,spawnFn:()=>{throw Error("never")}}),/fora da copia/);
 console.log(JSON.stringify({legadoPreservado:true,seloDaRodada:true,duasPastasUnicas:true,executavelDistintoRecusado:true,simulacaoSemExecutarJogo:true}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
