"use strict";
function createVault(io,crypto){
 const validId=id=>typeof id==="string"&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id)&&!["constructor","prototype"].includes(id);
 const validDate=t=>Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000;
 const validCipher=s=>typeof s==="string"&&s.length>=4&&s.length<=40000&&/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s);
 const empty=()=>({schema:"rip-vault/1",entries:[]});
 function validate(raw){
  if(!raw||raw.schema!=="rip-vault/1"||!Array.isArray(raw.entries)||raw.entries.length>40)throw Error("Cofre inválido");
  const ids=new Set();
  const entries=raw.entries.map(e=>{if(!e||!validId(e.id)||ids.has(e.id)||!validDate(e.updatedAt)||!validCipher(e.cipher))throw Error("Registro do cofre inválido");ids.add(e.id);return {id:e.id,updatedAt:e.updatedAt,cipher:e.cipher};});
  const out={schema:"rip-vault/1",entries};if(JSON.stringify(out).length>1000000)throw Error("Limite do cofre");return out;
 }
 function available(){try{return crypto.available()===true;}catch{return false;}}
 function requireCrypto(){if(!available())throw Error("Criptografia segura do sistema indisponível; nenhuma chave será gravada ou lida");}
 function load(){const raw=io.read();return raw===null?empty():validate(raw);}
 function metadata(){return {available:available(),entries:load().entries.map(({id,updatedAt})=>({id,updatedAt}))};}
 function save(id,secret,at,replace=false){
  if(!validId(id)||typeof secret!=="string"||!secret.trim()||secret.length>4000||!validDate(at)||typeof replace!=="boolean")throw Error("Identificador ou credencial inválidos");
  requireCrypto();const s=load(),prior=s.entries.find(e=>e.id===id);
  if(prior&&!replace)throw Error("Identificador existente; autorize substituição");
  if(!prior&&s.entries.length>=40)throw Error("Limite de 40 credenciais");
  let cipher;try{cipher=crypto.encrypt(secret);if(!validCipher(cipher)||crypto.decrypt(cipher)!==secret)throw Error("falha");}catch{throw Error("Falha na proteção da credencial");}
  const next=validate({schema:s.schema,entries:[...s.entries.filter(e=>e.id!==id),{id,updatedAt:at,cipher}]});
  io.write(next);return metadata();
 }
 function remove(id){if(!validId(id))throw Error("Identificador inválido");const s=load();if(!s.entries.some(e=>e.id===id))throw Error("Credencial não localizada");io.write(validate({...s,entries:s.entries.filter(e=>e.id!==id)}));return metadata();}
 // Only future trusted main-process adapters may call readSecret. No renderer IPC.
 function readSecret(id){if(!validId(id))throw Error("Identificador inválido");requireCrypto();const e=load().entries.find(e=>e.id===id);if(!e)throw Error("Credencial não localizada");try{const secret=crypto.decrypt(e.cipher);if(typeof secret!=="string"||!secret.trim()||secret.length>4000)throw Error("inválido");return secret;}catch{throw Error("Não foi possível descriptografar a credencial");}}
 return {metadata,save,remove,readSecret,validate};
}
module.exports=createVault;
