'use strict'
const fs=require('node:fs'),path=require('node:path'),C=require('../src/core/core.js'),T=require('../src/core/tools.js')
const src=fs.readFileSync(path.resolve(__dirname,'../src/interface/app.js'),'utf8')
function test(flow,C,T){
 const structuredClone=v=>JSON.parse(JSON.stringify(v));const state={graph:{nodes:[],edges:[]},layout:{}},W=elem(),document={createElementNS:()=>elem()},requestAnimationFrame=fn=>fn(),button=(t,fn)=>Object.assign(elem('button',t),{onclick:fn}),field=()=>elem(),status=t=>{throw Error(t)};let seq=0
 function elem(tag,textContent){return {tag,textContent,children:[],style:{},dataset:{},classList:{toggle(){}},setAttribute(){},focus(){},addEventListener(){},cloneNode:()=>elem(),closest(){return null},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0}},append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs}}}
 eval('('+flow+')()')
 const root=W.children[0],[bar,tools,stage]=root.children,world=stage.children[0],tool=k=>tools.children.find(b=>b.dataset.tool===k).onclick(),click=(el,x=0,y=0)=>el.onpointerdown({target:el,button:0,clientX:x,clientY:y,stopPropagation(){},preventDefault(){}}),key=k=>root.onkeydown({target:root,key:k,ctrlKey:true,preventDefault(){}})
 tool('constant');click(stage,90,80);tool('output');click(stage,323,154);tool('wire');click(world.children[1]);click(world.children[2]);if(state.graph.edges.length!==1||state.layout.n1.x!==90)throw Error('connect')
 key('z');if(state.graph.edges.length)throw Error('undo');key('y');if(!state.graph.edges.length)throw Error('redo')
 stage.onwheel({preventDefault(){},deltaY:-120,clientX:0,clientY:0});if(!world.style.transform.includes('scale(1.'))throw Error('zoom')
 tool('select');click(stage,0,0);stage.onpointermove({clientX:700,clientY:500});stage.onlostpointercapture({target:stage});key('c');key('v');if(state.graph.nodes.length!==4||state.graph.edges.length!==2)throw Error('copy')
 if(T.layout(state.graph,{n1:{x:-10,y:-10}}).n1.x!==-10)throw Error('negative')
 return C.execute(state.graph)
}
console.log(test(src.slice(src.indexOf('function flowCanvas()'),src.indexOf('function detectVisual()',src.indexOf('function flowCanvas()'))),C,T))