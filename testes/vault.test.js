function testVault(V){
 const rows=[],test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=f=>{try{f();return false;}catch{return true;}};
 function fixture(){let raw=null,enabled=true,failWrite=false,serial=0,lookup=new Map();const clone=x=>JSON.parse(JSON.stringify(x));const io={read:()=>raw===null?null:clone(raw),write:x=>{if(failWrite)throw Error("disco");raw=clone(x);}};const crypto={available:()=>enabled,encrypt:s=>{const c="AAAA"+["AAAA","BBBB","CCCC","DDDD"][serial++%4];lookup.set(c,s);return c;},decrypt:c=>{if(!lookup.has(c))throw Error("chave");return lookup.get(c);}};return {v:V(io,crypto),raw:()=>raw,set:x=>raw=x,disable:()=>enabled=false,fail:()=>failWrite=true,crypto};}
 test("cofre vazio",()=>fixture().v.metadata().entries.length===0);
 test("metadados não retornam cifra nem valor",()=>{const f=fixture(),r=f.v.save("api","segredo-teste",1);return JSON.stringify(r)==='{"available":true,"entries":[{"id":"api","updatedAt":1}]}'&&!JSON.stringify(f.raw()).includes("segredo-teste");});
 test("leitura interna",()=>{const f=fixture();f.v.save("api","valor",1);return f.v.readSecret("api")==="valor";});
 test("substituição explícita",()=>{const f=fixture();f.v.save("api","a",1);return reject(()=>f.v.save("api","b",2))&&f.v.readSecret("api")==="a"&&f.v.save("api","b",2,true).entries[0].updatedAt===2&&f.v.readSecret("api")==="b";});
 test("excluir",()=>{const f=fixture();f.v.save("api","a",1);return f.v.remove("api").entries.length===0&&reject(()=>f.v.readSecret("api"));});
 test("sem criptografia falha fechada",()=>{const f=fixture();f.disable();return reject(()=>f.v.save("api","a",1))&&f.raw()===null&&!f.v.metadata().available;});
 test("leitura bloqueada sem criptografia",()=>{const f=fixture();f.v.save("api","a",1);f.disable();return reject(()=>f.v.readSecret("api"))&&f.v.metadata().entries.length===1;});
 test("falha de disco não substitui",()=>{const f=fixture();f.v.save("api","a",1);f.fail();return reject(()=>f.v.save("api","b",2,true))&&f.v.readSecret("api")==="a";});
 test("corrupção não sobrescreve",()=>{const f=fixture();f.set({schema:"errado"});return reject(()=>f.v.save("api","a",1))&&f.raw().schema==="errado";});
 test("id malformado",()=>reject(()=>fixture().v.save("../x","a",1)));
 test("id reservado",()=>reject(()=>fixture().v.save("constructor","a",1)));
 test("segredo vazio",()=>reject(()=>fixture().v.save("api"," ",1)));
 test("segredo longo",()=>reject(()=>fixture().v.save("api","x".repeat(4001),1)));
 test("data inválida",()=>reject(()=>fixture().v.save("api","a",-1)));
 test("cifra inválida",()=>{const f=fixture();f.crypto.encrypt=()=>"não cifrado";return reject(()=>f.v.save("api","a",1))&&f.raw()===null;});
 test("falha roundtrip",()=>{const f=fixture();f.crypto.decrypt=()=>"outro";return reject(()=>f.v.save("api","a",1))&&f.raw()===null;});
 test("duplicado em disco",()=>{const f=fixture();f.v.save("api","a",1);f.raw().entries.push({...f.raw().entries[0]});return reject(()=>f.v.metadata());});
 test("limite de registros",()=>{const f=fixture();for(let i=0;i<40;i++)f.v.save("a"+i,"x",i);return reject(()=>f.v.save("extra","x",41))&&f.v.metadata().entries.length===40;});
 test("exclusão ausente",()=>reject(()=>fixture().v.remove("api")));
 test("erro criptográfico sanitizado",()=>{const f=fixture();f.crypto.encrypt=()=>{throw Error("segredo");};try{f.v.save("api","segredo",1);return false;}catch(e){return !e.message.includes("segredo");}});
 return rows;
}
const V=require("../src/core/vault.js"),{createFileStore}=require("../src/vault-store.cjs"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const rows=testVault(V),test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"rip-vault-test-"));
try{
 const store=createFileStore(dir),data={schema:"rip-vault/1",entries:[{id:"fixture",updatedAt:1,cipher:"AAAABBBB"}]};
 test("disco ausente",()=>store.read()===null);
 test("disco roundtrip",()=>{store.write(data);return JSON.stringify(store.read())===JSON.stringify(data);});
 test("substituição atômica e sem temporários",()=>{store.write({schema:data.schema,entries:[]});return store.read().entries.length===0&&fs.readdirSync(dir).join(",")==="vault-v1.json";});
 test("arquivo malformado não apagado",()=>{const p=path.join(dir,"vault-v1.json");fs.writeFileSync(p,"{");try{store.read();return false;}catch{return fs.readFileSync(p,"utf8")==="{";}});
}finally{fs.rmSync(dir,{recursive:true,force:true});}
const failed=rows.filter(x=>!x.ok);console.log(JSON.stringify({total:rows.length,failed},null,2));if(failed.length)process.exitCode=1;
