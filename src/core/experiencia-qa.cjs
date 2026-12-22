"use strict";
const fs=require("node:fs"),p=require("node:path"),c=require("node:crypto"),G=require("./learning-graph.js")();
const RULES={
 "envelope-da-medicao":{need:["invalid-baseline","same-instance-comparison"],rule:"verificar-instancia-e-envoltoria",hyp:["coleta inspecionou prefab em vez de instância", "valor inicial zero inviabiliza demonstrar multiplicador"],action:"selecionar instância nativa com linha de base positiva; medir a mesma identidade antes, durante e após; abster sem pré-condição"},
 "precondicao-colecao":{need:["exception","empty-collection"],rule:"consultar-precondicao-da-colecao",hyp:["colecao nao populada na fase atual","captura observada depois de reset"],action:"verificar cardinalidade e prontidao pela API nativa; abster sem dados"},
 "tempo-de-observacao":{need:["cycles","late-sample"],rule:"medir-durante-ciclo",hyp:["estado transitorio terminou antes da amostra"],action:"medir durante transicao, registrar pico e estado apos retorno"},
 "proveniencia-runtime":{need:["expected-artifact","observed-mismatch"],rule:"conferir-artefato-lido",hyp:["arquivo da compilacao nao foi o artefato lido pelo runtime"],action:"comparar hashes e identidade do recurso em uso, nunca substituir automaticamente"},
 "ancora-nativa":{need:["attachment","native-contract"],rule:"inspecionar-ancora-nativa",hyp:["wrapper nao e a transformacao","filtro geometrico excluiu instancia verdadeira"],action:"medir tipo, dimensoes e filhos da ancora antes de decidir"},
 "encaixe-capacidade":{need:["placement","catalogue-evidence"],rule:"consultar-geometria-real",hyp:["molde nominal inexistente","restricao de classe ou ocupacao"],action:"inventariar formas autorizadas e reprovar sobreposicao"},
 "visibilidade":{need:["declared-geometry","visible-proof-failed"],rule:"comparar-renderizacao",hyp:["camada ou material oculta malhas","posicao no mundo ou clipe da camera"],action:"comparar render com e sem geometria e manter falha enquanto invisivel"}
};
const sha=v=>c.createHash("sha256").update(v).digest("hex");
const sig=v=>sha(JSON.stringify(v));
const ID=/^[a-zA-Z0-9._-]{1,55}$/;
function clean(t){if(!ID.test(String(t??"")))throw Error("Chave de escopo invalida.");return t;}
function learn(graph,domain,kind,result,proof){
 const g=G.restore(graph??G.empty()),source="rip:qa:"+sig([domain,kind,result,proof]);
 if(g.events.some(x=>x.source===source))return {graph:g,dedup:true};
 return {graph:G.record(g,{kind:"evidence",projectId:"qa:"+domain,topic:kind,evidence:proof,source,outcome:result}),dedup:false};
}
function consult(graph,{domain,kind,signals}){
 clean(domain);
 const r=Object.hasOwn(RULES,kind)?RULES[kind]:null;
 if(!r||!Array.isArray(signals)||r.need.some(x=>!signals.includes(x)))return {status:"abster",action:"obter prova contratual; nao alterar nem executar",rule:null,prior:0};
 const g=G.restore(graph??G.empty()),target="topic:"+G.hash(kind);
 const hits=g.events.filter(x=>x.source.startsWith("rip:qa:")&&x.nodes.includes(target));
 return {status:"orientar",rule:r.rule,hypotheses:r.hyp,action:r.action,prior:hits.length,
  sameDomain:hits.filter(x=>x.nodes.includes("project:qa:"+domain)).length,scope:"recomendacao; nunca autopromove nem executa"};
}
function readArena(f){
 if(fs.statSync(f).size>750000)throw Error("Relatorio muito grande.");
 const j=JSON.parse(fs.readFileSync(f,"utf8").replace(/^\uFEFF/,""));
 if(j.schema!=="rip-arena/1"||j.fim!==true||!Array.isArray(j.provas)||!j.provas.length||j.provas.length>180||!Number.isFinite(j.segundos)||j.segundos<0||j.provas.some(q=>!q||typeof q.nome!=="string"||typeof q.ok!=="boolean"))throw Error("Sem execucao concluida e prova valida.");
 return j;
}
function metric(a,b){
 const map=new Map((a?.provas||[]).map(x=>[x.nome,x.ok]));
 let common=0,corrected=0,regressions=0,repeated=0;
 for(const v of b.provas)if(map.has(v.nome)){common++;const old=map.get(v.nome);if(!old&&v.ok)corrected++;if(old&&!v.ok)regressions++;if(!old&&!v.ok)repeated++;}
 return {seconds:Math.round(b.segundos*10)/10,total:b.provas.length,accepted:b.provas.filter(x=>x.ok).length,common,corrected,regressions,repeated};
}
function ingest(file,prev,graph,entry){
 const domain=clean(entry.domain),kind=clean(entry.kind);
 if(!Object.hasOwn(RULES,kind)||!["human-code","human-review","none"].includes(entry.intervention)||typeof entry.caseName!=="string"||typeof entry.target!=="boolean")throw Error("Contrato de observacao invalido.");
 const next=readArena(file),old=prev?readArena(prev):null,real=next.provas.find(x=>x.nome===entry.caseName);
 if(!real||real.ok!==entry.target)throw Error("Estado observado diverge da alegacao; nao aprenderei.");
 const m=metric(old,next),prior=consult(graph,{domain,kind,signals:entry.signals});
 if(prior.status==="abster")return {graph:G.restore(graph??G.empty()),audit:{status:"abster",metrics:m,...prior}};
 // Only reduced, verified evidence is fingerprinted or persisted; no raw messages, paths or save metadata.
 const evidence=sig(["rip-arena/1",entry.caseName,real.ok,Math.round(next.segundos*1000),m.total,m.accepted]);
 const result=real.ok?"confirmado":"falha_observada",reg=learn(graph,domain,kind,result,evidence);
 return {graph:reg.graph,audit:{domain,objective:kind,evidence,observed:result,metrics:m,hypotheses:prior.hypotheses,consulted:prior.rule,prior:prior.prior,
  sameDomain:prior.sameDomain,permittedAction:prior.action,intervention:entry.intervention,acceptance:real.ok,lesson:prior.rule,duplicate:reg.dedup,
  execution:"apenas diagnostico; nenhuma correção executada pelo ledger"}};
}
module.exports={RULES,consult,ingest,metric};
