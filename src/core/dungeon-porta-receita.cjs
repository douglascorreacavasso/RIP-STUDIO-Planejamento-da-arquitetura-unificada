"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
/* Geometria pura do revestimento; a dobradica nativa detem a animacao. */
public static class PortaMedidasRIP {
 public static bool Medir(float x,float y,float z,out float largura,out float altura,out bool normalX){
  normalX=x<z; largura=Math.Max(x,z); altura=y; float grossura=Math.Min(x,z);
  return x>0f&&y>0f&&z>0f&&!float.IsNaN(x+y+z)&&!float.IsInfinity(x+y+z)&&grossura<largura*0.35f&&altura>=largura*0.5f;
 }
 public static float Afastamento(float grossura){ return Math.Min(0.012f,Math.Max(0.002f,grossura*0.04f)); }
}
`;
const PATCH=`
 static void RevestirAsNativo(GameObject go,Texture2D tx){
  var door=go.GetComponent<Door>();
  var entrada=door!=null?AccessTools.Field(typeof(Door),"isEntranceDoor")?.GetValue(door):null;
  if(door==null||door.GetType()!=typeof(Door)||!(entrada is bool isEntry)||isEntry){ Plugin.Log.LogWarning("RIP: As sem porta normal verificavel"); return; }
  var native=AccessTools.Field(typeof(Door),"hinges")?.GetValue(door) as System.Collections.IEnumerable;
  if(native==null){ Plugin.Log.LogWarning("RIP: As sem dobradica nativa verificavel"); return; }
  var folhas=new List<Tuple<Transform,Renderer,Bounds,float,float,bool>>();
  foreach(var leaf in native){
   var leafGO=leaf is Component c?c.gameObject:leaf as GameObject;
   if(leafGO==null||leafGO==go||!leafGO.transform.IsChildOf(go.transform)) continue;
   var rend=leafGO.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(x=>x.enabled&&x.sharedMaterial!=null&&x.GetComponent<MeshFilter>()?.sharedMesh!=null);
   if(rend==null) continue;
   var b=Limites(leafGO);float l,h;bool nx;
   if(!PortaMedidasRIP.Medir(b.size.x,b.size.y,b.size.z,out l,out h,out nx)) continue;
   if(!folhas.Any(f=>f.Item1==leafGO.transform)) folhas.Add(Tuple.Create(leafGO.transform,(Renderer)rend,b,l,h,nx));
  }
  if(folhas.Count<1||folhas.Count>2||folhas.Any(f=>folhas.Any(g=>f!=g&&f.Item1.IsChildOf(g.Item1)))){ Plugin.Log.LogWarning("RIP: As nao aplicado; folha nativa ambigua");return; }
  foreach(var f in folhas){
   var h=f.Item1;var b=f.Item3;bool nx=f.Item6;
   var eixo=nx?Vector3.right:Vector3.forward;float esp=nx?b.size.x:b.size.z, delta=esp*0.5f+PortaMedidasRIP.Afastamento(esp);
   for(int lado=0;lado<2;lado++){
    var face=Placa(h.gameObject,f.Item2,tx,lado==0?"RIP_AsFrente":"RIP_AsVerso");
    face.transform.localPosition=b.center+eixo*((lado==0?-1f:1f)*delta);
    face.transform.localScale=new Vector3(f.Item4,f.Item5,1f);
    face.transform.localRotation=Quaternion.Euler(0,(nx?90f:0f)+(lado==0?0f:180f),0);
   }
  }
 }
`;
const PROVAS=`
  var door=g as Door;
  var faces=g.GetComponentsInChildren<Transform>(true).Where(t=>t.name=="RIP_AsFrente"||t.name=="RIP_AsVerso").ToList();
  bool pares=faces.Count>=2&&faces.GroupBy(t=>t.parent).All(q=>q.Count()==2&&q.Any(x=>x.name=="RIP_AsFrente")&&q.Any(x=>x.name=="RIP_AsVerso"));
  Prova(pares&&faces.All(t=>t.GetComponent<Collider>()==null&&t.localScale.x>0&&t.localScale.y>0),"porta as: duas faces sem colisores","faces="+faces.Count);
  Prova(door!=null&&door.GetType()==typeof(Door)&&Traverse.Create(door).Field("isEntranceDoor").GetValue() is bool ehEntrada&&!ehEntrada&&g.info.price==0,"porta as: modelo comum gratuito","categoria="+g.info.category);
  if(door==null||!pares) yield break;
  var p0=faces[0].parent.localRotation;
  var move=AccessTools.Method(typeof(Door),"OpenDoor",Type.EmptyTypes)?.Invoke(door,new object[0]) as IEnumerator;
  if(move==null){Prova(false,"porta as: movimento nativo","rotina do jogo ausente");yield break;}
  yield return move;
  yield return Pausa(0.8f);
  bool girou=Quaternion.Angle(p0,faces[0].parent.localRotation)>15f;
  Prova(girou,"porta as: adesivos seguem a dobradica nativa","giro medido="+Quaternion.Angle(p0,faces[0].parent.localRotation));
