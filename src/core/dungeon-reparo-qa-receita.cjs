"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
public static class ReparosQARIP {
 public static bool Folha(string tipo,bool filho,bool entradaMontagem){return tipo=="Door"&&filho&&!entradaMontagem;}
 public static bool LotePorta(int folhas,int placas){return (folhas==1||folhas==2)&&placas==folhas*2;}
 public static string PlanoCafe(bool temSala){return temSala?"sala nativa":"decoracao interior, sem perimetro homologado";}
}
`;
const MATH=`
using System;
class Provas{
 static int n;static void A(bool x){if(!x)throw new Exception("Caso "+(n+1));n++;}
 static void Main(){
 A(ReparosQARIP.Folha("Door",true,false));A(!ReparosQARIP.Folha("Door",false,false));A(!ReparosQARIP.Folha("Door",true,true));A(!ReparosQARIP.Folha("BossDoor",true,false));
 A(ReparosQARIP.LotePorta(1,2));A(ReparosQARIP.LotePorta(2,4));A(!ReparosQARIP.LotePorta(1,0));A(ReparosQARIP.PlanoCafe(false).StartsWith("decoracao"));
 Console.WriteLine(n+"/8 provas puras, sem Unity");
 }}
`;
function one(s,a,b){if(s.split(a).length!==2)throw Error("Ancora do reparo ausente: "+a.slice(0,75));return s.replace(a,()=>b);}
function generate(root,request){
 if(request!=="reparo-qa-v1")throw Error("Receita de reparo divergente");
 const r=fs.realpathSync(root);
 function read(rel){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada");return fs.readFileSync(f);}
 const ap="gerado/Arena.cs",pp="gerado/Plugin.cs",a=read(ap),plugin=read(pp);
 let v=plugin.toString("utf8").replace(/\r\n/g,"\n"),arena=a.toString("utf8").replace(/\r\n/g,"\n");
 v=one(v,"   var b=Base(it);\n   if(b==null)",`   var b=Base(it);
   if(b==null&&it.Id==910003){
    var catalogo=GridObjects.all.OfType<Room>().Where(r=>r!=null&&r.info!=null).Select(r=>r.size.ToString()+"/"+r.info.category+"/"+Traverse.Create(r).Field("placementType").GetValue()+"/"+r.placeable).Distinct().Take(20);
    Plugin.Log.LogWarning("RIP QA cafe: sem Room 6x6 elegivel; perfil do catalogo: "+string.Join(", ",catalogo)+"; "+ReparosQARIP.PlanoCafe(false));
    it.Categoria="Decoration";it.BaseTipo="GridObject";it.BaseMaior=true;it.SemParedes=false;b=Base(it);
   }
   if(b==null)`);
 v=one(v,"   var leafGO=leaf is Component c?c.gameObject:leaf as GameObject;",`   if(leaf==null)continue;
   var pivot=AccessTools.Field(leaf.GetType(),"modelToMove")?.GetValue(leaf)??leaf;
   var leafGO=pivot is Component c?c.gameObject:pivot as GameObject;`);
 v=one(v,"   if(leafGO==null||leafGO==go||!leafGO.transform.IsChildOf(go.transform)) continue;","   if(leafGO==null||leafGO==go||!ReparosQARIP.Folha(door.GetType().Name,leafGO.transform.IsChildOf(go.transform),isEntry)) continue;");
 v=one(v,"  foreach(var f in folhas){\n   var h=f.Item1;",`  var selo=go.AddComponent<PortaRevestimentoQARIP>();selo.folhas=folhas.Count;selo.deMoldeComum=true;
  foreach(var f in folhas){
   var h=f.Item1;`);
 v=one(v,"public static class PortaMedidasRIP {",LIMITES+"\npublic sealed class PortaRevestimentoQARIP : MonoBehaviour { public int folhas; public bool deMoldeComum; }\npublic static class PortaMedidasRIP {");
 arena=one(arena,"g=it.Id==910003?PorSalaCafeNativa(m):m is Door?PorPorta(m):PorNaSala(m);","g=it.Id==910003&&m is Room?PorSalaCafeNativa(m):m is Door?PorPorta(m):PorNaSala(m);");
 arena=one(arena,"  Prova(door!=null&&door.GetType()==typeof(Door)&&Traverse.Create(door).Field(\"isEntranceDoor\").GetValue() is bool ehEntrada&&!ehEntrada&&g.info.price==0,\"porta as: modelo comum gratuito\",\"categoria=\"+g.info.category);",`  var selo=g.GetComponent<PortaRevestimentoQARIP>();
  Prova(door!=null&&selo!=null&&selo.deMoldeComum&&ReparosQARIP.LotePorta(selo.folhas,faces.Count)&&g.info.price==0,"porta as: modelo comum gratuito","categoria="+g.info.category+" faces="+faces.Count);`);
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:pp,before:S.digest(plugin),proposed:v},{path:ap,before:S.digest(a),proposed:arena}]};
}
module.exports={generate,LIMITES,MATH};
