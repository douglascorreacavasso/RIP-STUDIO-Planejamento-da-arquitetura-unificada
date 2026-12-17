"use strict";
function createTabs(){
 const types={js:"javascript",mjs:"javascript",cjs:"javascript",ts:"typescript",json:"json",html:"html",css:"css",py:"python",md:"markdown",txt:"plaintext",xml:"xml",sql:"sql"};
 const empty=()=>({tabs:[],active:null,next:1});
 function open(s,raw){if(s.tabs.length>=12||!raw||typeof raw.name!=="string"||raw.name.length>120||!raw.name.trim()||/[\\/:*?"<>|\x00-\x1f]/.test(raw.name)||typeof raw.text!=="string"||raw.text.length>500000||raw.text.includes("\0")||s.tabs.reduce((n,t)=>n+t.text.length,0)+raw.text.length>2000000)throw Error("Arquivo ou limite de abas inválido");const ext=raw.name.split(".").pop().toLowerCase(),language=types[ext];if(!Object.hasOwn(types,ext)||!language)throw Error("Extensão não suportada");const t={id:s.next,name:raw.name,text:raw.text,language,dirty:false};return {tabs:[...s.tabs,t],active:t.id,next:s.next+1};}
 function select(s,id){if(!s.tabs.some(t=>t.id===id))throw Error("Aba ausente");return {...s,active:id};}
 function edit(s,id,text){if(typeof text!=="string"||text.length>500000||text.includes("\0")||s.tabs.filter(t=>t.id!==id).reduce((n,t)=>n+t.text.length,0)+text.length>2000000)throw Error("Texto acima do limite ou binário");select(s,id);return {...s,tabs:s.tabs.map(t=>t.id===id?{...t,text,dirty:t.dirty||t.text!==text}:t)};}
 function close(s,id,discard=false){const t=s.tabs.find(t=>t.id===id);if(!t||t.dirty&&!discard)throw Error("Aba ausente ou não salva");const tabs=s.tabs.filter(t=>t.id!==id);return {...s,tabs,active:s.active===id?(tabs.at(-1)?.id??null):s.active};}
 return {empty,open,select,edit,close};
}
const RIPTabs=createTabs();if(typeof module!=="undefined"&&module.exports)module.exports=RIPTabs;else globalThis.RIPTabs=RIPTabs;
