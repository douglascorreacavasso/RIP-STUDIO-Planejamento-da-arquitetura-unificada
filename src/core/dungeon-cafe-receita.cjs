"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
/* RIP-CAFE-ESCALA-v1: calibracao geometrica pura, sem abrir excecoes de construcao. */
public static class CafeLimitesRIP {
 static bool Pos(float n){ return n>0f&&!float.IsNaN(n)&&!float.IsInfinity(n); }
 public static bool Ajustar(float modeloAltura,float limiteGrade,float porta,float muro,out float escala){
  escala=0f;
  if(!Pos(modeloAltura)||!Pos(limiteGrade)||!Pos(porta)||!Pos(muro)||porta>=muro) return false;
  float teto=Math.Min(porta*1.12f,muro*0.96f);
  if(porta>=teto) return false;
  escala=Math.Min(limiteGrade,teto/modeloAltura);
  return Pos(escala)&&modeloAltura*escala>=porta&&modeloAltura*escala<muro;
 }
 public static string Diagnostico(int celulas,int foraGrade,int foraSala,int ocupadas,bool porta,string detalhePorta){
  if(celulas==0) return "sem celulas para a rotacao escolhida";
  if(foraGrade>0) return "limite da grade: "+foraGrade+" celula(s) fora";
  if(porta) return string.IsNullOrEmpty(detalhePorta)?"validada pela regra nativa":detalhePorta;
  if(foraSala>0) return "objeto de interior: "+foraSala+" celula(s) fora da sala; nao foi convertido em comodo externo";
  if(ocupadas>0) return "planta ocupada: "+ocupadas+" celula(s) com outro objeto";
  return "planta de interior livre; a regra nativa continua soberana";
 }
}
public sealed class CafeEscalaSeloRIP : MonoBehaviour {
 public bool medida; public float porta,muro,altura; public string motivo;
}
`;
const NATIVA=`
 static bool MedirAmbienteCafe(out float porta,out float muro){
  porta=0f; muro=0f;
  if(Pooling.GridObjects.all==null) return false;
  var dor=Pooling.GridObjects.all.OfType<Door>().FirstOrDefault(d=>d!=null&&d.GetType()==typeof(Door)&&d.info!=null&&!Itens.PorId.ContainsKey(d.info.id)&&d.info.category.ToString()=="Door"&&Traverse.Create(d).Field("isEntranceDoor").GetValue() is bool entrada&&!entrada);
  if(dor==null) return false;
  porta=RModelo.Caixa(dor.gameObject,dor.transform,false).size.y;
  foreach(var room in Pooling.GridObjects.all.OfType<Room>()){
   if(room==null) continue;
   var t=Traverse.Create(room).Field("wallPrefab").GetValue();
   var c=t as Component; var go=c!=null?c.gameObject:t as GameObject;
   if(go==null||go.GetComponent<Wall>()==null) continue;
   var h=RModelo.Caixa(go,go.transform,false).size.y;
   if(h>porta){ muro=h; return true; }
  }
  return false;
 }
