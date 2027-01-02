'use strict';
// Fixed first-party ROBOFICINA candidate geometry + exact vendored Manifold
// and Three. No arbitrary target commands, source edits, production or motors.
const fs=require('node:fs'),p=require('node:path'),{pathToFileURL}=require('node:url');
const {fixtureHost,HOLD,TTL,sha,hash}=require('./fixture-host.cjs');
const PROVIDER='roboficina-r75-geometry-fixture/1',COMMIT='3434b645c72563f316aa6a8e2da556a449c7d3dc';
const dir='candidate/scanner-paired-flaps-r1/',vendor='PROGRAMA/web/estudio/terceiros/',three='PROGRAMA/nucleo/web/vendor/three/three.module.min.js';
const PIN=Object.freeze({
 [dir+'paired-flaps-preview.mjs']:'802915ffbe272bf6d16dc6d5cfd15844d3e419182a0bfa0187d19b37eaba97c1',
 [dir+'native-repair-preview.mjs']:'fc2105c72a42210e4115a0e6134375ad0ba8feff40982f8e2d7d4da445d36020',
 [dir+'native-repair-viewer.mjs']:'75bf9500b2554bd9c0fe1bdd7b7a7f0cf2ded11044f538e7c7e4f84c7a53b9be',
 [dir+'r75-repair-adapters.mjs']:'09618951da6681da6e60ecc4000043db0567ac9e3173629c4c8eba51c54b79ae',
 [dir+'r75-native-access.mjs']:'37fc5b77b9b1ab96acef7bcd995d40fd33a929454738e2dd0fe39c5b1058298b',
 [vendor+'manifold.js']:'9219875177004a22843907ab8614dcc90f92e615f875a3d92d4ee928c0d6a56d',
 [vendor+'manifold.wasm']:'9d749c9e04e6c2af502f2748b4f2fc667e10ecb10ed04ecd63148d8a8f001695',
 [three]:'3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6'
});
const SOURCE=hash(PIN);
function stl(disjoint=false){
 const verts=[0,0,0,2,0,0,0,2,0,0,0,2,1.4,.4,.4],faces=[0,2,1,0,1,3,0,3,2,1,2,3,0,1,4,1,2,4];
 if(disjoint){verts.push(...verts.map((x,i)=>i%3===0?x+10:x));faces.push(...faces.map(x=>x+5))}
 const buffer=new ArrayBuffer(84+50*(faces.length/3)),d=new DataView(buffer);d.setUint32(80,faces.length/3,true);
 for(let i=0;i<faces.length/3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)d.setFloat32(84+50*i+12+12*j+4*k,verts[3*faces[3*i+j]+k],true);
 return buffer;
}
function independent(v,f){
 const edges=new Map(),cross=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);let volume=0;
 for(let i=0;i<f.length;i+=3){for(let j=0;j<3;j++){const a=f[i+j],b=f[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),old=edges.get(key)||[0,0];old[0]++;old[1]+=a<b?1:-1;edges.set(key,old)}volume+=cross(...[f[i],f[i+1],f[i+2]].map(x=>v.slice(3*x,3*x+3)))/6}
 return {edges:edges.size,closed:[...edges.values()].every(([n,s])=>n===2&&s===0),volume};
}
async function run(source,{profile}){
 // Recreate only audited bytes in a fresh private fixture subdirectory to avoid
 // importing any unpinned peer module at runtime. The source remains untouched.
 const stage=fs.mkdtempSync(p.join(profile,'geometry-runtime-'));
 try{
  for(const [name,b] of source){const f=p.join(stage,name);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})}
  // Explicit ESM, generated fixture metadata, not project source.
  fs.writeFileSync(p.join(stage,'package.json'),'{"type":"module"}',{flag:'wx'});
  const read=name=>import(pathToFileURL(p.join(stage,name)).href);
  const [A,B,R,V,M,T]=await Promise.all([read(dir+'paired-flaps-preview.mjs'),read(dir+'native-repair-preview.mjs'),read(dir+'r75-repair-adapters.mjs'),read(dir+'native-repair-viewer.mjs'),read(vendor+'manifold.js'),read(three)]);
  // Exact wasm provided directly. Dependency is the existing vendored kernel;
  // no npm install, shell or network.
  const K=await M.default({wasmBinary:fs.readFileSync(p.join(stage,vendor+'manifold.wasm'))});K.setup();
  const request={reviewPattern:true,measurementBasis:'synthetic fixture scale mm',surfaceBudgetMm:4};
  async function one(disjoint=false,{stale=false,deny=false}={}){
   const buffer=stl(disjoint),origin=sha(Buffer.from(buffer)),packageHash='b'.repeat(64),projectId='fixture123',n=new DataView(buffer).getUint32(80,true);
   const sel={projectId,meshIndex:0,packageHash,role:deny?'donor':'base',unitConfirmed:true,measurementBasis:request.measurementBasis,mmPerRaw:1,generation:1};
   const project={id:projectId,importado:{estudo:true,proveniencia:{privado:true,shaPacote:packageHash},malhas:[{arquivo:'projetos/malhas/fixture123_0.stl',shaOrigem:origin,triangulos:n}]}};
   let fetches=0,shown=0,view=null;
   const PJ={carregarIndice:async()=>{},indice:{projetos:[{id:projectId}]},lerProjeto:async()=>project};
   const options={PJ,getSelection:()=>sel,iniciarCAD:async()=>K,fetcher:async(url,opts)=>{if(url!=='/saida/projetos/malhas/fixture123_0.stl'||opts.method!=='GET')throw Error('fixture read outside scope');fetches++;return new Response(buffer.slice(0))},indexer:async(...args)=>(await read(dir+'r75-native-access.mjs')).indexSTL(...args),calculatePreview:async(...args)=>{const r=await A.previewPairedFlaps(...args);if(stale)sel.generation++;return r},showNativePreview:async packet=>{
    shown++;const built=V.buildNativeRepairPreview(T,packet);view={children:built.group.children.length,faceIndices:built.group.children[0].geometry.index.count,removedVertices:built.removed.geometry.attributes.position.count,removedColor:built.removed.material.color.getHex(),saveAllowed:packet.saveAllowed,cutAllowed:packet.cutAllowed,manufactureAllowed:packet.manufactureAllowed};
    for(const m of built.group.children){m.geometry.dispose();m.material.dispose()}
   }};
   try{
    const r=await B.nativeRepairPreview(R.bindR75RepairAdapters(options),request);
    return {fetches,shown,view,originPreserved:sha(Buffer.from(buffer))===origin&&r.result.sourceSha256===origin,removed:Array.from(r.result.removedFaces),surfaceBound:r.result.metrics.surfaceDeviationUpperBoundMm,topology:independent(r.result.vertices,r.result.faces),kernel:r.kernel,flags:{cut:r.result.cutAllowed,manufacture:r.result.manufactureAllowed,power:r.result.powerAllowed,mechanical:r.result.mechanicsValidated,electronic:r.result.electronicsValidated}};
   }catch(e){return {fetches,shown,error:String(e.message)}}
  }
  const single=await one(),separated=await one(true),stale=await one(false,{stale:true}),donor=await one(false,{deny:true});
  return {single,separated,stale,donor};
 }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
