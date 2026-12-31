'use strict';
// Only explicit multi-action functional objectives. Documentary language can be secondary; negative/quoted context not enough.
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function classifyCompound(text){
 const n=normalize(text);if(!n||n.length>20000)return false;
 const clauses=n.split(/[.;!?\n]+/).map(x=>x.trim()).filter(Boolean);
 const found=new Set();
 const docs=/^(?:(?:por favor|agora)\s+)*(?:apenas\s+|somente\s+)?(?:document\w*|catalog\w*|inventari\w*|regist\w*|relat\w*|descrev\w*|explique|liste|map\w*|audite|verifi\w*|confira|valid\w*|pesquis\w*|produza\s+(?:um\s+)?relatorio)\b/;
 const negative=/\b(?:nao|nunca|sem|evite|proibid\w*)\s+(?:de\s+)?(?:miner\w*|clon\w*|mescl\w*|integr\w*|incorpor\w*)\b/;
 if(clauses.some(c=>negative.test(c)))return false;
 for(const c of clauses){
  if(docs.test(c)||/^(?:nao|nunca|sem|evite)\b/.test(c)||/^(?:como|por que|qual|quais|se)\b/.test(c))continue;
  const parts=c.split(/\b(?:e|depois|em seguida|tambem)\s+(?=(?:minere|minerar|clone|clonar|mescle|mesclar|integre|integrar|incorpore|incorporar|faca)\b)/);
  for(const part of parts){
   const x=part.trim().replace(/^(?:(?:por favor|agora|entao|eu quero que voce|quero que)\s*[,.:]?\s*)+/,'');
   if(/^(?:minere|miner[ae]r|faca\s+(?:a\s+)?mineracao)\b/.test(x))found.add('mine');
   if(/^(?:(?:clone|clonar)\s+funcionalmente|faca\s+(?:a\s+)?clonagem\s+funcional)\b/.test(x))found.add('clone');
   if(/^(?:mescle|mesclar|integre|integrar|incorpore|incorporar|faca\s+(?:a\s+)?(?:mescla|integracao))\b/.test(x)&&/\b(?:capacidad\w*|funcionalidad\w*|modulos?|motores?|funcoes?|projetos?|codigo|mesas?|recursos?)\b/.test(x))found.add('integrate');
  }
 }
 return ['mine','clone','integrate'].every(k=>found.has(k));
}
module.exports={classifyCompound};