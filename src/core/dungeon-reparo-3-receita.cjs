"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class EvidenciaSala8x6 {public static bool Molde(int x,int y){return x==8&&y==6;}public static bool Planta(int n){return n==48;}}';
const MATH='using System;class P{static void Main(){if(!EvidenciaSala8x6.Molde(8,6)||EvidenciaSala8x6.Molde(6,6)||!EvidenciaSala8x6.Planta(48)||EvidenciaSala8x6.Planta(36))throw new Exception();Console.WriteLine("4/4 regras, sem Unity");}}';
function one(s,x,y){if(s.split(x).length!==2)throw Error("Ancora da terceira QA divergente: "+x.slice(0,70));return s.replace(x,()=>y);}
function generate(root,request){
 if(request!=="reparo-qa-3")throw Error("Receita QA desconhecida");
 const r=fs.realpathSync(root);
 function read(rel){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada");return fs.readFileSync(f);}
 const mp="gerado/Modelos.cs",pp="gerado/Plugin.cs",m=read(mp),plugin=read(pp);
 let v=plugin.toString("utf8"), g=m.toString("utf8");
 g=one(g,"return x==6&&y==6&&placeable&&placement==\"Room\";","return EvidenciaSala8x6.Molde(x,y)&&placeable&&placement==\"Room\";");
 g=one(g,"return total==36&&foraDaGrade==0&&sobreposta==0&&ocupada==0;","return EvidenciaSala8x6.Planta(total)&&foraDaGrade==0&&sobreposta==0&&ocupada==0;");
 g=one(g,"public static class CafeSalaNativaRIP {",LIMITES+"\npublic static class CafeSalaNativaRIP {");
 const line=v.split(/\r?\n/).find(x=>x.includes("new ItemNovo{Id=910003,"));
 if(!line||!line.includes("Largura=6,Fundo=6"))throw Error("Planta esperada ausente");
 v=one(v,line,line.replace("Largura=6,Fundo=6","Largura=8,Fundo=6"));
 v=one(v,'if(it.Id==910003&&(!(g is Room r)||','if(it.Id==910003&&it.BaseTipo=="Room"&&(!(g is Room r)||');
 v=one(v,'sem Room 6x6 elegivel','sem Room 8x6 elegivel');
 v=one(v,'it.Categoria="Decoration";it.BaseTipo="GridObject";it.BaseMaior=true;it.SemParedes=false;b=Base(it);','it.Categoria="Decoration";it.BaseTipo="GridObject";it.BaseMaior=true;it.SemParedes=false;it.Largura=6;it.Fundo=6;b=Base(it);');
 v=one(v,' static void RevestirAsNativo(GameObject go,Texture2D tx){',` static void RevestirAsNativo(GameObject go,Texture2D tx){
  var door=go.GetComponent<Door>();
  if(door==null||door.GetType()!=typeof(Door)||!(AccessTools.Field(typeof(Door),"isEntranceDoor")?.GetValue(door) is bool entry)||entry) return;
  var stamp=go.AddComponent<PortaRevestimentoQARIP>();stamp.deMoldeComum=true;stamp.tx=tx;
 }
 internal static bool TentarRevestirAsNativo(GameObject go,Texture2D tx,PortaRevestimentoQARIP selo){
  if(selo.folhas>0)return true;
 `);
 v=one(v,'if(door==null||door.GetType()!=typeof(Door)||!(entrada is bool isEntry)||isEntry){ Plugin.Log.LogWarning("RIP: As sem porta normal verificavel"); return; }','if(door==null||door.GetType()!=typeof(Door)||!selo.deMoldeComum) return false;');
 v=one(v,'if(native==null){ Plugin.Log.LogWarning("RIP: As sem dobradica nativa verificavel"); return; }','if(native==null)return false;');
 v=one(v,'ReparosQARIP.Folha(door.GetType().Name,leafGO.transform.IsChildOf(go.transform),isEntry)','ReparosQARIP.Folha(door.GetType().Name,leafGO.transform.IsChildOf(go.transform),false)');
 v=one(v,'  if(folhas.Count<1||folhas.Count>2||folhas.Any(f=>folhas.Any(g=>f!=g&&f.Item1.IsChildOf(g.Item1)))){ Plugin.Log.LogWarning("RIP: As nao aplicado; folha nativa ambigua");return; }\n  var selo=go.AddComponent<PortaRevestimentoQARIP>();selo.folhas=folhas.Count;selo.deMoldeComum=true;',`  if(folhas.Count<1||folhas.Count>2||folhas.Any(f=>folhas.Any(g=>f!=g&&f.Item1.IsChildOf(g.Item1))))return false;
  selo.folhas=folhas.Count;`);
 v=one(v,'    face.transform.localRotation=Quaternion.Euler(0,(nx?90f:0f)+(lado==0?0f:180f),0);\n   }\n  }\n }','    face.transform.localRotation=Quaternion.Euler(0,(nx?90f:0f)+(lado==0?0f:180f),0);\n   }\n  }\n  return true;\n }');
 v=one(v,'public sealed class PortaRevestimentoQARIP : MonoBehaviour { public int folhas; public bool deMoldeComum; }',`public sealed class PortaRevestimentoQARIP : MonoBehaviour {
 public int folhas; public bool deMoldeComum; public Texture2D tx;
 System.Collections.IEnumerator Start(){
  if(!deMoldeComum||tx==null)yield break;
  for(int k=0;k<12;k++){
   if(Visuais.TentarRevestirAsNativo(gameObject,tx,this))yield break;
   yield return new WaitForSeconds(.05f);
  }
  var d=GetComponent<Door>();var xs=d!=null?AccessTools.Field(typeof(Door),"hinges")?.GetValue(d) as System.Collections.IEnumerable:null;
  int n=0;var detalhes=new List<string>();
  if(xs!=null)foreach(var x in xs){if(++n>8)break;
   if(x==null){detalhes.Add("nulo");continue;}
   var pivot=AccessTools.Field(x.GetType(),"modelToMove")?.GetValue(x) as Transform;
   if(pivot==null){detalhes.Add("sem pivot");continue;}
   var rs=pivot.GetComponentsInChildren<MeshRenderer>(true);
   detalhes.Add("pivot filhos="+pivot.childCount+" render="+rs.Length+" medidas="+RModelo.Caixa(pivot.gameObject,pivot,false).size);
  }
  Plugin.Log.LogWarning("RIP QA As: folha nao decorada; "+string.Join(", ",detalhes));
 }
}`);
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:pp,before:S.digest(plugin),proposed:v},{path:mp,before:S.digest(m),proposed:g}]};
}
module.exports={generate,LIMITES,MATH};
