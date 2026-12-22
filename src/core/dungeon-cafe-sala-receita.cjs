"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
public static class CafeSalaNativaRIP {
 public static bool Molde(int x,int y,bool placeable,string placement){return x==6&&y==6&&placeable&&placement=="Room";}
 public static bool PlantaLivre(int total,int foraDaGrade,int sobreposta,int ocupada){return total==36&&foraDaGrade==0&&sobreposta==0&&ocupada==0;}
 public static bool PerimetroNativo(int paredes,int x,int z){return x>0&&z>0&&paredes>=2*(x+z)-4;}
}
`;
const MATH=`
using System;
class Provas{
 static int n;static void A(bool b){if(!b)throw new Exception("Caso "+(n+1));n++;}
 static void Main(){
 A(CafeSalaNativaRIP.Molde(6,6,true,"Room"));A(!CafeSalaNativaRIP.Molde(6,6,true,"InRoom"));A(!CafeSalaNativaRIP.Molde(8,6,true,"Room"));A(!CafeSalaNativaRIP.Molde(6,6,false,"Room"));
 A(CafeSalaNativaRIP.PlantaLivre(36,0,0,0));A(!CafeSalaNativaRIP.PlantaLivre(36,1,0,0));A(!CafeSalaNativaRIP.PlantaLivre(36,0,1,0));A(!CafeSalaNativaRIP.PlantaLivre(36,0,0,1));
 A(CafeSalaNativaRIP.PerimetroNativo(20,6,6));A(!CafeSalaNativaRIP.PerimetroNativo(19,6,6));
 Console.WriteLine(n+"/10 provas puras, sem Unity");
 }}
`;
const FIND=`
 GridObject PorSalaCafeNativa(GridObject modelo){
  var room=modelo as Room;
  if(room==null||!CafeSalaNativaRIP.Molde(room.size.x,room.size.y,room.placeable,Traverse.Create(room).Field("placementType").GetValue()?.ToString()))return null;
  for(int x=0;x<Chao.gridWidth;x++) for(int y=0;y<Chao.gridHeight;y++){
   var p=new Vector2Int(x,y);var q=Quaternion.identity;
   var oc=Ocupa(p,m.size,q,false);
   var on=oc.Where(o=>Chao.IsInGrid(o)).ToList();
   int rooms=on.Count(o=>Chao.GetCellFromGridPosition(o).GetRoomsCellIsIn().Count>0);
   int cell=on.Count(o=>Chao.GetCellFromGridPosition(o).cellObject!=null);
   if(!CafeSalaNativaRIP.PlantaLivre(oc.Count,oc.Count-on.Count,rooms,cell))continue;
   // Native room pipeline only; never overwrite walls or merge occupancy manually.
   var g=Por(room,p,q) as Room;
   if(g!=null)return g;
  }
  return null;
 }
 void ConferirPerimetroCafe(GridObject g){
  var room=g as Room;
  int n=room!=null?room.GetComponentsInChildren<Wall>(true).Count(w=>w!=null&&!w.name.StartsWith("RIP_")):0;
  Prova(room!=null&&CafeSalaNativaRIP.PerimetroNativo(n,room.size.x,room.size.y),"cafe sala: perimetro de paredes nativas","paredes recuperadas="+n);
 }
`.replace("Ocupa(p,m.size", "Ocupa(p,room.size");
function exact(s,a,b){if(s.split(a).length!==2)throw Error("Ancora ausente ou ambigua na sala do Cafe: "+a.slice(0,100));return s.replace(a,()=>b);}
function generate(root,request){
 if(request!=="cafe-sala-v1")throw Error("Receita de sala desconhecida.");
 const r=fs.realpathSync(root);
 function read(name){const f=p.join(r,name);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");return fs.readFileSync(f);}
 const ap="gerado/Arena.cs",mp="gerado/Modelos.cs",pp="gerado/Plugin.cs",a=read(ap),m=read(mp),plugin=read(pp);
 let v=plugin.toString("utf8").replace(/\r\n/g,"\n");
 const line=v.split(/\r?\n/).find(x=>x.includes("new ItemNovo{Id=910003,"));
 if(!line||!line.includes('Categoria="Decoration",BaseTipo="GridObject"')||!line.includes("Largura=6,Fundo=6"))throw Error("Definicao esperada do cafe ausente");
 v=exact(v,line,line.replace('Categoria="Decoration",BaseTipo="GridObject"','Categoria="Room",BaseTipo="Room"').replace("SemParedes=false,BaseMaior=true","SemParedes=true,BaseMaior=false"));
 v=exact(v,"   var tr=Traverse.Create(g);\n   if(it.BaseCampo", "   var tr=Traverse.Create(g);\n   if(it.Id==910003&&(!(g is Room r)||!CafeSalaNativaRIP.Molde(r.size.x,r.size.y,r.placeable,tr.Field(\"placementType\").GetValue()?.ToString()))) continue;\n   if(it.BaseCampo");
 let vis=exact(m.toString("utf8"),"public static class Modelos {",LIMITES+"\npublic static class Modelos {");
 const code='  foreach(var r in go.GetComponentsInChildren<Renderer>(true)) if(!RModelo.Pular(r)&&!r.name.StartsWith("RIP_")) r.enabled=false;';
 vis=exact(vis,code,'  if(it.Id!=910003||go.GetComponent<Room>()==null)'+code.trimStart());
 let test=exact(a.toString("utf8")," IEnumerator Construir(){",FIND+"\n IEnumerator Construir(){");
 test=exact(test,"g=m is Door?PorPorta(m):PorNaSala(m);","g=it.Id==910003?PorSalaCafeNativa(m):m is Door?PorPorta(m):PorNaSala(m);");
 test=exact(test,"   MedirCafeteria(g,it);","   MedirCafeteria(g,it);\n   if(it.Id==910003)ConferirPerimetroCafe(g);");
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:ap,before:S.digest(a),proposed:test},{path:mp,before:S.digest(m),proposed:vis},{path:pp,before:S.digest(plugin),proposed:v}]};
}
module.exports={generate,LIMITES,MATH};
