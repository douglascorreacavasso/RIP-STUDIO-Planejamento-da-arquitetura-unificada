"use strict";
const fs=require("node:fs"),p=require("node:path"),os=require("node:os"),A=require("node:assert/strict"),cp=require("node:child_process");
const temp=fs.mkdtempSync(p.join(os.tmpdir(),"rip-regras-fixture-")),file=p.join(temp,"input.json");
function cli(mode,doc){
 fs.writeFileSync(file,JSON.stringify(doc));
 const r=cp.spawnSync(process.execPath,[p.join(__dirname,"..","scripts","dungeon-plano-lab.cjs"),mode,file],{encoding:"utf8",windowsHide:true,timeout:5000});
 if(r.status!==0)throw Error(r.stderr);
 return JSON.parse(r.stdout);
}
const m=cli("provar-novos-monstros",{template:"novo-fixture",xp:10,gold:12});
A.equal(m.stats.defeated,15);A.equal(m.defeats[0].creature.scale,3);
A.deepEqual([0,1,2,3].map(g=>m.defeats.filter(x=>x.creature.stage===g).length),[1,2,4,8]);
A.deepEqual([0,1,2,3].map(g=>new Set(m.defeats.filter(x=>x.creature.stage===g).map(x=>x.children)).values().next().value),[2,2,2,0]);
A(m.duplicate.ignored&&m.duplicate.reward===null);A(m.defeats[14].reward.gold>m.defeats[0].reward.gold);
A(m.defeats[14].reward.xp>m.defeats[0].reward.xp);
A.throws(()=>cli("provar-novos-monstros",{template:"kraken"}),/arquetipo/);
const port=(id,cell,direction)=>({id,cell,direction,external:true,adjustable:true,deletable:false});
const corridors=Array.from({length:6},(_,i)=>({id:"r"+i,special:i===0,price:i===0?50:null,roof:false,linkable:i!==0,ports:[port("a"+i,[3*i,10],2),port("b"+i,[3*i+2,10],0)]}));
const query={corridors,routes:["a0","a1","b0"],links:[["b1","a2"],["a1","a2"],["b0","a1"]]};
let t=cli("provar-corredores",query);
A(t.routes[0].automatic&&t.routes[0].destination==="b0"&&t.routes[0].within==="r0");
A(!t.routes[1].automatic&&t.routes[2].automatic);A.deepEqual(t.links,[true,false,false]);
corridors[2].ports[1].cell=corridors[0].ports[0].cell;
t=cli("provar-corredores",query);A(!t.routes[0].automatic&&t.routes[0].reason==="portas sobrepostas");
corridors[3].roof=true;A.throws(()=>cli("provar-corredores",query),/teto/);
corridors[3].roof=false;corridors[3].ports[0].deletable=true;A.throws(()=>cli("provar-corredores",query),/externa/);
fs.rmSync(file);fs.rmdirSync(temp);
console.log(JSON.stringify({fixtureOnly:true,monster:{stages:[1,2,4,8],startingScale:3,monotonicRewards:true,duplicateIgnored:true,legacyRejected:true},corridors:{special50:true,normalCount:5,adjacent:true,overlapBlocks:true,normalNeverTeleports:true,roofOrRemovableDoorRejected:true},runtime:false}));
