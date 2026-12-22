"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class PortaPerimetroRIP {public static bool Pode(int cobertura,int paredes,int livres,bool nativa){return cobertura>0&&cobertura==paredes&&paredes==livres&&nativa;}}';
const MATH='using System;class P{static void Main(){if(!PortaPerimetroRIP.Pode(2,2,2,true)||PortaPerimetroRIP.Pode(2,1,1,true)||PortaPerimetroRIP.Pode(2,2,1,true)||PortaPerimetroRIP.Pode(2,2,2,false)||PortaPerimetroRIP.Pode(0,0,0,true))throw new Exception();Console.WriteLine("5/5 encaixe de perímetro");}}';
function generate(root,key){
 if(key!=="reparo-qa-9")throw Error("Receita desconhecida");
 const r=fs.realpathSync(root),rel="gerado/Arena.cs",f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");const orig=fs.readFileSync(f);let s=orig.toString("utf8").replace(/\r\n/g,"\n");
 function one(a,b){if(s.split(a).length!==2)throw Error("Ancora de porta: "+a);s=s.replace(a,()=>b);}
 one(" IEnumerator ProvaCornetaCurta(){",` Transform[] PivosPorta(Door porta){
  var xs=AccessTools.Field(typeof(Door),"hinges")?.GetValue(porta) as IEnumerable;
  return xs==null?new Transform[0]:xs.Cast<object>().Where(x=>x!=null).Select(x=>AccessTools.Field(x.GetType(),"modelToMove")?.GetValue(x) as Transform).Where(x=>x!=null).Distinct().ToArray();
 }
 IEnumerator ProvaPortaCafe(){
  GridObject modeloAs;
  var sala=Dungeon.Instance.objects.rooms.FirstOrDefault(z=>z!=null&&z.isBuilt&&z.info.id==910003);
  var modelo=GridObjects.all.OfType<Door>().Where(v=>v!=null&&v.placeable&&v.info.id<910000&&PivosPorta(v).Length>0).OrderBy(v=>v.size.x).FirstOrDefault();
  if(modelo==null&&GridObjects.byID.TryGetValue(910002,out modeloAs))modelo=modeloAs as Door;
  Prova(sala!=null&&modelo!=null,"cafe porta nativa: precondicao","sala ativa="+(sala!=null)+"; porta cadastrada="+(modelo!=null)+"; modelo="+(modelo!=null?modelo.info.id:0));
  if(sala==null||modelo==null)yield break;
  var walls=new HashSet<Wall>(sala.GetComponentsInChildren<Wall>(true));
  Wall[] corretas=null; Door porta=null; int validados=0;
  foreach(var c in sala.cells){
   if(porta!=null)break;
   foreach(int ang in new[]{0,90,180,270}){
    var pt=c.GetPosition();var q=Quaternion.Euler(0,ang,0);var oc=Ocupa(pt,modelo.size,q,false);
    if(oc.Count==0||!oc.All(o=>Chao.IsInGrid(o)))continue;
    var slot=oc.Select(o=>Chao.GetCellFromGridPosition(o).cellObject as Wall).ToArray();
    var owned=slot.Where(w=>w!=null&&walls.Contains(w)).ToArray();
    int livre=owned.Count(w=>!w.HasDoor()&&!w.IsCorner());
    if(!PortaPerimetroRIP.Pode(oc.Count,owned.Length,livre,Preview.Position.IsValidDoorPosition(Chao,pt,modelo.size.x,ang)))continue;
    validados++;corretas=owned;porta=Por(modelo,pt,q) as Door;break;
   }
  }
  yield return Pausa(.6f);
  bool linked=porta!=null&&porta.isBuilt&&corretas!=null&&corretas.All(w=>w!=null&&w.HasDoor()&&Traverse.Create(w).Field("myDoor").GetValue<Door>()==porta);
  Prova(porta!=null&&validados>0,"cafe porta nativa: aceita apenas perimetro","paredes cafe="+walls.Count+"; celulas aceitas="+(corretas?.Length??0));
  Prova(linked,"cafe porta nativa: furo e dono no grid","Wall.HasDoor e Wall.myDoor identificam a mesma porta="+linked);
  if(!linked)yield break;
  Game.Instance.gameMode=Game.GameMode.PLAY;Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default;
  var hinges=PivosPorta(porta);
  if(hinges.Length==0){Prova(false,"cafe porta nativa: abre e fecha","Door.hinges/modelToMove ausente no molde colocado");yield break;}
  var a0=hinges[0].localRotation;var cr=AccessTools.Method(typeof(Door),"OpenDoor",Type.EmptyTypes)?.Invoke(porta,new object[0]) as IEnumerator;
  if(cr==null){Prova(false,"cafe porta nativa: abre e fecha","corrotina nativa ausente");yield break;}
  StartCoroutine(cr); float peak=0f;float t0=Time.realtimeSinceStartup;
  while(Time.realtimeSinceStartup-t0<4f){peak=Mathf.Max(peak,Quaternion.Angle(a0,hinges[0].localRotation));yield return null;}
  var fim=Quaternion.Angle(a0,hinges[0].localRotation);
  Prova(peak>60f&&fim<4f,"cafe porta nativa: abre e fecha","pico="+peak+" fim="+fim+"; não valida passagem, orientação ou painel importado");
 }
 IEnumerator ProvaCornetaCurta(){`);
 one('if(Environment.GetCommandLineArgs().Contains("-ripCornetaSmoke"))yield return Etapa("corneta real curta",ProvaCornetaCurta(),30);','if(Environment.GetCommandLineArgs().Contains("-ripCornetaSmoke")){yield return Etapa("corneta real curta",ProvaCornetaCurta(),30);yield return Etapa("cafe porta nativa",ProvaPortaCafe(),24);}');
 one("public class Arena",LIMITES+"\npublic class Arena");
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:rel,before:S.digest(orig),proposed:s}]};
}
module.exports={generate,LIMITES,MATH};