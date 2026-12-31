'use strict'
const assert=require('node:assert/strict'),Nav=require('../src/interface/rip3d/npc_navigation.js'),C=require('../src/interface/rip3d/solid_contact.js'),W=require('../src/interface/rip3d/world3d_core.js')
let n=0
const check=(name,fn)=>{fn();console.log('PASS '+(++n)+' '+name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7)
const cube=(x,y,z)=>({min:[x,y,z],max:[x+1,y+1,z+1]})
check('navigation avoids walls',()=>{const q=Nav.path(['...','.#.','...'],{x:0,y:1},{x:2,y:1});assert.equal(q.length,5);assert.ok(q.every(p=>!(p.x===1&&p.y===1)))})
check('blocked endpoint and unreachable path',()=>{assert.equal(Nav.path(['.#.'],{x:0,y:0},{x:2,y:0}),null);assert.equal(Nav.path(['.#.'],{x:0,y:0},{x:1,y:0}),null)})
check('invalid map rejected',()=>assert.throws(()=>Nav.path(['..','.'],{x:0,y:0},{x:1,y:1})))
check('zero distance path',()=>assert.deepEqual(Nav.path(['..'],{x:1,y:0},{x:1,y:0}),[{x:1,y:0}]))
// Independent dynamic-relaxation distance oracle, not the implementation's BFS.
function reference(g,s,t){let m=g.map(r=>[...r].map(()=>Infinity));if(g[s.y][s.x]==='#'||g[t.y][t.x]==='#')return null;m[s.y][s.x]=0;for(let k=0;k<g.length*g[0].length;k++){let dirty=false;for(let y=0;y<g.length;y++)for(let x=0;x<g[y].length;x++){if(g[y][x]==='#')continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let v=m[y+dy]?.[x+dx];if(v!==undefined&&v+1<m[y][x]){m[y][x]=v+1;dirty=true}}}if(!dirty)break}return Number.isFinite(m[t.y][t.x])?m[t.y][t.x]:null}
let seed=8123
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<128;i++){let g=Array.from({length:5},()=>Array.from({length:7},()=>rand()<.28?'#':'.').join(''));let s={x:0,y:0},t={x:6,y:4};let d=reference(g,s,t),q=Nav.path(g,s,t);check('map oracle '+i,()=>{assert.equal(q===null,d===null);if(q){assert.deepEqual(q[0],s);assert.deepEqual(q.at(-1),t);assert.equal(q.length-1,d);for(let j=1;j<q.length;j++){assert.equal(Math.abs(q[j].x-q[j-1].x)+Math.abs(q[j].y-q[j-1].y),1);assert.equal(g[q[j].y][q[j].x],'.')}}})}
check('touching is not penetration',()=>assert.equal(C.penetration(cube(0,0,0),cube(1,0,0)),false))
check('penetrating boxes rejected by motion',()=>assert.throws(()=>C.move(cube(0,0,0),[cube(.5,0,0)],[1,0,0])))
check('collision time and axis',()=>{let h=C.contact(cube(0,0,0),cube(2,0,0),[2,0,0]);near(h.time,.5);assert.deepEqual(h.axes,[0]);assert.deepEqual(h.normals,[[-1,0,0]])})
check('collision stops before interpenetration',()=>{let h=C.move(cube(0,0,0),[cube(2,0,0)],[2,0,0]);assert.equal(h.blocked,true);near(h.actual[0],1);assert.equal(C.penetration(h.body,cube(2,0,0)),false)})
check('parallel movement unchanged',()=>{let h=C.move(cube(0,0,0),[cube(2,0,0)],[0,2,0]);assert.equal(h.blocked,false);assert.deepEqual(h.actual,[0,2,0])})
check('invalid dimensions rejected',()=>assert.throws(()=>C.validate({min:[0,0,0],max:[0,1,1]})))
check('sensor crossing before endpoint',()=>near(C.sweepOverlap(cube(0,0,0),cube(2,0,0),[3,0,0]),1/3))
check('sensor touch only at endpoint is not trigger',()=>assert.equal(C.sweepOverlap(cube(0,0,0),cube(2,0,0),[1,0,0]),null))
check('camera discrete inverse',()=>{for(let yaw=-4;yaw<8;yaw++)for(const below of [false,true]){const c=W.camera({yaw,below});assert.deepEqual(c.inverse(c.transform([3,2,-1])),[3,2,-1])}})
check('orbit clamp and wrapping',()=>{const o=W.orbit({azimuth:-20,elevation:400,zoom:300});assert.equal(o.azimuth,340);assert.equal(o.elevation,89);assert.equal(o.zoom,8)})
check('continuous camera inverse',()=>{const c=W.camera({mode:'orbit',azimuth:125,elevation:25});c.inverse(c.transform([3,2,-1])).forEach((v,i)=>near(v,[3,2,-1][i]))})
check('face recipe changes specific face only',()=>{const o=W.object('cubo');const q=W.setMaterial(o,'front',{color:'fixture'},x=>x);assert.equal(W.faceRecipe(q,'front').color,'fixture');assert.equal(W.faceRecipe(q,'back'),null);assert.equal(W.faceRecipe(o,'front'),null)})
const world={objetos:[W.object('chao',[0,-.5,0]),W.object('inicio',[0,.5,0]),W.object('moeda',[1,.5,0]),W.object('chegada',[2,.5,0])]}
check('synthetic educational game world audit',()=>assert.equal(W.audit(world).ok,true))
check('duplicate start rejected',()=>assert.equal(W.audit({objetos:[...world.objetos,W.object('inicio',[-1,.5,0])]}).ok,false))
check('without solid rejected',()=>assert.equal(W.audit({objetos:world.objetos.slice(1)}).ok,false))
check('interpenetrating solids rejected',()=>assert.equal(W.audit({objetos:[...world.objetos,W.object('cubo',[0,-.5,0])]}).ok,false))
check('collect coin then goal',()=>{const s=W.create({mundo3d:world,regras:{meta:{tipo:'moedas',n:1},tempo:10}});for(let i=0;i<120&&!s.state.fim;i++)s.step({dir:true});assert.equal(s.state.fim.venceu,true);assert.equal(s.state.moedas,1);assert.equal(s.state.pontos,10)})
check('stationary timer stops gameplay',()=>{const s=W.create({mundo3d:world,regras:{tempo:.05}});for(let i=0;i<10&&!s.state.fim;i++)s.step();assert.equal(s.state.fim.motivo,'tempo');const t=s.state.t;s.step({dir:true});assert.equal(s.state.t,t)})
check('paused game no state progression',()=>{const s=W.create({mundo3d:world});s.state.paused=true;s.step({dir:true});assert.equal(s.state.t,0)})
console.log('TOTAL '+n)

