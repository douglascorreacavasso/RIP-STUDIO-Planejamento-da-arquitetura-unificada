"use strict";
const fs=require("node:fs"),p=require("node:path"),c=require("node:crypto");
const KIND="rip-dungeon-candidato/1", LIMIT=512000;
const digest=b=>c.createHash("sha256").update(b).digest("hex");
const WHAT=Object.freeze({
 "cafe-geometria":["paredes nativas","porta normal abaixo do muro","encaixe interno/externo e rejeicao explicada","rotas e quatro assentos sem atravessamento","janela e tochas"],
 "cafe-efeitos":["recuperacao de vida/vitalidade 2x","alimento 5x, comparado ao acampamento"],
 "porta-as":["revestimento nas duas faces da porta normal","nenhum requisito de porta de chefe"],
 "corredores":["especial 50 moedas, sem teto, rota porta a porta","sobreposicao das portas desativa automatismo","cinco conectaveis, sem teleporte, portas externas ajustaveis e nao apagaveis"],
 "corneta":["pixel redonda","200 ou 500 por escolha, herois em tres niveis","estoque e limite alimento 20x, spawn 3x e dois por plataforma","inimigos fortes e rapidos 3x, armadilhas dano virtual 2x","repor originais apos saida"],
 "monstros":["novos monstros 3x; dividir em dois por tres geracoes","XP e ouro crescentes","preservar polvo 5x/tubarao 2x como calibracoes legadas","personagem do espelho mantem dimensoes"]
});
const FILES=new Set(["gerado/Arena.cs","gerado/Modelos.cs","gerado/Plugin.cs","gerado/rip-monstros.json","pedido/mod.json"]);
const manifest=Object.fromEntries(Object.entries(WHAT).map(([id,acceptance])=>[id,{acceptance,state:"pendente"}]));
const allow=/^[a-f0-9]{64}$/;
function pathInside(root,name){
 if(!FILES.has(name))throw Error("Arquivo fora do catalogo de fontes do mod.");
 const dir=p.join(root,p.dirname(name)),raw=p.join(root,name),file=fs.realpathSync(raw);
 if(fs.realpathSync(dir)!==dir||file!==raw||fs.lstatSync(raw).isSymbolicLink())throw Error("Fonte redirecionada.");
 const st=fs.statSync(file);if(!st.isFile()||st.size>LIMIT)throw Error("Fonte fora do limite.");return file;
}
function plan(source,doc){
 if(!doc||doc.schema!==KIND||!Object.hasOwn(WHAT,doc.group)||!Array.isArray(doc.files)||doc.files.length<1||doc.files.length>3)throw Error("Selecione um grupo e ate tres arquivos.");
 const root=fs.realpathSync(source),seen=new Set(),files=[];
 for(const f of doc.files){
  if(!f||seen.has(f.path)||!allow.test(f.before)||typeof f.proposed!=="string")throw Error("Entrada duplicada ou sem hash de origem.");
  seen.add(f.path);const target=pathInside(root,f.path);
  const old=fs.readFileSync(target),next=Buffer.from(f.proposed,"utf8");
  if(!next.length||next.length>LIMIT||next.includes(0)||digest(old)!==f.before||digest(next)===f.before)throw Error("Fonte mudou, conteudo invalido ou sem diferenca.");
  if(f.path.endsWith(".json"))JSON.parse(f.proposed.replace(/^\uFEFF/,""));
  files.push({path:f.path,before:f.before,after:digest(next),bytes:next.length,proposed:f.proposed});
 }
 const signature=digest(JSON.stringify([doc.group,files.map(({path,before,after})=>[path,before,after])]));
 return {root,group:doc.group,files,signature};
}
function summary(x){return {schema:KIND,group:x.group,signature:x.signature,files:x.files.map(({path,before,after,bytes})=>({path,before,after,bytes})),claims:manifest[x.group]};}
function stage(source,doc,parent,reviewed){
 const x=plan(source,doc);
 if(x.signature!==reviewed)throw Error("Confirme primeiro o hash apresentado pelo plano.");
 const home=fs.realpathSync(parent);
 const inside=p.relative(x.root,home);if(!inside||(!inside.startsWith(".."+p.sep)&&inside!==".."))throw Error("A pasta de bancada nao pode ficar no mod de origem.");
 const target=fs.mkdtempSync(p.join(home,"rip-dungeon-plano-"));
 for(const f of x.files){
  const raw=fs.readFileSync(pathInside(x.root,f.path));
  if(digest(raw)!==f.before)throw Error("Fonte mudou durante a preparacao; nao promover.");
  for(const [zone,data] of [["antes",raw],["candidato",Buffer.from(f.proposed,"utf8")]]){
   const dst=p.join(target,zone,f.path);fs.mkdirSync(p.dirname(dst),{recursive:true});fs.writeFileSync(dst,data,{flag:"wx"});
   if(digest(fs.readFileSync(dst))!==(zone==="antes"?f.before:f.after))throw Error("Falha de integridade; nao promover.");
  }
 }
 const r=summary(x);fs.writeFileSync(p.join(target,"manifesto.json"),JSON.stringify(r,null,2),{flag:"wx"});
 return {...r,workspace:p.basename(target),originalUntouched:true,execution:false,status:"candidato_sem_homologacao"};
}
function verify(folder){
 const root=fs.realpathSync(folder),manifestPath=p.join(root,"manifesto.json");
 if(fs.realpathSync(manifestPath)!==manifestPath)throw Error("Manifesto redirecionado.");
 const m=JSON.parse(fs.readFileSync(manifestPath,"utf8"));
 if(m.schema!==KIND||!Object.hasOwn(WHAT,m.group)||!Array.isArray(m.files)||m.files.length<1||m.files.length>3)throw Error("Manifesto invalido.");
 const seen=new Set(),sig=[];
 for(const f of m.files){
  if(!FILES.has(f.path)||seen.has(f.path)||!allow.test(f.before)||!allow.test(f.after))throw Error("Entrada invalida.");
  seen.add(f.path);
  for(const zone of ["antes","candidato"]){
   const zonePath=p.join(root,zone);if(fs.realpathSync(zonePath)!==zonePath)throw Error("Zona redirecionada.");
   const data=fs.readFileSync(pathInside(zonePath,f.path));if(digest(data)!==(zone==="antes"?f.before:f.after))throw Error("Hash divergente.");
  }
  sig.push([f.path,f.before,f.after]);
 }
 if(digest(JSON.stringify([m.group,sig]))!==m.signature)throw Error("Assinatura do manifesto divergente.");
 return {files:seen.size,beforeRestorable:true,candidateVerified:true,execution:false};
}

