"use strict";
function createData(){
 const MAXROWS=10000,MAXCOLS=100,MAXTEXT=2000000,MAXCELL=10000;
 const scalar=v=>v===null||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v)||typeof v==="string"&&v.length<=MAXCELL;
 function validate(raw){
  if(!raw||!Array.isArray(raw.columns)||raw.columns.length<1||raw.columns.length>MAXCOLS||!Array.isArray(raw.rows)||raw.rows.length>MAXROWS)throw Error("Tabela inválida ou acima dos limites");
  const columns=raw.columns.map(c=>{if(typeof c!=="string"||!c.trim()||c.length>120)throw Error("Nome de coluna inválido");return c;});
  if(new Set(columns).size!==columns.length)throw Error("Colunas duplicadas");
  const rows=raw.rows.map(r=>{if(!Array.isArray(r)||r.length!==columns.length||!r.every(scalar))throw Error("Linha incompatível ou célula inválida");return [...r];});
  const table={schema:"rip-table/1",columns,rows};if(JSON.stringify(table).length>MAXTEXT*2)throw Error("Tabela acima do limite serializado");return table;
 }
 function csv(text,delimiter=","){
  if(typeof text!=="string"||text.length>MAXTEXT||![",",";","\t"].includes(delimiter))throw Error("CSV ou separador inválido");
  text=text.replace(/^\uFEFF/,"");let row=[],field="",mode=0;const rows=[];
  function endField(){if(field.length>MAXCELL)throw Error("Campo longo");row.push(field);if(row.length>MAXCOLS)throw Error("Colunas demais");field="";mode=0;}
  function endRow(){endField();rows.push(row);row=[];if(rows.length>MAXROWS+1)throw Error("Linhas demais");}
  for(let i=0;i<text.length;i++){
   const c=text[i];if(mode===2){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else mode=3;}else field+=c;}
   else if(c===delimiter)endField();
   else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;endRow();}
   else if(mode===3)throw Error("Caractere após aspas de fechamento");
   else if(c==='"'){if(mode!==0)throw Error("Aspas fora de posição");mode=2;}
   else{field+=c;mode=1;}
   if(field.length>MAXCELL)throw Error("Campo longo");
  }
  if(mode===2)throw Error("Aspas não fechadas");
  if(row.length||field.length||mode!==0)endRow();
  if(!rows.length)throw Error("CSV vazio");
  return validate({columns:rows.shift(),rows});
 }
 function fromJSON(text){if(typeof text!=="string"||text.length>MAXTEXT*2)throw Error("JSON grande");const x=JSON.parse(text);if(x?.schema!=="rip-table/1")throw Error("Use rip-table/1");return validate(x);}
 function index(t,col){const i=t.columns.indexOf(col);if(i<0)throw Error("Coluna não encontrada");return i;}
 const number=v=>{if(typeof v==="number")return v;if(typeof v!=="string"||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(v.trim()))throw Error("Valor não numérico");const n=Number(v);if(!Number.isFinite(n))throw Error("Valor não finito");return n;};
 function filter(raw,col,op,value){const t=validate(raw),i=index(t,col);if(!["equals","contains","greater","less","empty"].includes(op)||!scalar(value))throw Error("Filtro inválido");let bound;if(["greater","less"].includes(op))bound=number(value);return {...t,rows:t.rows.filter(r=>{const v=r[i];if(op==="empty")return v===null||v==="";if(op==="equals")return v===value;if(op==="contains")return typeof v==="string"&&v.includes(String(value));try{return op==="greater"?number(v)>bound:number(v)<bound;}catch{return false;}})};}
 function sort(raw,col,mode="text",descending=false){const t=validate(raw),i=index(t,col);if(!["text","number"].includes(mode)||typeof descending!=="boolean")throw Error("Ordenação inválida");const key=v=>mode==="number"?number(v):String(v??"");const rows=t.rows.map((r,j)=>({r,j,k:key(r[i])}));rows.sort((a,b)=>(a.k<b.k?-1:a.k>b.k?1:0)*(descending?-1:1)||a.j-b.j);return {...t,rows:rows.map(x=>x.r)};}
 function select(raw,columns){const t=validate(raw);if(!Array.isArray(columns)||!columns.length||new Set(columns).size!==columns.length)throw Error("Seleção inválida");const ids=columns.map(c=>index(t,c));return validate({columns,rows:t.rows.map(r=>ids.map(i=>r[i]))});}
 function stats(raw,col){const t=validate(raw),i=index(t,col),xs=[];let ignored=0;for(const r of t.rows){try{xs.push(number(r[i]));}catch{ignored++;}}if(!xs.length)return {count:0,ignored,sum:null,mean:null,min:null,max:null,median:null,populationVariance:null};let sum=0,mean=0,m2=0;for(const [j,x] of xs.entries()){sum+=x;const delta=x-mean;mean+=delta/(j+1);m2+=delta*(x-mean);}xs.sort((a,b)=>a-b);const mid=Math.floor(xs.length/2),median=xs.length%2?xs[mid]:xs[mid-1]/2+xs[mid]/2;const result={count:xs.length,ignored,sum,mean,min:xs[0],max:xs.at(-1),median,populationVariance:m2/xs.length};if(Object.values(result).some(x=>!Number.isFinite(x)))throw Error("Estatística excede faixa numérica");return result;}
 function exportCSV(raw,delimiter=","){
  const t=validate(raw);if(![",",";","\t"].includes(delimiter))throw Error("Separador inválido");
  const field=v=>{let s=String(v??"");if(typeof v==="string"&&/^(?:[\s\uFEFF]*[=+\-@]|\t|\r|\n)/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  return [t.columns,...t.rows].map(r=>r.map(field).join(delimiter)).join("\r\n");
 }
 return {validate,csv,fromJSON,filter,sort,select,stats,exportCSV};
}
const RIPData=createData();
if(typeof module!=="undefined"&&module.exports)module.exports=RIPData;else globalThis.RIPData=RIPData;
