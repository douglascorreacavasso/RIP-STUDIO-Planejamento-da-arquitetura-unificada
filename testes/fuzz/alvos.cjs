'use strict'
// Alvos que a bancada de estresse (src/bancada/bancada.cjs fuzz) usa para atacar o próprio RIP.
// Uso: node src/bancada/bancada.cjs fuzz testes/fuzz/alvos.cjs grafo.merge --aridade 2 --cenarios 20000
const r=m=>require('../../src/core/'+m+'.js')()
const LG=r('learning-graph'),CL=r('cloner'),GH=r('github'),MU=r('mod-unity'),A=require('../../src/bancada/autocura.cjs')
module.exports={
 grafo:{restore:x=>LG.restore(x),record:(g,e)=>LG.record(LG.restore(g&&typeof g==='object'?g:null),e),merge:(a,b)=>LG.merge(LG.empty(),b),summary:x=>LG.summary(LG.restore(x))},
 clonador:{inv:x=>CL.inv(x),detect:x=>CL.detect(x),parseDotNetNames:x=>CL.parseDotNetNames(x),classifyStrings:x=>CL.classifyStrings(x)},
 github:{plan:x=>GH.plan(x)},
 mod:{gerar:x=>MU.gerar(x)},
 autocura:{classificar:x=>A.classificar(x),extrairCaminho:x=>A.extrairCaminho(x)}
}
