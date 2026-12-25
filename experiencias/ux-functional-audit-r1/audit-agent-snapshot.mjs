
import fs from 'node:fs';import {auditarR2} from './src/core/ux-audit-r2/audit-r2.mjs';
const source=process.argv[2],dest=process.argv[3],raw=JSON.parse(fs.readFileSync(source,'utf8')),results=[];
for(const v of raw.views){const nodes=v.dom.nodes||[],ctr=nodes.filter(n=>['BUTTON','INPUT','SELECT','A'].includes(n.tag)&&n.visible).map((n,i)=>({id:n.id||'node-'+i,role:n.role||n.tag.toLowerCase(),interactive:true,visible:true,disabled:n.disabled===true,rect:{x:n.rect.x,y:n.rect.y,w:n.rect.width,h:n.rect.height},name:null,colorSource:'unknown',hasText:false}));
const snapshot={kind:'instrumented',viewport:v.dom.viewport,objective:{task:v.name.startsWith('image')?'imagem':'documento',functionalChecks:[]},observations:[],runtime:{instrumented:false}};
const evidence={kind:'browser-instrumented',dom:{controls:ctr,ariaSnapshot:v.aria,keyboardComplete:false}};
const r=auditarR2(snapshot,evidence);results.push({view:v.name,viewport:v.dom.viewport,findings:r.findings,counts:r.counts,limits:['Trace agregado não contém IDs de seleção ou estado anterior/posterior completo; nenhuma conclusão de seleção oculta.','Sem hit-test, foco, fluxo de scroll, composição de fundo ou log de downloads; abstenção.','Sem bytes/autorizações de arquivo; formato/dimensão/conversão não provados.']});}
const tr=(raw.trace||[]).map(t=>({action:t.action,result:t.result??null,card_count:t.card_count??null,visible:t.visible??null}));
fs.writeFileSync(dest,JSON.stringify({scope:'candidato real extensão 0.7.1 em fixture local sanitizada; auditoria independente após nova categoria ARIA, não alvo antigo',version:raw.version,views:results,reportedTrace:tr},null,2));
console.log(JSON.stringify({views:results.map(v=>({view:v.view,observed:v.findings.filter(f=>f.status==='observado'),abstain:v.counts.nao_verificavel})),trace:tr}));