`;
const ESCALA=`
  float escala=lado0/ladoN*it.Fator;
  if(it.Id==910003||it.Id==910004){
   var selo=go.AddComponent<CafeEscalaSeloRIP>(); float alturaPorta=0f,alturaMuro=0f,candidato;
   selo.medida=MedirAmbienteCafe(out alturaPorta,out alturaMuro)&&CafeLimitesRIP.Ajustar(nat.size.y,escala,alturaPorta,alturaMuro,out candidato);
   selo.porta=alturaPorta; selo.muro=alturaMuro; selo.motivo="sem referencia nativa verificavel, ou envelope nao cabe sem cortar a altura da porta";
   if(selo.medida&&CafeLimitesRIP.Ajustar(nat.size.y,escala,alturaPorta,alturaMuro,out candidato)){ escala=candidato; selo.motivo="proporcao da porta normal e limite do muro"; }
   selo.altura=nat.size.y*escala;
   Plugin.Log.LogInfo("RIP: ajuste cafe "+it.Id+" medida="+selo.medida+" altura="+selo.altura+" porta="+selo.porta+" muro="+selo.muro+" "+selo.motivo);
  }
  m.transform.localScale=Vector3.one*escala;`;
const VALIDAR=`
 string DiagnosticoCafeteria(GridObject m,Vector2Int p,Quaternion q){
  var oc=Ocupa(p,m.size,q,false);
  var dentro=oc.Where(o=>Chao.IsInGrid(o)).ToList();
  int foraSala=dentro.Count(o=>!Preview.Room.IsInsideRoom(Chao,o));
  int ocupado=dentro.Count(o=>Chao.GetCellFromGridPosition(o).cellObject!=null);
  if(!(m is Door)) return CafeLimitesRIP.Diagnostico(oc.Count,oc.Count-dentro.Count,foraSala,ocupado,false,null);
  string motivo=null;
  if(dentro.Any(o=>!(Chao.GetCellFromGridPosition(o).cellObject is Wall w)||w.HasDoor()||w.IsCorner())) motivo="porta requer trecho de muro nativo sem porta nem canto";
  else if(!Preview.Position.IsValidDoorPosition(Chao,p,m.size.x,Mathf.RoundToInt(q.eulerAngles.y))) motivo="rotacao ou adjacencia recusada pela regra nativa de portas";
  return CafeLimitesRIP.Diagnostico(oc.Count,oc.Count-dentro.Count,0,0,true,motivo);
 }
 void MedirCafeteria(GridObject g,ItemNovo it){
  if(it.Id!=910003&&it.Id!=910004) return;
  var selo=g.GetComponent<CafeEscalaSeloRIP>();
  var h=RModelo.Caixa(g.gameObject,g.transform,true).size.y;
  Prova(selo!=null&&selo.medida&&h>=selo.porta&&h<selo.muro&&Mathf.Abs(h-selo.altura)<0.03f,"cafe: altura por porta e muro "+it.Id,selo==null?"sem selo de medida":"cafe="+h+" porta="+selo.porta+" muro="+selo.muro+" "+selo.motivo);
  var motivo=DiagnosticoCafeteria(g,new Vector2Int(-100,-100),Quaternion.identity);
  Prova(motivo.StartsWith("limite da grade:"),"cafe: explica posicao invalida fora da grade "+it.Id,motivo);
 }
`;
function unique(src,a,b){if(src.split(a).length!==2)throw Error("Versao do mod inesperada: ancora ausente ou ambigua.");return src.replace(a,()=>b);}
function read(root,rel){const f=p.join(root,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");return fs.readFileSync(f);}
function generate(root,request){
 const r=fs.realpathSync(root);
 if(request!=="cafe-geometria-v1")throw Error("Somente receita autorizada cafe-geometria-v1; sem interpretacao livre de comandos.");
 const rel="gerado/Modelos.cs", arena="gerado/Arena.cs", m=read(r,rel), a=read(r,arena);
 let model=unique(m.toString("utf8"),"public static class Modelos {",LIMITES+"\npublic static class Modelos {");
 model=unique(model," public static void AplicarItem(GameObject go, ItemNovo it){",NATIVA+"\n public static void AplicarItem(GameObject go, ItemNovo it){");
 model=unique(model,"  m.transform.localScale=Vector3.one*(lado0/ladoN*it.Fator);",ESCALA);
 let test=unique(a.toString("utf8")," IEnumerator Construir(){",VALIDAR+"\n IEnumerator Construir(){");
 test=unique(test,'   yield return Foto("02-"+it.Id,g.gameObject,it.Visual=="modelo3d"?1.05f:2.2f,true);','   MedirCafeteria(g,it);\n   yield return Foto("02-"+it.Id,g.gameObject,it.Visual=="modelo3d"?1.05f:2.2f,true);');
 test=unique(test,"  var cel=new HashSet<Vector2Int>(r.cells.Select(c=>c.GetPosition()));","  var cel=new HashSet<Vector2Int>(r.cells.Select(c=>c.GetPosition())); if(cel.Count==0) { onde=default(Vector2Int); rot=Quaternion.identity; return false; }");
 const fail='err.Length>0?err:"não coube (tamanho "+m.size+")"';
 test=unique(test,fail,'err.Length>0?err:(m is Door?"nao foi encontrado trecho nativo com rotacao/adjacencia valida, sem porta e sem canto":"nao foi encontrada area interior livre para todas as celulas da planta") + " (tamanho "+m.size+")"');
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:rel,before:S.digest(m),proposed:model},{path:arena,before:S.digest(a),proposed:test}]};
}
module.exports={generate,LIMITES};