function compose(source,checkpoint,parent){
 const root=fs.realpathSync(source),delta=fs.realpathSync(checkpoint),out=fs.realpathSync(parent);
 const relative=p.relative(root,out);
 if(!relative||(!p.isAbsolute(relative)&&relative!==".."&&!relative.startsWith(".."+p.sep)))throw Error("Composicao nao pode ficar na fonte original.");
 verify(delta);
 const m=JSON.parse(fs.readFileSync(p.join(delta,"manifesto.json"),"utf8")),paths=new Set(FILES),byPath=new Map(m.files.map(x=>[x.path,x]));
 const staged=new Map();
 // Validate all preimages before allocating the output snapshot.
 for(const name of paths){
  const original=fs.readFileSync(pathInside(root,name)),edit=byPath.get(name);
  if(edit&&digest(original)!==edit.before)throw Error("Checkpoint nao pertence a este pai: "+name);
  const data=edit?fs.readFileSync(pathInside(p.join(delta,"candidato"),name)):original;
  if(edit&&digest(data)!==edit.after)throw Error("Checkpoint alterado: "+name);
  staged.set(name,data);
 }
 const folder=fs.mkdtempSync(p.join(out,"rip-dungeon-fonte-composta-"));
 const files=[];
 for(const [name,data] of staged){
  const target=p.join(folder,name);fs.mkdirSync(p.dirname(target),{recursive:true});fs.writeFileSync(target,data,{flag:"wx"});
  const hash=digest(fs.readFileSync(target));if(hash!==digest(data))throw Error("Copia composta divergente.");
  files.push({path:name,sha256:hash});
 }
 const receipt={schema:"rip-dungeon-composicao/1",grupo:m.group,delta:m.signature,files,workspace:p.basename(folder),semExecucao:true};
 fs.writeFileSync(p.join(folder,"composicao.json"),JSON.stringify(receipt,null,2),{flag:"wx"});
 return receipt;
}

module.exports={KIND,manifest,plan,summary,stage,verify,digest,compose};
