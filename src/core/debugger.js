"use strict";
function createDebugger(C){
 function begin(graph,breakpoints=[]){
  const copy=C.project({schema:"rip-project/1",graph,cells:[],code:""}).graph,info=C.validate(copy);
  if(!Array.isArray(breakpoints)||breakpoints.some(id=>!info.nodes.has(id)))throw Error("Breakpoint inválido");
  const stops=new Set(breakpoints),values=new Map(),trace=[];let cursor=0,error=null;
  function step(){
   if(error||cursor>=info.order.length)return snapshot();
   const id=info.order[cursor],node=info.nodes.get(id);
   try{
    const ports=C.kinds[node.kind],inputs=ports.map((p,i)=>({id:"p"+i,kind:"constant",value:values.get(info.incoming.get(id).get(p))}));
    const value=node.kind==="constant"?node.value:C.execute({nodes:[...inputs,{id:"f",kind:node.kind}],edges:ports.map((p,i)=>({from:"p"+i,to:"f",port:p}))}).trace.at(-1).value;
    values.set(id,value);trace.push({id,kind:node.kind,value});cursor++;
   }catch(e){error={id,message:e.message};}
   return snapshot();
  }
  function snapshot(){return {status:error?"erro":cursor===info.order.length?"concluído":"pausado",next:info.order[cursor]??null,completed:cursor,total:info.order.length,breakpoints:[...stops],trace:trace.map(t=>({...t})),outputs:trace.filter(t=>t.kind==="output").map(t=>({...t})),error:error?{...error}:null};}
  // Continue executes the current node (including a stopped breakpoint) then pauses before the next breakpoint.
  function resume(){if(!error&&cursor<info.order.length){step();while(!error&&cursor<info.order.length&&!stops.has(info.order[cursor]))step();}return snapshot();}
  function restart(){values.clear();trace.length=0;cursor=0;error=null;return snapshot();}
  function setBreakpoints(ids){if(!Array.isArray(ids)||ids.some(id=>!info.nodes.has(id)))throw Error("Breakpoint inválido");stops.clear();ids.forEach(id=>stops.add(id));return snapshot();}
  return {step,resume,restart,snapshot,setBreakpoints};
 }
 return {begin};
}
const RIPDebugger=createDebugger(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPDebugger;else globalThis.RIPDebugger=RIPDebugger;
