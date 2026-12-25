"use strict";
const fs=require("node:fs"),p=require("node:path"),crypto=require("node:crypto");
const RULES=[
["RIP-REG-01","Comparar capacidade e contagens antes/depois"],["RIP-REG-02","Exercitar URL pública, CDN, assinatura e proibição real"],["RIP-REG-03","Medir seleção, fila, sucesso e falha terminal"],["RIP-REG-04","Verificar clique e exceções na interface real"],["RIP-REG-05","Verificar versão de fato carregada"],["RIP-REG-06","Não aprovar sem cenário real e evidência terminal"],["RIP-REG-07","Não substituir prova real por casos sintéticos"]];
function record(root,result,evidence){const folder=p.join(root,"documentos","dossies");fs.mkdirSync(folder,{recursive:true});const f=p.join(folder,"release-r3-grafo.json");let g={schema:"rip-learning-graph/1",version:1,enabled:true,nodes:[],edges:[],events:[]};if(fs.existsSync(f)){g=JSON.parse(fs.readFileSync(f,"utf8"));if(g.schema!=="rip-learning-graph/1")throw Error("Grafo não reconhecido.");}
 const summary={codes:result.codes,releaseReady:result.releaseReady===true,kind:evidence.kind,version:evidence.release?.validation?.expectedVersion||null};
 const id="ev-release-"+crypto.createHash("sha256").update(JSON.stringify(summary)).digest("hex").slice(0,20);
 if(g.events.some(x=>x.id===id))return {duplicate:true,nodes:g.nodes.length,edges:g.edges.length,events:g.events.length};
 if(g.events.length>=500)throw Error("Limite de eventos da experiência; revisar capacidade.");
 const at=Date.now(),up=(nid,type,label)=>{let n=g.nodes.find(x=>x.id===nid);if(n){n.count++;n.last=at;}else g.nodes.push({id:nid,type,label,count:1,last:at});};
 up("projeto:rip-release-audit","projeto","Auditoria de entrega RIP");
 for(const [rid,label] of RULES){const nid="regra:"+rid.toLowerCase();up(nid,"regra",label);let edge=g.edges.find(x=>x.from==="projeto:rip-release-audit"&&x.to===nid);if(edge){edge.count++;edge.last=at;}else g.edges.push({from:"projeto:rip-release-audit",to:nid,type:"aplica-salvaguarda",count:1,last:at});}
 for(const code of result.codes){const nid="falha:"+code.toLowerCase();up(nid,"experiencia",code);let edge=g.edges.find(x=>x.from==="projeto:rip-release-audit"&&x.to===nid);if(edge){edge.count++;edge.last=at;}else g.edges.push({from:"projeto:rip-release-audit",to:nid,type:"observou-ou-absteve",count:1,last:at});}
 g.events.push({id,kind:"evidence",at,nodes:["projeto:rip-release-audit"],outcome:result.releaseReady?"evidencia de entrega completa":"revisar; sem promoção automática",source:"rip:release-gate-r3",summary});const tmp=f+".tmp";fs.writeFileSync(tmp,JSON.stringify(g,null,2));fs.renameSync(tmp,f);
 return {duplicate:false,nodes:g.nodes.length,edges:g.edges.length,events:g.events.length};}
module.exports={record};
