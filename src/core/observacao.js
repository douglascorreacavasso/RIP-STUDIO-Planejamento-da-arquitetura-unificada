"use strict";
/* Ficha de observação (tela 02 do caderno nº 43) — modelo puro com persistência por adaptador. */
function createObservacoes(io){
 const MAX=40;
 const licKeys=["so_estudo","uso_proprio","distribuir"];
 const tipos=["aprendizado","teste"];
 const escalas=["100%","125%","150%"];
 const flags=["pausar_senha","borrar_janelas","descartar_outro_autor"];
 const str=(x,min,max)=>typeof x==="string"&&x.trim().length>=min&&x.length<=max;
 const idOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
 function validateFicha(f){
  if(!f||typeof f!=="object")throw Error("Ficha ausente");
  if(!str(f.programa,1,80))throw Error("Nome do programa inválido");
  if(!str(f.versao,1,40))throw Error("Versão inválida");
  if(!str(f.janela,1,120))throw Error("Janela inválida");
  if(!escalas.includes(f.escala))throw Error("Escala inválida");
  if(!licKeys.includes(f.licenca))throw Error("Licença inválida");
  if(!tipos.includes(f.tipo))throw Error("Tipo de demonstração inválido");
  if(f.objetivo!==undefined&&f.objetivo!==null&&!str(f.objetivo,0,200))throw Error("Objetivo inválido");
  const priv=f.privacidade||{};
  const p={};for(const k of flags)p[k]=priv[k]===true;
  return {programa:f.programa.trim(),versao:f.versao.trim(),janela:f.janela.trim(),escala:f.escala,licenca:f.licenca,tipo:f.tipo,objetivo:f.objetivo?String(f.objetivo).trim():"",privacidade:p};
 }
 function empty(){return {schema:"rip-observacoes/1",entries:[]};}
 function restore(raw){
  if(!raw||raw.schema!=="rip-observacoes/1"||!Array.isArray(raw.entries)||raw.entries.length>MAX)throw Error("Observações inválidas");
  const entries=raw.entries.map(e=>{
   if(!e||!idOk(e.id)||!Number.isSafeInteger(e.createdAt)||e.createdAt<0)throw Error("Observação inválida");
   const f=validateFicha(e);
   const updatedAt=Number.isSafeInteger(e.updatedAt)&&e.updatedAt>=0?e.updatedAt:e.createdAt;
   return {id:e.id,createdAt:e.createdAt,updatedAt,...f};
  });
  if(JSON.stringify(entries).length>500000)throw Error("Observações acima do limite");
  return {schema:"rip-observacoes/1",entries};
 }
 function load(){
  let raw=null;
  try{raw=io.read();}catch(e){raw=null;}
  if(raw===null||raw===undefined)return empty();
  try{return restore(raw);}catch(e){return empty();}
 }
 function save(f,at,id){
  const ficha=validateFicha(f);
  if(!Number.isSafeInteger(at)||at<0)throw Error("Data inválida");
  const s=load();
  const idv=idOk(id)?id:("obs-"+at.toString(36));
  const prior=s.entries.find(e=>e.id===idv);
  if(!prior&&s.entries.length>=MAX)throw Error("Limite de 40 fichas");
  const entry={id:idv,createdAt:prior?prior.createdAt:at,updatedAt:at,...ficha};
  io.write({schema:"rip-observacoes/1",entries:[...s.entries.filter(e=>e.id!==idv),entry]});
  return entry;
 }
 function list(){return load().entries.slice().sort((a,b)=>b.updatedAt-a.updatedAt);}
 function remove(id){
  if(!idOk(id))throw Error("Identificador inválido");
  const s=load();
  if(!s.entries.some(e=>e.id===id))throw Error("Observação não localizada");
  io.write({schema:"rip-observacoes/1",entries:s.entries.filter(e=>e.id!==id)});
 }
 return {validateFicha,save,list,remove,load,licKeys,tipos,escalas,flags};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createObservacoes;else globalThis.RIPObservacoes=createObservacoes;