`;
const MATH=`
using System;
class Provas {
 static int n; static void A(bool ok){if(!ok)throw new Exception("Caso "+(n+1));n++;}
 static bool D(float x,float y,float z,bool wanted,float width,float height){float l,h;bool nx;return PortaMedidasRIP.Medir(x,y,z,out l,out h,out nx)&&nx==wanted&&l==width&&h==height;}
 static void Main(){
 A(D(2,3,.2f,false,2,3));A(D(.2f,3,2,true,2,3));A(!D(2,2,2,false,2,2));A(!D(0,3,1,true,1,3));
 A(!D(float.NaN,3,1,true,1,3));A(!D(2,.5f,.1f,false,2,.5f));A(PortaMedidasRIP.Afastamento(.5f)<=.012f);A(PortaMedidasRIP.Afastamento(.001f)>=.002f);
 Console.WriteLine(n+"/8 provas puras, sem Unity");
 }}
`;
function one(src,regex,to){const match=src.match(regex);if(!match||match.length!==1)throw Error("Ancora da Porta do As ausente ou ambigua");return src.replace(regex,()=>to(match[0]));}
function generate(root,request){
 if(request!=="porta-as-v1")throw Error("Receita Porta do As desconhecida");
 const r=fs.realpathSync(root);
 function read(name){ const x=p.join(r,name);if(fs.realpathSync(x)!==x)throw Error("Fonte redirecionada.");return fs.readFileSync(x); }
 const cp="gerado/Plugin.cs",ca="gerado/Arena.cs",cj="pedido/mod.json",plugin=read(cp),arena=read(ca),author=read(cj);
 let v=plugin.toString("utf8");
 v=one(v,/new ItemNovo\{Id=910002,[^\r\n]*?,Preco=2,/g,z=>z.replace(",Preco=2,",",Preco=0,"));
 v=one(v,/^public class CartaGira : MonoBehaviour \{/gm,z=>LIMITES+"\n"+z);
 v=one(v,/^  var b=Limites\(go\);/gm,z=>'  if(it.Visual=="carta-porta"){ RevestirAsNativo(go,tx); return; }\n'+z);
 v=one(v,/^  \} else if\(it\.Visual=="carta-porta"\)\{[\s\S]*?^  \}/gm,()=> "  }");
 v=one(v,/^ static GameObject Placa\(GameObject pai/gm,z=>PATCH+"\n"+z);
 let a=arena.toString("utf8");
 a=one(a,/^  var c=g.GetComponent<CartaGira>\(\);[^\r\n]*\r?\n^  Prova\([^\r\n]*"porta gira"[^\r\n]*$/gm,()=>PROVAS);
 let j=author.toString("utf8");
 j=one(j,/"id"\s*:\s*910002,[^{}]*?"preco"\s*:\s*2\b/g,z=>z.replace(/("preco"\s*:\s*)2\b/,"$10"));
 // Do not rely on a replacement-group number adjoining a digit.
 let data;try{data=JSON.parse(j.replace(/^\uFEFF/,""));}catch{data=null;}
 if(!data||data.itens.find(x=>x.id===910002)?.preco!==0){
  j=one(author.toString("utf8"),/"id"\s*:\s*910002,[^{}]*?"preco"\s*:\s*2\b/g,z=>z.replace(/("preco"\s*:\s*)2\b/,(_m,prefix)=>prefix+"0"));
  if(JSON.parse(j.replace(/^\uFEFF/,"")).itens.find(x=>x.id===910002)?.preco!==0)throw Error("Preco autoral nao alterado");
 }
 return {schema:S.KIND,group:"porta-as",files:[{path:cp,before:S.digest(plugin),proposed:v},{path:ca,before:S.digest(arena),proposed:a},{path:cj,before:S.digest(author),proposed:j}]};
}
module.exports={generate,LIMITES,MATH};