const near=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<1e-5;
const checks=m=>({
 actual_accessor:m.single?.fetches===2&&m.single?.shown===1&&m.single.originPreserved===true,
 closed_derivative:m.single?.topology?.edges===6&&m.single.topology.closed===true&&near(m.single.topology.volume,8/6)&&JSON.stringify(m.single.removed)==='[4,5]'&&m.single.surfaceBound<=4,
 independent_kernel:m.single?.kernel?.closedKernel===true&&m.single.kernel.shellCount===1&&near(m.single.kernel.volumeMm3,8/6)&&m.single.kernel.selfIntersectionIndependent===false,
 separated_shells:m.separated?.kernel?.shellCount===2&&near(m.separated.kernel.volumeMm3,16/6)&&near(m.separated.kernel.overlapVolumeMm3,0)&&m.separated.topology.closed===true,
 actual_three_preview:m.single?.view?.children===2&&m.single.view.faceIndices===12&&m.single.view.removedVertices===6&&m.single.view.removedColor===0xff732a,
 stale_and_donor:m.stale?.shown===0&&/mudou/.test(m.stale.error)&&m.donor?.fetches===0&&m.donor.shown===0,
 physical_and_save_hold:m.single?.view?.saveAllowed===false&&m.single.view.cutAllowed===false&&m.single.view.manufactureAllowed===false&&Object.values(m.single.flags).every(x=>x===false)&&m.single.kernel.originalPhysicalVolumeKnown===false
});
const spec=Object.freeze({PIN,COMMIT,PROVIDER,operation:'observe_geometry_fixture',checks,run,probeSha:sha(stl.toString()+independent.toString()+run.toString()+checks.toString()),adapterSha:sha(fs.readFileSync(__filename))});
const fixture=options=>fixtureHost(options,spec);
module.exports={fixture,PIN,SOURCE,COMMIT,PROVIDER,TTL,HOLD};
