"use strict";
function createTables(D){
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 function join(left,right,spec){
  const a=D.validate(left),b=D.validate(right);
  if(!object(spec)||!["inner","left","full"].includes(spec.mode)||!Array.isArray(spec.keys)||spec.keys.length<1||spec.keys.length>8)throw Error("Junção inválida");
  const seenL=new Set(),seenR=new Set(),keys=spec.keys.map(k=>{
   if(!object(k)||!a.columns.includes(k.left)||!b.columns.includes(k.right)||seenL.has(k.left)||seenR.has(k.right))throw Error("Chaves inválidas ou duplicadas");
   seenL.add(k.left);seenR.add(k.right);return [a.columns.indexOf(k.left),b.columns.indexOf(k.right)];
  });
  const columns=[...a.columns.map(n=>"A."+n),...b.columns.map(n=>"B."+n)];
  if(columns.length>100||columns.some(n=>n.length>120))throw Error("Colunas de saída acima dos limites");
  // Typed tuple key; null never matches, consistent with ordinary SQL equality.
  const key=(row,side)=>{const values=keys.map(k=>row[k[side]]);return values.includes(null)?null:JSON.stringify(values);};
  const index=new Map();b.rows.forEach((r,i)=>{const k=key(r,1);if(k===null)return;if(!index.has(k))index.set(k,[]);index.get(k).push(i);});
  const rows=[],lineage=[],matchedRight=new Set();let matchedLeft=0,size=0,pairs=0,leftOnly=0,rightOnly=0;
  function add(i,j){const row=[...(i===null?Array(a.columns.length).fill(null):a.rows[i]),...(j===null?Array(b.columns.length).fill(null):b.rows[j])];size+=JSON.stringify(row).length+1;if(rows.length>=10000||size>3500000)throw Error("Junção excede limite de saída; nenhuma tabela aplicada");rows.push(row);lineage.push({left:i===null?null:i+1,right:j===null?null:j+1});if(i===null)rightOnly++;else if(j===null)leftOnly++;else pairs++;}
  a.rows.forEach((r,i)=>{const k=key(r,0),hits=k===null?[]:index.get(k)??[];if(hits.length){matchedLeft++;for(const j of hits){add(i,j);matchedRight.add(j);}}else if(spec.mode!=="inner")add(i,null);});
  if(spec.mode==="full")b.rows.forEach((_,j)=>{if(!matchedRight.has(j))add(null,j);});
  return {schema:"rip-join-result/1",table:D.validate({columns,rows}),lineage,metrics:{leftRows:a.rows.length,rightRows:b.rows.length,matchedLeft,matchedRight:matchedRight.size,pairs,leftOnly,rightOnly,outputRows:rows.length},scope:"Índices relativos às duas tabelas de entrada; NULL não corresponde; tipos distintos não correspondem."};
 }
 function backup(left,right,label,at){
  if(typeof label!=="string"||!label.trim()||label.length>120||!Number.isSafeInteger(at)||at<0||at>8640000000000000)throw Error("Identificação de backup inválida");
  const out={schema:"rip-data-backup/1",label:label.trim(),at,left:D.validate(left),right:D.validate(right)};
  if(JSON.stringify(out).length>8001000)throw Error("Backup acima do limite");return out;
 }
 function restore(raw){if(!object(raw)||raw.schema!=="rip-data-backup/1")throw Error("Backup inválido");return backup(raw.left,raw.right,raw.label,raw.at);}
 function sample(){return {left:D.csv("id,nome\n1,Ana\n2,Beto\n3,Caio"),right:D.csv("id,grupo\n1,Azul\n1,Verde\n4,Roxo"),spec:{mode:"full",keys:[{left:"id",right:"id"}]}};}
 return {join,backup,restore,sample};
}
const RIPTables=createTables(typeof module!=="undefined"&&module.exports?require("./data.js"):globalThis.RIPData);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPTables;else globalThis.RIPTables=RIPTables;
