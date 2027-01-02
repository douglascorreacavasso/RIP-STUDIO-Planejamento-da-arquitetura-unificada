'use strict';
// Exact own PLAYER scripts, fixed browser-logic probe; no caller code.
const fs=require('node:fs'),p=require('node:path'),vm=require('node:vm');
const {fixtureHost,HOLD,TTL,sha,hash}=require('./fixture-host.cjs');
const PROVIDER='player-go-r30-logic-fixture/1',COMMIT='8079ac2e925fbc28cc08aa99ea8265165a82ff3f';
const PIN=Object.freeze({
 'PROGRAMA_V1/web/studio-runtime/project_socket.js':'dea48b420463bc468e0f9092429cad86d92e9a043131775986c5b7b1e5e3ca8c',
 'PROGRAMA_V1/web/studio-runtime/geometry.js':'2194e4c6ccfc571ab87b68a27d2c2295547fcbd09cd91849b7e1ed28f75f281c',
 'PROGRAMA_V1/web/studio-runtime/rig.js':'6976868220d671b1999914ab7bb5d34191bf4397e5c5e1d1ca1fd580bdcb4fb4',
 'PROGRAMA_V1/web/studio-runtime/solidity.js':'9456d37baa9747b52aac0c52ce8c0075f42fe827fac33eddaff67573c1dcded6',
 'PROGRAMA_V1/web/studio-runtime/navigation.js':'0fc47ba65b898f4b48238631d93a48430154c173ee49efb09dfbce7e4f40cee6',
 'PROGRAMA_V1/web/studio-runtime/runtime.js':'be3231a2733685c954dac1eddf5756441b337d24457cb824477840628ef58006',
 'PROGRAMA_V1/web/studio-runtime/workspace.js':'7a8863c37c2346878e17232caac69f3838877f397891233cffb876dba2ab3477',
 'PROGRAMA_V1/web/studio-runtime/minigames.js':'a26d830687fb8355ce0394795bcc6197a726a188dbe279da47ef52d4767a1aaf',
 'PROGRAMA_V1/web/studio-runtime/game.js':'241f1065653ee512e991cdfa3bf92e7b1c5bbf245be4ffe1ee9aec2a0293db94',
 'PROGRAMA_V1/web/engines/atlas_go_r30.js':'39be912095b7247abec14ae786e4bf5de21d0babf421dea8855eb7a13910dcde'
});
const SOURCE=hash(PIN);
const PROBE=`
(()=>{const A=globalThis.PlayerGoR30;
 const actions=(g,a)=>a.map(x=>g.act(x));const idem=g=>JSON.stringify(A.create(g.view().id,g.save()).view())===JSON.stringify(g.view());
 const go=A.create('pedras'),initial=go.view().board.length;
 const accepted=actions(go,['p:0,1','p:1,1','p:1,0','p:10,10','p:2,1','p:10,11','p:1,2']);
 const cap=go.view(),before=JSON.stringify(go.save()),duplicate=go.act('p:0,1'),invalid=go.act('p:19,0'),unchanged=before===JSON.stringify(go.save());
 go.act('pass');const firstPass=go.view().status;go.act('pass');const done=go.view();
 let replayRejected=false;try{A.create('pedras',{schema:'player.go.r30/1',id:'pedras',actions:['invalid']})}catch{replayRejected=true}
 const garden=A.create('jardim'),interior=garden.act('p:3,3');actions(garden,['p:4,2','p:6,4','p:2,5']);const gardenDone=garden.view();
 const gardenLoss=A.create('jardim');actions(gardenLoss,['p:0,1','p:0,2','p:0,3']);
 const bridge=A.create('pontes'),rock=bridge.act('p:3,3');actions(bridge,['p:1,3','p:2,3','p:2,2','p:3,2','p:4,2','p:4,3','p:5,3']);const bridgeDone=bridge.view();
 let board=Array(25).fill(0);for(const i of [1,5,7])board[i]=1;for(const i of [6,10,12,16])board[i]=2;
 let hist=new Set([A.key(board)]),r=A.place(board,5,11,1,hist);hist.add(A.key(r.board));const ko=A.place(r.board,5,6,2,hist).ok;
 return JSON.stringify({initial,accepted:accepted.filter(Boolean).length,removed:cap.captures[0],centerEmpty:cap.board[20]===0,duplicate,invalid,unchanged,firstPass,final:done.status,winner:done.winner,replayRejected,replayAll:[go,garden,bridge].every(idem),nativeTime:done.nativeTime,gardenSize:gardenDone.n,interior,gardenStatus:gardenDone.status,territory:gardenDone.area.territory[0],gardenLoss:gardenLoss.view().status,bridgeSize:bridgeDone.n,rock,bridgeStatus:bridgeDone.status,energy:bridgeDone.energy,ko});
})()
`;
const checks=m=>({
 board_and_capture:m.initial===361&&m.accepted===7&&m.removed===1&&m.centerEmpty===true,
 invalid_no_mutation:m.duplicate===false&&m.invalid===false&&m.unchanged===true,
 end_and_runtime:m.firstPass==='playing'&&m.final==='complete'&&m.winner===2&&Number.isFinite(m.nativeTime)&&m.nativeTime>0,
 replay:m.replayRejected===true&&m.replayAll===true,
 territory:m.gardenSize===9&&m.interior===false&&m.gardenStatus==='won'&&m.territory===9&&m.gardenLoss==='lost',
 path_energy:m.bridgeSize===7&&m.rock===false&&m.bridgeStatus==='won'&&m.energy===1,
 superko:m.ko===false
});

function run(source){
 const context=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
 for(const [name,b] of source)new vm.Script(b.toString('utf8'),{filename:p.basename(name)}).runInContext(context,{timeout:1500});
 return JSON.parse(new vm.Script(PROBE,{filename:'fixed-go-probe.js'}).runInContext(context,{timeout:5000}));
}
const spec=Object.freeze({PIN,COMMIT,PROVIDER,operation:'observe_logic_fixture',checks,run,probeSha:sha(PROBE),adapterSha:sha(fs.readFileSync(__filename))});
const fixture=options=>fixtureHost(options,spec);
module.exports={fixture,PIN,SOURCE,COMMIT,PROVIDER,TTL,HOLD};
