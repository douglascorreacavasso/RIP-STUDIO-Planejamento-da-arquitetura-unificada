"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
public sealed class CornetaSessaoRIP {
 public bool Ativa { get; private set; }
 public int Restam {get; private set;} public int Criados {get; private set;}
 public int Presentes { get {return vivos.Count;} }
 public const int Estoque = 20, Armadilha = 2;
 readonly System.Collections.Generic.HashSet<int> vivos=new System.Collections.Generic.HashSet<int>();
 Action repor; int falhas;
 public bool Abrir(int carga,Action ativar,Action desfazer){
  if(Ativa||(carga!=200&&carga!=500)||ativar==null||desfazer==null)return false;
  vivos.Clear();Criados=0;Restam=carga;falhas=0;repor=desfazer;Ativa=true;
  try{ativar();return true;}catch{Parar();throw;}
 }
 public int ProximoNivel(){return (Criados%3)+1;}
 public int Gerar(Func<int,int?> f,int max){
  if(!Ativa||max<1||f==null)return 0;int feitos=0;
  try {
   for(int t=0;t<Math.Min(2,max)&&Restam>0&&Ativa;t++){
    var id=f(ProximoNivel());
    if(!id.HasValue||!vivos.Add(id.Value)){if(++falhas>=3)Parar();continue;}
    Restam--;Criados++;feitos++;falhas=0;
   }
   return feitos;
  }catch{Parar();throw;}
 }
 public void Saiu(int id){if(!Ativa)return;vivos.Remove(id);if(Restam==0&&vivos.Count==0)Parar();}
 public void Parar(){
  if(!Ativa)return;
  var undo=repor;Ativa=false;Restam=0;vivos.Clear();repor=null;
  undo?.Invoke();
 }
 public static int Multiplicar(int valor,int fator){
  if(valor<0||fator<1||valor>int.MaxValue/fator)return valor;
  return valor*fator;
 }
}
`;
const RUNTIME=`
public sealed class CornetaCloneRIP : MonoBehaviour {
 static CornetaCloneRIP atual;
 readonly CornetaSessaoRIP sessao=new CornetaSessaoRIP();
 readonly Dictionary<Trap,int> snap=new Dictionary<Trap,int>();
 readonly Dictionary<int,Hero> lote=new Dictionary<int,Hero>();
 Game g; float tick,limite; bool escolha; Texture2D icone;
 public static bool EstoqueAtivo(){return atual!=null&&atual.sessao.Ativa&&Game.Instance==atual.g;}
 public static void Preparar(){
  // Explicit laboratory opt-in; no change on a normal launch or a regular arena pass.
  if(Arena.Ativa||!Environment.GetCommandLineArgs().Contains("-ripCornetaLab")||atual!=null)return;
  var obj=new GameObject("RIP_Corneta_Laboratorio");obj.hideFlags=HideFlags.HideAndDontSave;
  UnityEngine.Object.DontDestroyOnLoad(obj);atual=obj.AddComponent<CornetaCloneRIP>();
 }
 void Awake(){
  icone=new Texture2D(16,16,TextureFormat.RGBA32,false);icone.filterMode=FilterMode.Point;
  var bg=new Color(0.13f,0.20f,0.23f);var amarelo=new Color(1f,.72f,.19f);
  for(int y=0;y<16;y++)for(int x=0;x<16;x++){
   int dx=2*x-15,dy=2*y-15;bool disco=dx*dx+dy*dy<=225;
   bool bocal=x>=7&&x<=11&&Math.Abs(y-8)<=x-7;bool cabo=x>=4&&x<=7&&y>=7&&y<=8;
   icone.SetPixel(x,y,!disco?Color.clear:bocal||cabo?amarelo:bg);
  }
  icone.Apply();
 }
 void OnGUI(){
  if(Game.Instance==null||GameManager.state.ToString()!="IN_GAME")return;
  if(GUI.Button(new Rect(12,110,46,46),icone))escolha=!escolha;
  if(escolha&&!sessao.Ativa){
   if(GUI.Button(new Rect(62,108,112,32),"200 herois"))Comecar(200);
   if(GUI.Button(new Rect(62,143,112,32),"500 herois"))Comecar(500);
  }else if(sessao.Ativa){
   GUI.Label(new Rect(62,108,260,32),"Corneta "+sessao.Criados+" / em jogo: "+sessao.Presentes);
   if(GUI.Button(new Rect(62,143,150,32),"Cancelar e restaurar"))Parar();
  }
 }
 void Comecar(int carga){
  if(sessao.Ativa||Game.Instance==null||Game.Instance.heroGenerator==null||Dungeon.Instance==null)return;
  g=Game.Instance;escolha=false;lote.Clear();limite=Time.realtimeSinceStartup+480f;
  try{sessao.Abrir(carga,()=>{Game.e_heroLeave+=Saiu;AtualizarArmadilhas();},Restaurar);}
  catch(Exception e){Plugin.Log.LogWarning("RIP Corneta: preflight "+e.GetType().Name);}
 }
 void AtualizarArmadilhas(){
  if(Dungeon.Instance==null||Dungeon.Instance.objects==null||Dungeon.Instance.objects.all==null)return;
  foreach(var t in Dungeon.Instance.objects.all.OfType<Trap>()){
   if(t==null||snap.ContainsKey(t))continue;
   snap.Add(t,t.damage);t.damage=CornetaSessaoRIP.Multiplicar(t.damage,CornetaSessaoRIP.Armadilha);
  }
 }
 void Saiu(Hero h){if(!sessao.Ativa||h==null)return;var id=h.GetInstanceID();if(lote.Remove(id))sessao.Saiu(id);}
 void Restaurar(){
  Game.e_heroLeave-=Saiu;
  try{foreach(var v in snap)if(v.Key!=null)v.Key.damage=v.Value;}
  finally{snap.Clear();lote.Clear();g=null;}
 }
 void Parar(){try{sessao.Parar();}catch(Exception e){Plugin.Log.LogWarning("RIP Corneta: restauracao "+e.GetType().Name);}}
 void OnDisable(){Parar();}
 void OnDestroy(){Parar();if(atual==this)atual=null;if(icone!=null)UnityEngine.Object.Destroy(icone);}
 void Update(){
  if(!sessao.Ativa)return;
  if(Game.Instance!=g||GameManager.state.ToString()!="IN_GAME"||Time.realtimeSinceStartup>limite){Parar();return;}
  if(Time.unscaledTime<tick)return;tick=Time.unscaledTime+0.2f;
  try{
   AtualizarArmadilhas();
   foreach(var v in lote.ToArray())if(v.Value==null||!v.Value.isAlive){lote.Remove(v.Key);sessao.Saiu(v.Key);}
   sessao.Gerar(nivel=>{
    var h=g.heroGenerator.SpawnHeroWithLevel(nivel);
    if(h==null)return null;var id=h.GetInstanceID();
    if(lote.ContainsKey(id))return null;lote[id]=h;return id;
   },2);
  }catch(Exception e){Plugin.Log.LogWarning("RIP Corneta: partida nativa indisponivel "+e.GetType().Name);Parar();}
 }
}
[HarmonyPatch(typeof(Campfire),"get_dailyStock")] static class P_RipCornetaAlimento {
 static void Postfix(ref int __result){if(CornetaCloneRIP.EstoqueAtivo())__result=CornetaSessaoRIP.Multiplicar(__result,CornetaSessaoRIP.Estoque);}
}
`;
const MATH=`
using System;
using System.Collections.Generic;
class Provas {
 static int n;
 static void A(bool ok){if(!ok)throw new Exception("Caso "+(n+1));n++;}
 static void Main(){
  var s=new CornetaSessaoRIP();int stock=7,trap=9,restored=0,c=0;var levels=new List<int>();
  Action up=()=>{stock=CornetaSessaoRIP.Multiplicar(stock,20);trap=CornetaSessaoRIP.Multiplicar(trap,2);};
  Action undo=()=>{stock=7;trap=9;restored++;};
  A(!s.Abrir(199,up,undo));A(s.Abrir(200,up,undo)&&s.Restam==200&&stock==140&&trap==18);A(!s.Abrir(500,up,undo));
  A(s.Gerar(k=>{levels.Add(k);return ++c;},30)==2&&s.Restam==198);
  while(s.Restam>0)s.Gerar(k=>{levels.Add(k);return ++c;},2);
  A(s.Criados==200&&s.Presentes==200&&s.Ativa&&levels[0]==1&&levels[1]==2&&levels[2]==3&&levels[199]==2);
  s.Saiu(800);A(s.Presentes==200);
  for(int i=1;i<=199;i++)s.Saiu(i);A(s.Ativa&&s.Presentes==1&&stock==140);
  s.Saiu(200);A(!s.Ativa&&stock==7&&trap==9&&restored==1);
  s.Parar();A(restored==1);
  A(s.Abrir(500,up,undo)&&s.Restam==500);s.Gerar(_=>null,2);s.Gerar(_=>null,2);A(!s.Ativa&&restored==2&&trap==9);
  bool caught=false;try{s.Abrir(200,()=>{stock=21;throw new Exception();},undo);}catch{caught=true;}
  A(caught&&!s.Ativa&&restored==3&&stock==7);
  A(CornetaSessaoRIP.Multiplicar(int.MaxValue,20)==int.MaxValue&&CornetaSessaoRIP.Multiplicar(-1,2)==-1);
  Console.WriteLine(n+"/13 provas puras, sem Unity");
 }}
`;
function generate(root,request){
 if(request!=="corneta-lab-v1")throw Error("Receita da Corneta desconhecida.");
 const base=fs.realpathSync(root),rel="gerado/Plugin.cs",f=p.join(base,rel);
 if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");
 const raw=fs.readFileSync(f);let s=raw.toString("utf8");
 const p0="if(Arena.Ativa) Arena.Ligar(); Log.LogInfo(";
 if(s.split(p0).length!==2)throw Error("Ancora do modulo de partida divergente.");
 s=s.replace(p0,()=> "if(Arena.Ativa) Arena.Ligar(); CornetaCloneRIP.Preparar(); Log.LogInfo(");
 const a="public class Chama : MonoBehaviour";
 if(s.split(a).length!==2)throw Error("Ancora da Corneta ausente.");
 s=s.replace(a,()=>LIMITES+"\n"+RUNTIME+"\n"+a);
 return {schema:S.KIND,group:"corneta",files:[{path:rel,before:S.digest(raw),proposed:s}]};
}
module.exports={generate,LIMITES,MATH};
