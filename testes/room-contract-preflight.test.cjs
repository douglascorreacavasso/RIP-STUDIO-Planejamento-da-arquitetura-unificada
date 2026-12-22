"use strict";
const test=require("node:test"),a=require("node:assert/strict"),c=require("node:crypto"),{audit,types}=require("../src/core/room-contract-preflight.cjs");
function f(){const model={nos:Array.from({length:9},(_,i)=>({nome:"node"+i}))};const body=Buffer.from(JSON.stringify(model));const h="a".repeat(64);const binding={sha256:c.createHash("sha256").update(body).digest("hex"),assemblySha256:h,entities:["room","door","light","chair","chair","chair","chair","solid","food"].map((kind,node)=>({kind,node,id:"o"+node,cells:[[node,0]],evidence:Object.fromEntries(types[kind].map(k=>[k,h]))}))};return {model,body,binding};}
test("preflight never applies",()=>{const{x,...f0}=f();const r=audit(f0.model,f0.body,f0.binding);a.equal(r.readyForNativeQa,true);a.equal(r.applyAllowed,false);});
test("absence of source contract abstains",()=>{const z=f();a.equal(audit(z.model,z.body,null).readyForNativeQa,false);});
test("source revision mismatch",()=>{const z=f();z.binding.sha256="";a.equal(audit(z.model,z.body,z.binding).readyForNativeQa,false);});
test("door passage conflict with solid",()=>{const z=f();z.binding.entities[7].cells=[[1,0]];a.ok(audit(z.model,z.body,z.binding).reasons.some(s=>s.includes("conflito")));});
test("decorative chair cannot count as native",()=>{const z=f();delete z.binding.entities[3].evidence.nativeSeat;a.ok(audit(z.model,z.body,z.binding).reasons.some(s=>s.includes("nativeSeat")));});
test("no silent loss of seat",()=>{const z=f();z.binding.entities.splice(3,1);a.ok(audit(z.model,z.body,z.binding).reasons.some(s=>s.includes("chair: necessita 4")));});