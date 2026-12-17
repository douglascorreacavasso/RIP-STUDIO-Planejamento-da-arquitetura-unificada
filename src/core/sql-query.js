"use strict";
function createQuery(D){
 const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const scalar=v=>v===null||typeof v==="string"&&v.length<=10000||typeof v==="number"&&Number.isFinite(v)||typeof v==="boolean";
 const sqlValue=v=>typeof v==="boolean"?Number(v):v;
 const name=v=>typeof v==="string"&&v.trim()&&v.length<=120;
 function prepare(raw,spec){
  const table=D.validate(raw);
  if(table.rows.length*table.columns.length>200000||JSON.stringify(table).length>2000000)throw Error("Tabela acima do orçamento SQL");
  if(!obj(spec)||!Object.keys(spec).every(k=>["select","where","groupBy","orderBy","limit"].includes(k))||!Array.isArray(spec.select)||!spec.select.length||spec.select.length>32)throw Error("Consulta estruturada inválida");
  const col=n=>{const i=table.columns.indexOf(n);if(i<0)throw Error("Coluna desconhecida");return "c"+i;};
  const groups=spec.groupBy??[],filters=spec.where??[],order=spec.orderBy??[],limit=spec.limit??100;
  if(!Array.isArray(groups)||groups.length>8||new Set(groups).size!==groups.length||!Array.isArray(filters)||filters.length>16||!Array.isArray(order)||order.length>8||!Number.isInteger(limit)||limit<1||limit>1000)throw Error("Limites de consulta inválidos");
  const groupColumns=groups.map(col),labels=[],params=[];
  let aggregates=0;
  const expr=spec.select.map((s,i)=>{
   if(!obj(s)||!Object.keys(s).every(k=>["column","op","as"].includes(k))||!name(s.as)||labels.includes(s.as)||!["column","count","sum","avg","min","max"].includes(s.op))throw Error("Projeção inválida");
   labels.push(s.as);let e;
   if(s.op==="column"){e=col(s.column);}
   else{
    aggregates++;
    if(s.op==="count"&&s.column==="*")e="COUNT(*)";
    else{const c=col(s.column);e=s.op==="count"?"COUNT("+c+")":s.op.toUpperCase()+"(CASE WHEN typeof("+c+") IN ('integer','real') THEN "+c+" END)";}
   }
   return e+" AS o"+i;
  });
  if((aggregates||groups.length)&&spec.select.some(s=>s.op==="column"&&!groups.includes(s.column)))throw Error("Coluna não agregada deve estar em groupBy");
  const where=filters.map(f=>{
   if(!obj(f)||!Object.keys(f).every(k=>["column","op","value"].includes(k)))throw Error("Filtro inválido");
   const c=col(f.column),op=f.op;
   if(op==="isNull"||op==="notNull"){if(Object.hasOwn(f,"value"))throw Error("Filtro NULL não recebe valor");return c+(op==="isNull"?" IS NULL":" IS NOT NULL");}
   if(!["eq","ne","gt","gte","lt","lte","contains"].includes(op)||!scalar(f.value)||f.value===null)throw Error("Operador ou valor inválido");
   if(op==="contains"){if(typeof f.value!=="string")throw Error("Contém exige texto");params.push(f.value);return "(typeof("+c+")='text' AND instr("+c+",?)>0)";}
   const v=sqlValue(f.value),numeric=typeof v==="number";
   if(["gt","gte","lt","lte"].includes(op)&&!numeric)throw Error("Comparação ordinal exige número");
   params.push(v);return "(typeof("+c+") "+(numeric?"IN ('integer','real')":"= 'text'")+" AND "+c+" "+({eq:"=",ne:"<>",gt:">",gte:">=",lt:"<",lte:"<="}[op])+" ?)";
  });
  const seen=new Set(),sort=order.map(o=>{if(!obj(o)||!Object.keys(o).every(k=>["as","direction"].includes(k))||!labels.includes(o.as)||seen.has(o.as)||!["asc","desc"].includes(o.direction))throw Error("Ordenação inválida");seen.add(o.as);return "o"+labels.indexOf(o.as)+" "+o.direction.toUpperCase();});
  // Deterministic order for simple projections; group keys break ties for grouped results.
  if(groups.length)sort.push(...groupColumns.map(c=>c+" ASC"));
  else if(!aggregates)sort.push("rid ASC");
  const sql="SELECT "+expr.join(", ")+" FROM dados"+(where.length?" WHERE "+where.join(" AND "):"")+(groups.length?" GROUP BY "+groupColumns.join(", "):"")+(sort.length?" ORDER BY "+sort.join(", "):"")+" LIMIT "+(limit+1);
  const columns=table.columns.map((_,i)=>"c"+i);
  return {table,labels,sql,params,limit,create:"CREATE TABLE dados (rid INTEGER PRIMARY KEY, "+columns.join(", ")+")",insert:"INSERT INTO dados ("+columns.join(", ")+") VALUES ("+columns.map(()=>"?").join(", ")+")"};
 }
 function run(raw,spec,DatabaseSync){
  const p=prepare(raw,spec),db=new DatabaseSync(":memory:");
  try{
   db.exec(p.create);db.exec("BEGIN");const insert=db.prepare(p.insert);
   for(const r of p.table.rows)insert.run(...r.map(sqlValue));db.exec("COMMIT");
   const rows=db.prepare(p.sql).all(...p.params),truncated=rows.length>p.limit;
   const output=rows.slice(0,p.limit).map(r=>p.labels.map((_,i)=>r["o"+i]));
   if(JSON.stringify(output).length>1500000)throw Error("Resultado acima do limite; reduza a seleção");
   return {schema:"rip-sql-result/1",table:D.validate({columns:p.labels,rows:output}),sql:p.sql,parameterCount:p.params.length,truncated,inputRows:p.table.rows.length,scope:"SQLite temporário; booleanos como 0/1, agregados numéricos ignoram texto e NULL; SQL gerado, sem SQL livre"};
  }finally{db.close();}
 }
 return {prepare,run};
}
module.exports=createQuery(require("./data.js"));
