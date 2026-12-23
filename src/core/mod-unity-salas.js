/* Código C# dos CÔMODOS 3D do mod: cenário vira sala do jogo, medida pela porta normal do jogo, com portas que já vêm
   prontas, lugares para sentar, luz de vela, janela e portas que transportam. Fonte legível: é exatamente o Salas.cs gerado. */
(function(){const codigo=String.raw`// Gerado pelo RIP (core/mod-unity-salas.js). Não edite à mão: edite mod.json e gere de novo pelo RIP.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using HarmonyLib; using UnityEngine; using Newtonsoft.Json.Linq;

namespace RipMod {
using GridObjects = Pooling.GridObjects;
public class PortaSala { public int Lado, Cel; public float Centro; public bool Propria; public string Peca=""; }
public class SalaDados {
 public int Id; public string Nome, Modelo, Folha; public Vector2 Tam; public float Altura, AlturaPorta; public bool Corredor, Teleporte, Encaixe, Fixas, Vela, Janela, Descanso; public float Cura=2f, Comida=5f; public JObject J;
 public List<PortaSala> Portas=new List<PortaSala>(); public int W, D; public float K, Muro; float[] xa, xb, za, zb;
 public int IdPorta { get { return Id*10+1; } } public int IdDescanso { get { return Id*10+2; } }
 static float[] F(JToken t){ return t==null?new float[0]:t.Select(x=>(float)x).ToArray(); }
 public static SalaDados Ler(JObject j){
  var a=(JObject)j["anatomia"]; var t=F(a["tam"]); var s=new SalaDados{J=a,Id=(int)j["id"],Nome=(string)j["nome"],Modelo=(string)a["modelo"],Folha=(string)a["folha"]??"",Tam=new Vector2(t[0],t[1]),Altura=(float)a["altura"],AlturaPorta=(float)a["alturaPorta"],Corredor=(bool)a["corredor"],Teleporte=(bool)a["teleporte"],Encaixe=(bool?)j["encaixe"]??false,Fixas=(bool?)j["portasFixas"]??false,Vela=(bool?)j["vela"]??false,Janela=(bool?)j["janela"]??false,Descanso=(bool?)j["descanso"]??false,Cura=(float?)j["cura"]??2f,Comida=(float?)j["comida"]??5f};
  foreach(var p in a["portas"]) s.Portas.Add(new PortaSala{Lado=(int)p["lado"],Centro=(float)p["centro"],Propria=(bool)p["propria"],Peca=(string)p["peca"]??""}); return s;
 }
 /* a escala sai da porta: porta do cenário = porta normal do jogo. Depois a sala é arredondada para quadrados inteiros,
    e cada porta do cenário é levada para o centro do quadrado mais perto. */
 public void Medir(float alturaJogo,float muro){
  K=alturaJogo/Mathf.Max(1e-4f,AlturaPorta); Muro=muro; W=Mathf.Max(3,Mathf.RoundToInt(Tam.x*K+0.1f)); D=Mathf.Max(3,Mathf.RoundToInt(Tam.y*K+0.1f)); Eixo(new[]{0,2},Tam.x,W,out xa,out xb); Eixo(new[]{1,3},Tam.y,D,out za,out zb);
 }
 void Eixo(int[] lados,float L,int N,out float[] a,out float[] b){
  float s=N/L; var c=Portas.Where(p=>lados.Contains(p.Lado)).Select(p=>p.Centro).OrderBy(x=>x).ToList(); var g=new List<float>(); foreach(var x in c) if(g.Count==0||(x-g[g.Count-1])*s>0.9f) g.Add(x);
  var alvo=g.Select(x=>Mathf.Clamp(Mathf.FloorToInt(x*s),0,N-1)).ToList(); for(int i=1;i<alvo.Count;i++) if(alvo[i]<alvo[i-1]+2) alvo[i]=alvo[i-1]+2;
  if(alvo.Count>0&&alvo[alvo.Count-1]>N-1){ alvo[alvo.Count-1]=N-1; for(int i=alvo.Count-2;i>=0;i--) if(alvo[i]>alvo[i+1]-2) alvo[i]=alvo[i+1]-2; }
  foreach(var p in Portas) if(lados.Contains(p.Lado)){ int k=0; for(int i=1;i<g.Count;i++) if(Mathf.Abs(g[i]-p.Centro)<Mathf.Abs(g[k]-p.Centro)) k=i; p.Cel=Mathf.Clamp(alvo[k],0,N-1)+1; }
  var A=new List<float>{0f}; var B=new List<float>{0.05f}; for(int i=0;i<g.Count;i++) if(alvo[i]>=0&&g[i]>L*0.02f&&g[i]<L*0.98f){ A.Add(g[i]); B.Add(alvo[i]+0.5f); } A.Add(L); B.Add(N-0.05f); a=A.ToArray(); b=B.ToArray();
 }
 static float Mapa(float x,float[] a,float[] b){ int i=0; while(i<a.Length-2&&x>a[i+1]) i++; return b[i]+(x-a[i])*(b[i+1]-b[i])/Mathf.Max(1e-5f,a[i+1]-a[i]); }
 public float X(float x){ return 1f+Mapa(x,xa,xb); } public float Z(float z){ return 1f+Mapa(z,za,zb); } /* até a porta, a medida é a da porta; o que passa dela é encolhido para caber debaixo do topo do muro do jogo */
 public float Y(float y){ float d=AlturaPorta*1.02f, lim=Mathf.Max(d*K,Muro-0.06f); return (y<=d||Muro<=0||Altura*K<=lim?y*K:d*K+(y-d)*(lim-d*K)/Mathf.Max(1e-4f,Altura-d))+0.02f; }
 public Vector3 P(JToken t){ var f=F(t); return new Vector3(X(f[0]),Y(f[1]),Z(f[2])); }
 public Vector2Int Tamanho { get { return new Vector2Int(W+2,D+2); } }
 public Vector2Int CelLocal(PortaSala p){ return p.Lado==0?new Vector2Int(p.Cel,0):p.Lado==1?new Vector2Int(0,p.Cel):p.Lado==2?new Vector2Int(p.Cel,D+1):new Vector2Int(W+1,p.Cel); }
 public static int AnguloFora(int lado){ return lado==0?180:lado==1?270:lado==2?0:90; }
}

public static class Salas {
 public static readonly Dictionary<int,SalaDados> PorId=new Dictionary<int,SalaDados>(); public static readonly Dictionary<int,string> Ocultos=new Dictionary<int,string>(); static bool lido; public static Door Normal; public static Bounds FolhaNormal;
 public static void LerConfig(){ if(lido) return; lido=true; var f=Path.Combine(Plugin.Pasta,"rip-salas.json"); if(!File.Exists(f)) return; foreach(var j in JArray.Parse(File.ReadAllText(f))){ var s=SalaDados.Ler((JObject)j); PorId[s.Id]=s; } }
 public static int Ang(Quaternion q){ return ((Mathf.RoundToInt(q.eulerAngles.y/90f)*90)%360+360)%360; }
 public static Vector2Int Gira(Vector2Int v,int ang){ var r=Preview.Rotation.RotateVector(new Vector2(v.x,v.y),ang); return new Vector2Int(Mathf.RoundToInt(r.x),Mathf.RoundToInt(r.y)); }
 /* a porta normal do jogo: a mais simples, de um quadrado, liberada e barata (nunca a de chefe) */
 public static Door PortaNormal(){
  if(Normal!=null) return Normal;
  var l=GridObjects.all.OfType<Door>().Where(d=>d!=null&&d.GetType()==typeof(Door)&&!Itens.PorId.ContainsKey(d.info.id)&&!Ocultos.ContainsKey(d.info.id)&&d.hinges!=null&&d.hinges.Count>0).OrderBy(d=>d.size.x*d.size.y).ThenBy(d=>d.info.unlocked?0:1).ThenBy(d=>d.info.price).ThenBy(d=>d.info.id).ToList();
  foreach(var d in l) Plugin.Log.LogInfo("RIP: porta candidata "+d.name+" id "+d.info.id+" tamanho "+d.size+" preço "+d.info.price+" liberada "+d.info.unlocked+" folha "+Folha(d).size);
  Normal=l.FirstOrDefault(); if(Normal!=null) FolhaNormal=Folha(Normal); return Normal;
 }
 public static Bounds Folha(Door d){ bool tem=false; var b=new Bounds(Vector3.zero,Vector3.zero); foreach(var h in d.hinges){ if(h==null||h.modelToMove==null) continue; var x=RModelo.Caixa(h.modelToMove.gameObject,d.transform,false); if(x.size.sqrMagnitude<1e-6f) continue; if(!tem){ b=x; tem=true; } else b.Encapsulate(x); } return b; }
 static float muro=-1; /* altura do muro da masmorra, medida na peça do próprio jogo */
 public static float AlturaMuro(){ if(muro>=0) return muro; muro=0; try{ var w=GridObjects.all.OfType<Room>().Where(r=>r!=null&&r.wallPrefab!=null&&!Itens.PorId.ContainsKey(r.info.id)).OrderBy(r=>r.info.price).Select(r=>r.wallPrefab).First(); muro=RModelo.Caixa(w,w.transform,false).max.y; if(muro<0.2f){ var x=w.GetComponent<Wall>(); muro=x.normalWallMesh.bounds.max.y; } }catch(Exception e){ Plugin.Log.LogWarning("RIP: não medi o muro: "+e.Message); } Plugin.Log.LogInfo("RIP: muro do jogo tem "+muro.ToString("0.00")+" de altura"); return muro; }
 /* por que não cabe aqui: o jogo só diz "posição inválida" */
 static string ultimaDica="", chaveDica=""; static float dicaAte=0;
 public static string DicaEncaixe(GridObject g,Vector2Int centro,Quaternion rot){ SalaDados s; if(!PorId.TryGetValue(g.info.id,out s)) return ""; int ang=Ang(rot); var k=g.info.id+":"+centro.x+":"+centro.y+":"+ang; if(k==chaveDica&&Time.unscaledTime<dicaAte)return ultimaDica; chaveDica=k;dicaAte=Time.unscaledTime+0.4f;ultimaDica=" Nenhuma parede compatível encontrada perto."; for(int r=0;r<=5;r++) for(int x=-r;x<=r;x++) for(int y=-r;y<=r;y++){if(Math.Max(Math.Abs(x),Math.Abs(y))!=r)continue; foreach(int a in new[]{ang,(ang+90)%360,(ang+180)%360,(ang+270)%360}){var pos=centro+new Vector2Int(x,y); if(CabeSala(s,pos,a,false)){ ultimaDica=" Tente célula "+pos+" com rotação "+a+"° (R)."; return ultimaDica; } }}return ultimaDica; }
 public static string Motivo(PreviewObject o){
  var g=o.objectPrefab; if(g==null||g.info==null||!(Itens.PorId.ContainsKey(g.info.id)||Ocultos.ContainsKey(g.info.id))) return null; var oc=Preview.Position.GetOccupiedCells(o.position,g.size,o.rotation);
  if(oc.Item1.Any(c=>!Chao.IsInGrid(c)||Chao.GetCellFromGridPosition(c)==null)) return "Fora do terreno da masmorra";
  if(g is Room){ int comum=0; foreach(var c in oc.Item1){ bool borda=c.x==oc.Item2.x||c.x==oc.Item3.x||c.y==oc.Item2.y||c.y==oc.Item3.y; int n=Chao.GetCellFromGridPosition(c).GetRoomsCellIsIn().Count; if(!borda&&n>0) return "Está por cima de outra sala. Este cômodo usa parede compartilhada."+DicaEncaixe(g,o.position,o.rotation); if(borda&&Preview.Room.IsPartOfAnotherRoomPerimeter(Chao,c)) comum++; }
   if(comum<3) return "Encoste este cômodo na parede de uma sala."+DicaEncaixe(g,o.position,o.rotation); return "Vire a porta para a parede da sala: aperte R"; }
  if(g is Door) return "Esta porta vai numa parede reta que ainda não tem porta";
  if(oc.Item1.Any(c=>!Preview.Room.IsInsideRoom(Chao,c))) return "Este item vai dentro de uma sala, sem encostar na parede"; return null;
 }
 public static Renderer Tinta(GameObject go){ return go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null&&r.sharedMaterial.HasProperty("_BaseMap")&&!RModelo.Pular(r))??go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null&&!RModelo.Pular(r)); }

 public static void Aplicar(GameObject go,ItemNovo it){
  LerConfig(); SalaDados s; var room=go.GetComponent<Room>(); if(room==null||!PorId.TryGetValue(it.Id,out s)){ Plugin.Log.LogError("RIP: cômodo sem dados: "+it.Nome); return; }
  var porta=PortaNormal(); if(porta==null){ Plugin.Log.LogError("RIP: o jogo não tem porta normal"); return; }
  s.Medir(FolhaNormal.size.y,AlturaMuro()); room.size=s.Tamanho; room.placeable=true;
  var mdl=RModelo.Ler(s.Modelo); if(mdl==null) return; var tinta=Tinta(porta.gameObject);
  var dec=new GameObject("RIP_Decor"); dec.layer=go.layer; dec.transform.SetParent(go.transform,false); var m=mdl.Montar(dec.transform,tinta!=null?tinta.sharedMaterial:null); var an=m.GetComponent<AnimadorRip>(); if(an!=null) UnityEngine.Object.DestroyImmediate(an);
  foreach(var mf in m.GetComponentsInChildren<MeshFilter>(true)){ var me=mf.sharedMesh; var v=me.vertices; for(int i=0;i<v.Length;i++) v[i]=new Vector3(s.X(v[i].x)-0.5f,s.Y(v[i].y),s.Z(v[i].z)-0.5f); me.vertices=v; me.RecalculateBounds(); var r=mf.GetComponent<MeshRenderer>(); if(r!=null){ if(r.sharedMaterial.HasProperty("_Cull")) r.sharedMaterial.SetFloat("_Cull",0f); if(s.Vela&&Brilha(r.sharedMaterial)) r.sharedMaterial.SetColor("_EmissionColor",new Color(1.5f,0.85f,0.34f)); } }
  /* folhas das portas que transportam: giram na dobradiça */
  foreach(Transform t in m.transform){ if(!t.name.StartsWith("RIP_PORTA_")) continue; var ms=t.GetComponentsInChildren<MeshFilter>(true); if(ms.Length==0) continue; var b=ms[0].sharedMesh.bounds; foreach(var x in ms) b.Encapsulate(x.sharedMesh.bounds); var piv=b.size.x>b.size.z?new Vector3(b.min.x,0,b.center.z):new Vector3(b.center.x,0,b.min.z); foreach(var x in ms){ var v=x.sharedMesh.vertices; for(int i=0;i<v.Length;i++) v[i]-=piv; x.sharedMesh.vertices=v; x.sharedMesh.RecalculateBounds(); } t.localPosition=piv; }
  var c=go.AddComponent<SalaRip>(); c.id=s.Id; c.decor=dec.transform;
  if(s.Fixas) CriarPorta(s,porta); if(s.Descanso) CriarDescanso(s);
  Plugin.Log.LogInfo("RIP: "+s.Nome+" virou cômodo de "+s.Tamanho+" (porta do cenário "+s.AlturaPorta.ToString("0.00")+" = porta do jogo "+FolhaNormal.size.y.ToString("0.00")+", escala "+s.K.ToString("0.000")+", "+s.Portas.Count+" portas)");
 }
 public static bool Brilha(Material m){ return m!=null&&m.HasProperty("_EmissionColor")&&m.IsKeywordEnabled("_EMISSION")&&m.GetColor("_EmissionColor").maxColorComponent>0.5f; }
 static GameObject Clonar(GridObject b,int id,string nome){ var go=UnityEngine.Object.Instantiate(b.gameObject,Itens.Guarda); go.name="RIP_"+id; var g=go.GetComponent<GridObject>(); g.info.id=id; g.info.price=0; g.info.unlocked=true; g.placeable=false; Ocultos[id]=nome; return go; }
 static void CriarPorta(SalaDados s,Door b){
  var go=Clonar(b,s.IdPorta,"Porta de "+s.Nome); var d=go.GetComponent<Door>();
  if(s.Folha.Length>0&&d.hinges.Count==1){ var mdl=RModelo.Ler(s.Folha); if(mdl!=null){ var alvo=d.hinges[0].modelToMove; var f=Folha(d); var t=Tinta(go); foreach(var r in alvo.GetComponentsInChildren<Renderer>(true)) if(!RModelo.Pular(r)) r.enabled=false;
   var m=mdl.Montar(go.transform,t!=null?t.sharedMaterial:null); var an=m.GetComponent<AnimadorRip>(); if(an!=null) UnityEngine.Object.DestroyImmediate(an); bool dX=f.size.x>=f.size.z; m.transform.localRotation=Quaternion.Euler(0,dX?0:90,0); m.transform.localScale=new Vector3(dX?f.size.x:f.size.z,f.size.y,f.size.y); m.transform.localPosition=new Vector3(f.center.x,f.min.y,f.center.z); foreach(var r in m.GetComponentsInChildren<MeshRenderer>(true)) if(r.sharedMaterial.HasProperty("_Cull")) r.sharedMaterial.SetFloat("_Cull",0f); m.transform.SetParent(alvo,true); } }
  Itens.Publicar(d,s.IdPorta);
 }
 static void CriarDescanso(SalaDados s){
  var b=GridObjects.all.Where(g=>g!=null&&g.placementType==GridObject.PlacementType.InRoom&&g.GetComponent<Campfire>()!=null&&!Ocultos.ContainsKey(g.info.id)).OrderBy(g=>g.info.unlocked?0:1).ThenBy(g=>g.info.price).FirstOrDefault(); if(b==null){ Plugin.Log.LogError("RIP: o jogo não tem acampamento para servir de base"); return; }
  var go=Clonar(b,s.IdDescanso,"Descanso: "+s.Nome); var g0=go.GetComponent<GridObject>(); g0.size=Vector2Int.one; g0.info.luminosity=s.W+s.D+6; var c=go.GetComponent<Campfire>(); var o=b.GetComponent<Campfire>();
  foreach(var r in go.GetComponentsInChildren<Renderer>(true)) if(r.GetComponentInParent<SittingSpot>(true)==null) r.enabled=false; foreach(var x in go.GetComponentsInChildren<Collider>(true)) UnityEngine.Object.DestroyImmediate(x); var alvoInteracao=go.AddComponent<BoxCollider>(); alvoInteracao.isTrigger=true; alvoInteracao.center=new Vector3(0,0.5f,0); alvoInteracao.size=new Vector3(0.4f,1f,0.4f); foreach(var x in go.GetComponentsInChildren<Light>(true)) x.enabled=false; foreach(var x in go.GetComponentsInChildren<ParticleSystem>(true)) if(x.gameObject!=go) x.gameObject.SetActive(false);
  var est=Traverse.Create(c).Field("_dailyStock"); int e0=est.GetValue<int>(); est.SetValue(Mathf.RoundToInt(Mathf.Max(1,e0)*s.Comida)); c.energyPerInterval=Mathf.RoundToInt(o.energyPerInterval*s.Cura); c.healPerInterval=Mathf.Max(1,Mathf.RoundToInt(o.healPerInterval*s.Cura));
  var spots=go.GetComponentsInChildren<SittingSpot>(true).ToList(); int n=s.J["assentos"].Count(); if(n>0&&spots.Count>0){ while(spots.Count<n) spots.Add(UnityEngine.Object.Instantiate(spots[0].gameObject,spots[0].transform.parent).GetComponent<SittingSpot>()); while(spots.Count>n){ UnityEngine.Object.DestroyImmediate(spots[spots.Count-1].gameObject); spots.RemoveAt(spots.Count-1); } }
  c.sittingSpots.Clear(); var dr=go.AddComponent<DescansoRip>(); dr.sala=s.Id; Itens.Publicar(g0,s.IdDescanso);
  Plugin.Log.LogInfo("RIP: descanso de "+s.Nome+": "+spots.Count+" lugares, comida "+e0+" → "+est.GetValue<int>()+", energia "+o.energyPerInterval+" → "+c.energyPerInterval+", cura "+o.healPerInterval+" → "+c.healPerInterval);
 }
 public static bool Pronto { get { return GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Dungeon.Instance!=null&&(!Game.loadedGame||Modelos.SaveCarregado); } }
 public static FloorGrid Chao { get { return Dungeon.Instance.objects.grid as FloorGrid; } }
 /* a parede inteira de um dos lados de outra sala tem de receber a porta: a célula da porta fica na parede, não no canto */
 public static bool PortaEncaixa(SalaDados s,Vector2Int p,int ang){
  foreach(var d in s.Portas){ if(!d.Propria&&s.Portas.Any(x=>x.Propria)) continue; var c=p+Gira(s.CelLocal(d),ang); var cel=Chao.GetCellFromGridPosition(c); if(cel==null) continue; var w=cel.cellObject as Wall; if(w==null||w.HasDoor()) continue;
   var fora=c+Gira(Vector2Int.up,(SalaDados.AnguloFora(d.Lado)+ang)%360); if(cel.GetRoomsCellIsIn().Any(r=>r.cells.Count>0&&fora.x>r.startPosition.x&&fora.x<r.endPosition.x&&fora.y>r.startPosition.y&&fora.y<r.endPosition.y)) return true; }
  return false;
 }
 public static bool SemContato(SalaDados s,Vector2Int p,int ang){ var o=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,ang,0)); return o.Item1.All(c=>Chao.IsInGrid(c)&&Chao.GetCellFromGridPosition(c)!=null&&Chao.GetCellFromGridPosition(c).GetRoomsCellIsIn().Count==0&&Chao.GetCellFromGridPosition(c).cellObject==null); }
 public static bool CabeSala(SalaDados s,Vector2Int p,int ang,bool solta){
  var oc=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,ang,0)); int comum=0; foreach(var c in oc.Item1){ if(!Chao.IsInGrid(c)) return false; var cel=Chao.GetCellFromGridPosition(c); if(cel==null) return false; bool borda=c.x==oc.Item2.x||c.x==oc.Item3.x||c.y==oc.Item2.y||c.y==oc.Item3.y; var rs=cel.GetRoomsCellIsIn(); if(!borda&&rs.Count>0) return false; if(borda&&rs.Count>0){ if(!rs.Any(r=>c.x==r.startPosition.x||c.x==r.endPosition.x||c.y==r.startPosition.y||c.y==r.endPosition.y)) return false; comum++; } }
  return (comum>=3&&(solta||PortaEncaixa(s,p,ang)))||(solta&&SemContato(s,p,ang));
 }
 public static bool Fixa(GridObject g){ return g!=null&&g.info!=null&&Ocultos.ContainsKey(g.info.id)&&g is Door; }
 public static void Aviso(string t){ try{ FloatingTextGenerator.Instance.CreateUIFloatingText(t,Input.mousePosition+Vector3.up*85f,FloatingText.Type.NEGATIVE); }catch{} }
}

/* vive em cada cômodo construído (e na prévia dele) */
public class SalaRip : MonoBehaviour {
 public int id; public Transform decor; Room room; float prox; bool montada; Vector2Int ultP=new Vector2Int(-999,0); int ultA=-1; readonly List<Transform> pontos=new List<Transform>();
 class Visita { public float entrou, quando=-99, visto; public int vezes; } readonly Dictionary<Hero,Visita> visitas=new Dictionary<Hero,Visita>(); public int Transportes; float proxPortal;
 public SalaDados D { get { SalaDados d; Salas.PorId.TryGetValue(id,out d); return d; } }
 public int Ang { get { return Salas.Ang(Sala.GetRotation()); } } public Room Sala { get { if(room==null) room=GetComponent<Room>(); return room; } }
 public Vector2Int Base { get { if(Sala.isBuilt) return Sala.buildPosition; var p=GetComponentInParent<PreviewObject>(); return p!=null?p.position:Vector2Int.zero; } }
 public Vector3 Mundo(Vector3 l){ var o=Salas.Chao.GetGridMetrics().worldPosGridBottomLeft; var b=Base; return o+new Vector3(b.x+0.5f,0,b.y+0.5f)+Quaternion.Euler(0,Ang,0)*new Vector3(l.x-0.5f,l.y,l.z-0.5f); }
 public Vector2Int Cel(PortaSala p){ return Base+Salas.Gira(D.CelLocal(p),Ang); }
 public Wall Parede(PortaSala p){ var c=Salas.Chao.GetCellFromGridPosition(Cel(p)); return c!=null?c.cellObject as Wall:null; }
 public Quaternion Fora(PortaSala p){ return Quaternion.Euler(0,(SalaDados.AnguloFora(p.Lado)+Ang)%360,0); }
 public Vector3 Dentro(PortaSala p,float passo=1f){ var c=D.CelLocal(p); return Mundo(new Vector3(c.x+0.5f,0.05f,c.y+0.5f))-Fora(p)*Vector3.forward*passo; }
 void Posicionar(){ if(decor==null||Salas.Chao==null) return; decor.SetPositionAndRotation(Mundo(new Vector3(0.5f,0,0.5f)),Quaternion.Euler(0,Ang,0)); bool baixa=D.Corredor&&Dungeon.Instance.rooms.lowerWalls; decor.localScale=new Vector3(1,baixa?0.3f:1f,1); }
 void LateUpdate(){ if(D==null||Dungeon.Instance==null) return; Seguro.Rodar("posição do cômodo",Posicionar); }
 public void Ja(){ prox=0; }
 void Update(){
  if(D==null||!Sala.isBuilt||Sala.cells.Count==0) return; if(D.Teleporte&&Time.time>=proxPortal){ proxPortal=Time.time+0.25f; Seguro.Rodar("portas que transportam",Portais); }
  if(Time.unscaledTime<prox||!Salas.Pronto) return; prox=Time.unscaledTime+0.5f; Seguro.Rodar("cômodo",Revisar);
 }
 public void Revisar(){
  if(!montada){ montada=true; Montar(); }
  if(D.Fixas) foreach(var p in D.Portas){ var w=Parede(p); if(w==null||w.HasDoor()||w.IsCorner()) continue; if(D.Encaixe&&Salas.Chao.GetCellFromGridPosition(Cel(p)).GetRoomsCellIsIn().Count<1) continue; Erguer(D.IdPorta,Cel(p),Fora(p)); }
  if(D.Descanso){ var g=Sala.allObjects.FirstOrDefault(o=>o!=null&&o.info.id==D.IdDescanso); if(g==null&&GridObjects.byID.ContainsKey(D.IdDescanso)){ var c=Livre(); if(c.HasValue) g=Erguer(D.IdDescanso,c.Value,Quaternion.Euler(0,Ang,0)); } if(g!=null&&(ultP!=Base||ultA!=Ang||g.GetComponent<DescansoRip>().dono!=this)){ ultP=Base; ultA=Ang; g.GetComponent<DescansoRip>().Arrumar(this); } }
  if(D.Teleporte) foreach(var p in D.Portas){ var f=Folha(p); if(f!=null){ var w=Parede(p); bool real=w!=null&&w.HasDoor(); if(f.gameObject.activeSelf==real) f.gameObject.SetActive(!real); } }
 }
 GridObject Erguer(int gid,Vector2Int c,Quaternion q){ GridObject m; if(!GridObjects.byID.TryGetValue(gid,out m)) return null; var g=Salas.Chao.BuildObject(m,c,q,false); if(g!=null&&!Dungeon.Instance.objects.all.Contains(g)) Dungeon.Instance.objects.AddObject(g,true); return g; }
 Vector2Int? Livre(){ var p0=D.Portas.FirstOrDefault(p=>p.Propria)??D.Portas.FirstOrDefault(); var de=p0!=null?(Vector2)D.CelLocal(p0):new Vector2(1,1); var l=new List<Vector2Int>(); for(int x=1;x<=D.W;x++) for(int y=1;y<=D.D;y++) l.Add(new Vector2Int(x,y)); foreach(var c in l.OrderBy(c=>((Vector2)c-de).sqrMagnitude)){ var g=Base+Salas.Gira(c,Ang); var cel=Salas.Chao.GetCellFromGridPosition(g); if(cel!=null&&cel.cellObject==null) return g; } return null; }
 static int camada=-1;
 static int Camada(){ if(camada>=0) return camada; int mask=AstarPath.active.data.gridGraph.collision.mask.value; var w=UnityEngine.Object.FindObjectOfType<Wall>(); int c=w!=null?w.gameObject.layer:0; if((mask&(1<<c))==0){ c=0; for(int i=0;i<32;i++) if((mask&(1<<i))!=0){ c=i; break; } } camada=c; return c; }
 void Montar(){
  var L=new List<Vector3>(); if(D.Vela) foreach(var x in D.J["luzes"]) L.Add(D.P(x)); if(D.Vela&&L.Count==0) foreach(var q in new[]{0.25f,0.75f}) L.Add(new Vector3(1.2f,2f,1+D.D*q));
  if(L.Count>0){ L=L.OrderBy(v=>v.x+v.z*1.01f).ToList(); int n=Mathf.Min(4,L.Count); for(int i=0;i<n;i++){ var parte=L.Skip(i*L.Count/n).Take(Mathf.Max(1,(i+1)*L.Count/n-i*L.Count/n)).ToList(); var c=new Vector3(parte.Average(v=>v.x),parte.Average(v=>v.y),parte.Average(v=>v.z)); c+=(new Vector3(1+D.W/2f,c.y,1+D.D/2f)-c).normalized*0.35f; var go=new GameObject("RIP_LuzVela"); go.transform.SetParent(decor,false); go.transform.localPosition=c-new Vector3(0.5f,0,0.5f); var luz=go.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.66f,0.3f); luz.range=Mathf.Max(D.W,D.D)*1.1f; luz.intensity=1.5f; luz.shadows=LightShadows.None; go.AddComponent<Chama>().luz=luz; } }
  if(D.Janela) foreach(var j in D.J["janelas"].Take(3)){ var go=new GameObject("RIP_LuzJanela"); go.transform.SetParent(decor,false); int e=(int)j["eixo"], s=(int)j["sentido"]; go.transform.localPosition=D.P(j["pos"])-new Vector3(0.5f,0,0.5f); go.transform.localRotation=Quaternion.LookRotation(new Vector3(e==0?s:0,-0.55f,e==2?s:0)); var luz=go.AddComponent<Light>(); luz.type=LightType.Spot; luz.spotAngle=95; luz.color=new Color(1f,0.95f,0.82f); luz.range=Mathf.Max(D.W,D.D)*2f; luz.intensity=4f; luz.shadows=LightShadows.None; }
  int cam=Camada(); bool tem=false; foreach(var b in D.J["bloqueios"]){ var f=b.Select(x=>(float)x).ToArray(); float x0=D.X(f[0]*D.Tam.x), x1=D.X((f[0]+f[2])*D.Tam.x), z0=D.Z(f[1]*D.Tam.y), z1=D.Z((f[1]+f[3])*D.Tam.y); var go=new GameObject("RIP_Movel"); go.layer=cam; go.transform.SetParent(decor,false); go.transform.localPosition=new Vector3((x0+x1)/2f-0.5f,0.6f,(z0+z1)/2f-0.5f); go.AddComponent<BoxCollider>().size=new Vector3(x1-x0,1.2f,z1-z0); tem=true; }
  Posicionar(); if(tem){ Physics.SyncTransforms(); try{ AiSystem.Instance.RecalculatePathfinding(); }catch{} }
 }
 /* ---------- portas que transportam para outra porta do mesmo corredor ---------- */
 public Transform Folha(PortaSala p){ if(p.Peca.Length==0||decor==null) return null; foreach(var t in decor.GetComponentsInChildren<Transform>(true)) if(t.name=="RIP_"+p.Peca) return t; return null; }
 public List<PortaSala> Livres(){ return D.Portas.Where(p=>{ var w=Parede(p); return w==null||!w.HasDoor(); }).ToList(); }
 void Portais(){
  if(Game.Instance==null||Game.Instance.gameMode==Game.GameMode.BUILD) return; var livres=Livres(); if(livres.Count<2) return;
  foreach(var h in Sala.heroesInside.ToList()){ if(h==null||!h.isAlive||h.sitting||h.isBeingCarried) continue; Visita v; if(!visitas.TryGetValue(h,out v)||Time.time-v.visto>8f){ v=new Visita{entrou=Time.time}; visitas[h]=v; } v.visto=Time.time; if(v.vezes>=3||Time.time-v.entrou<0.8f||Time.time-v.quando<5f) continue;
   var perto=livres.OrderBy(p=>Plano(h.transform.position,Dentro(p,0.6f))).First(); if(Plano(h.transform.position,Dentro(perto,0.6f))>1.7f) continue; Transportar(h,perto,livres.Where(p=>p!=perto).ElementAt(UnityEngine.Random.Range(0,livres.Count-1))); v.vezes++; v.quando=Time.time; }
  foreach(var k in visitas.Keys.Where(k=>k==null).ToList()) visitas.Remove(k);
 }
 static float Plano(Vector3 a,Vector3 b){ a.y=b.y=0; return Vector3.Distance(a,b); }
 public void Transportar(Hero h,PortaSala de,PortaSala para){ var d=Dentro(para); d.y=h.transform.position.y; h.transform.position=d; h.transform.rotation=Fora(para)*Quaternion.Euler(0,180,0); try{ h.pathfindingAgent.Teleport(d,true); }catch{} Transportes++; StartCoroutine(Abrir(Folha(de))); StartCoroutine(Abrir(Folha(para))); }
 IEnumerator Abrir(Transform f){ if(f==null) yield break; float t=0; while(t<1.2f&&f!=null){ t+=Time.deltaTime; f.localRotation=Quaternion.Euler(0,Mathf.Sin(Mathf.Clamp01(t/1.2f)*Mathf.PI)*80f,0); yield return null; } if(f!=null) f.localRotation=Quaternion.identity; }
}

/* lugares para sentar: aproveita o acampamento do jogo (comida, energia, animação) nas cadeiras do cenário */
public class DescansoRip : MonoBehaviour {
 public int sala; [NonSerialized] public SalaRip dono; Campfire c; float prox; public float Curado; readonly Dictionary<Entity,Vector3> alturas=new Dictionary<Entity,Vector3>(); readonly List<float> assento=new List<float>(); readonly List<Vector3> locais=new List<Vector3>();
 public Campfire Fogo { get { if(c==null) c=GetComponent<Campfire>(); return c; } }
 public void Arrumar(SalaRip s){ dono=s; assento.Clear(); locais.Clear(); int i=0; var usadas=new HashSet<Pathfinding.GraphNode>(); var porta=s.D.Portas.FirstOrDefault(x=>x.Propria)??s.D.Portas.First(); var origem=AstarPath.active.GetNearest(s.Dentro(porta),Pathfinding.NNConstraint.Walkable).node; foreach(var a in s.D.J["assentos"]){ if(i>=Fogo.sittingSpots.Count) break; var sp=Fogo.sittingSpots[i++]; var l=s.D.P(a["pos"]); var o=a["olha"].Select(x=>(float)x).ToArray(); var rot=Quaternion.Euler(0,s.Ang,0)*Quaternion.LookRotation(new Vector3(o[0],0,o[1])); var seat=s.Mundo(new Vector3(l.x,0.03f,l.z)); locais.Add(seat); Vector3 alvo=seat; Pathfinding.GraphNode melhor=null; float dist=99; foreach(float r in new[]{0.45f,0.8f,1.2f,1.6f}) foreach(int ang in new[]{0,45,-45,90,-90,135,-135,180}){ var cand=seat+Quaternion.Euler(0,ang,0)*rot*Vector3.forward*r; var nn=AstarPath.active.GetNearest(cand,Pathfinding.NNConstraint.Walkable).node; if(nn==null||!nn.Walkable||usadas.Contains(nn)||origem==null||!Pathfinding.PathUtilities.IsPathPossible(origem,nn)) continue; var pos=(Vector3)nn.position; var dm=Vector3.Distance(pos,seat); if(dm<0.2f||dm>1.7f||dm>=dist) continue; melhor=nn;dist=dm;alvo=pos;alvo.y=seat.y; } if(melhor!=null){ usadas.Add(melhor); Debug.Log("RIP-QA cadeira "+i+" posição "+seat+" aproximação "+alvo+" distância "+dist+" área "+melhor.Area); } else Plugin.Log.LogWarning("RIP: sem aproximação caminhável para assento "+i+" de "+s.D.Nome); sp.transform.SetPositionAndRotation(alvo,rot); assento.Add((float)a["topo"]*s.D.K); } }
 bool Sentado(SittingSpot s){ try{ return s.occupant!=null&&s.occupant.anim.GetBool("camping"); }catch{ return false; } }
 void LateUpdate(){
  if(dono==null||Fogo==null) return; if(Fogo.usedStock>0) Fogo.usedStock=0; var agora=new HashSet<Entity>();
  for(int i=0;i<Fogo.sittingSpots.Count&&i<assento.Count;i++){ var s=Fogo.sittingSpots[i]; if(!Sentado(s)) continue; var e=s.occupant; agora.Add(e); if(e.model==null) continue; if(!alturas.ContainsKey(e)) alturas[e]=e.model.localPosition; e.transform.rotation=s.transform.rotation; var delta=locais[i]-e.transform.position; delta.y=assento[i]*0.85f; e.model.localPosition=alturas[e]+e.transform.InverseTransformVector(delta); }
  foreach(var e in alturas.Keys.Where(k=>!agora.Contains(k)).ToList()){ if(e!=null&&e.model!=null){ e.model.localPosition=alturas[e]; } alturas.Remove(e); }
  if(Time.time<prox) return; prox=Time.time+Mathf.Max(0.2f,Fogo.healFrequencyInSeconds); foreach(var e in agora) if(e.health.value<e.health.maxValue){ float v=e.health.value; e.Heal(Fogo.healPerInterval); Curado+=e.health.value-v; }
 }
}

[HarmonyPatch(typeof(Campfire),"HasStock")] static class P_AlimentoIlimitado { static void Postfix(Campfire __instance, ref bool __result){ if(__instance.GetComponent<DescansoRip>()!=null) __result=true; } }
[HarmonyPatch(typeof(GridObject.Info),"get_name")] static class P_OcultoNome{ static void Postfix(GridObject.Info __instance,ref string __result){ string n; if(__instance!=null&&Salas.Ocultos.TryGetValue(__instance.id,out n)) __result=n; } }
[HarmonyPatch(typeof(GridObject.Info),"get_description")] static class P_OcultoDesc{ static void Postfix(GridObject.Info __instance,ref string __result){ if(__instance!=null&&Salas.Ocultos.ContainsKey(__instance.id)) __result="Já vem com o cômodo. Você pode trocar por outra porta ou mudar a direção, mas não apagar."; } }
[HarmonyPatch(typeof(Room),"Place")] static class P_SalaPosta{ static void Postfix(Room __instance){ var s=__instance.GetComponent<SalaRip>(); if(s!=null) s.Ja(); } }
[HarmonyPatch(typeof(PreviewObject),"CheckRoomValid")] static class P_SalaCabe{
 static void Postfix(PreviewObject __instance,ref bool __result){ var s=__instance.objectPrefab!=null?__instance.objectPrefab.GetComponent<SalaRip>():null; if(s==null||s.D==null||!s.D.Encaixe) return; bool ok=false; try{ ok=Salas.PortaEncaixa(s.D,__instance.position,Salas.Ang(__instance.rotation)); }catch{} if(!ok&&!Salas.SemContato(s.D,__instance.position,Salas.Ang(__instance.rotation))) __result=false; if(!__result){ var motivo=Salas.Motivo(__instance); if(!string.IsNullOrEmpty(motivo)) __instance.tooltipText="RIP|"+motivo; } } }
[HarmonyPatch(typeof(PreviewObject),"set_tooltipText")] static class P_SalaDica{ static void Prefix(PreviewObject __instance,ref string value){ if(__instance.isValid||string.IsNullOrEmpty(value)) return; string t=null; try{ t=Salas.Motivo(__instance); }catch{} if(t!=null) value="RIP|"+t; } }
[HarmonyPatch(typeof(Localization),"Text",new[]{typeof(string),typeof(string[])})] static class P_TextoRip{ static bool Prefix(string key,ref string __result){ if(key!=null&&key.StartsWith("RIP|")){ __result=key.Substring(4); return false; } return true; } }
/* porta que já vem no cômodo: pode receber outra porta do jogo por cima, mas não pode ser apagada nem levada embora */
[HarmonyPatch(typeof(PreviewObject),"CheckDoorValid")] static class P_TrocaPorta{ static void Postfix(PreviewObject __instance,Grid grid,List<Vector2Int> occupiedCells,ref string tooltip,ref bool __result){ if(__result||__instance.objectPrefab is BossDoor||__instance.objectPrefab is ScaryDoor) return; bool troca=false; foreach(var c in occupiedCells){ var cel=grid.GetCellFromGridPosition(c); var w=cel!=null?cel.cellObject as Wall:null; if(w==null||w.IsCorner()) return; if(w.HasDoor()){ if(!Salas.Fixa(w.myDoor)) return; troca=true; } } if(troca&&Preview.Position.IsValidDoorPosition(grid,__instance.position,__instance.objectPrefab.size.x,(int)__instance.rotation.eulerAngles.y)){ __result=true; tooltip=string.Empty; } } }
[HarmonyPatch(typeof(FloorGrid),"BuildObject")] static class P_TrocaPorta2{ static void Prefix(GridObject obj,Vector2Int position,Quaternion rotation){ if(!(obj is Door)||Salas.Fixa(obj)) return; Seguro.Rodar("trocar porta",()=>{ foreach(var c in Preview.Position.GetOccupiedCells(position,obj.size,rotation).Item1){ var cel=Salas.Chao.GetCellFromGridPosition(c); var w=cel!=null?cel.cellObject as Wall:null; if(w!=null&&w.HasDoor()&&Salas.Fixa(w.myDoor)) w.myDoor.Delete(); } }); } }
[HarmonyPatch(typeof(GridObjectActions),"OnClickDelete")] static class P_NaoApaga{ public static bool Prefix(GridObjectActions __instance){ var g=Traverse.Create(__instance).Field("selectedGameObject").GetValue<GridObject>(); if(!Salas.Fixa(g)) return true; Salas.Aviso("Esta porta faz parte do cômodo e não pode ser apagada"); return false; } }
[HarmonyPatch(typeof(GridObjectActions),"OnClickMove")] static class P_NaoMove{ static bool Prefix(GridObjectActions __instance){ var g=Traverse.Create(__instance).Field("selectedGameObject").GetValue<GridObject>(); if(!Salas.Fixa(g)) return true; Salas.Aviso("Esta porta faz parte do cômodo. Coloque outra porta por cima para trocar"); return false; } }

[HarmonyPatch(typeof(Hero),"DestroyOnExitDungeon")] static class P_HeroSaidaQA { static void Prefix(Hero __instance){ if(SalasArena.HeroQA.Contains(__instance.GetInstanceID())) Debug.Log("RIP-QA herói saída "+__instance.GetInstanceID()+" pos="+__instance.transform.position+" reserva="+__instance.sitting); } }
[HarmonyPatch(typeof(Hero),"OnDestroy")] static class P_HeroMorteQA { static void Prefix(Hero __instance){ if(SalasArena.HeroQA.Contains(__instance.GetInstanceID())) Debug.Log("RIP-QA herói destruído "+__instance.GetInstanceID()+" pos="+__instance.transform.position+" vivo="+__instance.isAlive+" hp="+__instance.health.value); } }
/* ---------- provas da arena ---------- */
public static class SalasArena { public static readonly HashSet<int> HeroQA=new HashSet<int>();
 public static void Ligar(){ Arena.Antes.Add(new Arena.Extra{Nome="cômodos 3D",Limite=480,Corpo=Provar}); Arena.Final.Add(new Arena.Extra{Nome="cômodos depois de carregar",Limite=30,Corpo=Voltou}); }
 static readonly List<int> feitas=new List<int>();
 static Room Erguer(SalaDados s,int[] angs,out string onde){
  onde=""; var ch=Salas.Chao; GridObject m; if(!GridObjects.byID.TryGetValue(s.Id,out m)) return null;
  foreach(var solta in s.Encaixe?new[]{false}:new[]{false,true}) foreach(var a in angs) for(int x=0;x<ch.gridWidth;x++) for(int y=0;y<ch.gridHeight;y++){ var p=new Vector2Int(x,y); if(!Salas.CabeSala(s,p,a,solta)) continue; var r=ch.BuildObject(m,p,Quaternion.Euler(0,a,0),true) as Room; if(r==null) continue; if(!Dungeon.Instance.objects.all.Contains(r)) Dungeon.Instance.objects.AddObject(r,true); onde="em "+p+" girado "+a+"°"; return r; }
  return null;
 }
 /* o mesmo que a pessoa faz com o mouse: a prévia no lugar errado tem de dizer o motivo, e no lugar certo tem de ficar verde e alinhada */
 static IEnumerator Previa(Arena A,SalaDados s){
  var ch=Salas.Chao; var m=GridObjects.byID[s.Id]; Vector2Int? bom=null; int ang=0; foreach(var a in new[]{0,90,180,270}) for(int x=0;x<ch.gridWidth&&!bom.HasValue;x++) for(int y=0;y<ch.gridHeight&&!bom.HasValue;y++) if(Salas.CabeSala(s,new Vector2Int(x,y),a,!s.Encaixe)){ bom=new Vector2Int(x,y); ang=a; } if(!bom.HasValue) yield break;
  var pv=Dungeon.Instance.objects.preview; pv.SetPreview(m,false); var o=pv.previewObject; yield return null; var dentro=Dungeon.Instance.objects.rooms.First(r=>r!=null&&r.cells.Count>0); o.position=dentro.startPosition+Vector2Int.one; o.UpdatePosition(ch); bool mau=!o.isValid; string t=o.tooltipText??"";
  o.position=bom.Value; o.UpdatePosition(ch); o.rotation=Quaternion.Euler(0,ang,0); o.UpdatePosition(ch); yield return null; yield return null; var c=o.GetComponentInChildren<SalaRip>(true); float erro=99; if(c!=null&&c.decor!=null){ var b=new Bounds(); bool tem=false; foreach(var r in c.decor.GetComponentsInChildren<MeshRenderer>()){ if(!tem){ b=r.bounds; tem=true; } else b.Encapsulate(r.bounds); } var h=o.highlightPlane.position; erro=new Vector2(b.center.x-h.x,b.center.z-h.z).magnitude; }
  A.Prova(o.isValid&&erro<1.1f,"prévia: "+s.Nome,(o.isValid?"fica verde encostado na parede, do lado de fora":"não aceitou a posição: "+o.tooltipText)+", desenho a "+erro.ToString("0.0")+" quadrado do lugar"); A.Prova(mau&&t.StartsWith("RIP|"),"motivo quando não cabe: "+s.Nome,t.Replace("RIP|","")); Vector2Int? livre=null; for(int x=2;x<ch.gridWidth-s.W-3&&!livre.HasValue;x++) for(int y=2;y<ch.gridHeight-s.D-3&&!livre.HasValue;y++){ var pc=new Vector2Int(x,y); if(Salas.SemContato(s,pc,ang)) livre=pc; } if(livre.HasValue){ o.position=livre.Value; o.UpdatePosition(ch); yield return null; A.Prova(o.isValid,"prévia terreno livre: "+s.Nome,"posição "+livre.Value+" | "+(o.tooltipText??"")); } else A.Prova(false,"prévia terreno livre: "+s.Nome,"sem terreno livre suficiente na arena"); pv.ClearPreview(false); yield return null;
 }
 static bool NoMovel(SalaRip c,Vector3 p){ p.y=c.decor.position.y+0.6f; foreach(var b in c.decor.GetComponentsInChildren<BoxCollider>()) if(b.name=="RIP_Movel"){ var q=b.transform.InverseTransformPoint(p); var m=b.size/2f; if(Mathf.Abs(q.x)<m.x-0.12f&&Mathf.Abs(q.z)<m.z-0.12f) return true; } return false; }
 static IEnumerator Provar(Arena A){
  Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.4f);
  foreach(var s in Salas.PorId.Values.OrderBy(x=>x.Encaixe?0:1)){
   yield return Previa(A,s); string onde; var r=Erguer(s,new[]{0,90,180,270},out onde); if(r==null){ A.Prova(false,"cômodo: "+s.Nome,"não coube no terreno ("+s.Tamanho+")"); continue; }
   yield return Arena.Pausa(1.2f); var c=r.GetComponent<SalaRip>(); A.Feito(s.Id,r); feitas.Add(s.Id); int portas=s.Portas.Count(p=>{ var w=c.Parede(p); return w!=null&&w.HasDoor(); });
   A.Prova(r.isBuilt&&c.decor!=null,"cômodo: "+s.Nome,"construído "+onde+", ocupa "+r.size+" com paredes do jogo em volta, "+r.info.price+" moedas"); A.Prova(Mathf.Abs(s.AlturaPorta*s.K-Salas.FolhaNormal.size.y)<0.02f,"medida da porta: "+s.Nome,"porta do cenário "+(s.AlturaPorta*s.K).ToString("0.00")+" = porta normal do jogo "+Salas.FolhaNormal.size.y.ToString("0.00"));
   { float alto=c.decor.GetComponentsInChildren<MeshRenderer>().Max(x=>x.bounds.max.y)-c.decor.position.y; A.Prova(Salas.AlturaMuro()>0&&alto<=Salas.AlturaMuro()+0.03f,"não passa do muro: "+s.Nome,"cenário com "+alto.ToString("0.00")+" de altura, muro com "+Salas.AlturaMuro().ToString("0.00")); }
   if(s.Fixas){ var pf=s.Portas.Select(p=>c.Parede(p)).Where(w=>w!=null&&w.HasDoor()).Select(w=>w.myDoor).ToList(); var det=portas+" de "+s.Portas.Count+" portas já no lugar"; A.Prova(portas==s.Portas.Count,"portas prontas: "+s.Nome,det);
    if(pf.Count>0){ bool fora=pf.All(d=>Vector3.Dot(d.transform.forward,(d.transform.position-r.centerPosition).normalized)>-0.05f); A.Prova(fora,"portas para fora: "+s.Nome,fora?"todas viradas para fora":"alguma virada para dentro"); var ac=UnityEngine.Object.FindObjectOfType<GridObjectActions>(true); if(ac!=null){ Traverse.Create(ac).Field("selectedGameObject").SetValue(pf[0]); ac.OnClickDelete(); yield return Arena.Pausa(0.3f); A.Prova(pf[0]!=null&&c.Parede(s.Portas[0])!=null&&c.Parede(s.Portas[0]).HasDoor(),"porta não se apaga: "+s.Nome,"o botão de apagar foi apertado e a porta continuou"); } } }
   if(s.Encaixe){ var ps=s.Portas.First(p=>p.Propria); var viz=Salas.Chao.GetCellFromGridPosition(c.Cel(ps)).GetRoomsCellIsIn().Count; A.Prova(viz==2,"encaixe: "+s.Nome,"a porta abriu o buraco na parede entre "+viz+" salas"); }
   if(s.Teleporte){ var h=Arena.Guerreiro(); Game.Instance.gameMode=Game.GameMode.PLAY; yield return Arena.Pausa(0.3f); var de=c.Livres()[0]; h.transform.position=c.Dentro(de); try{ h.pathfindingAgent.Teleport(h.transform.position,true); }catch{} h.currentlyInRoom=r; if(!r.heroesInside.Contains(h)) r.heroesInside.Add(h); var p0=h.transform.position; float f=Time.realtimeSinceStartup+8f; while(c.Transportes==0&&Time.realtimeSinceStartup<f) yield return null; A.Prova(c.Transportes>0,"transporta: "+s.Nome,"o guerreiro saiu de uma porta e apareceu em outra a "+Vector3.Distance(p0,h.transform.position).ToString("0.0")+" quadrados"); yield return A.Foto("06-"+s.Id+"-transporte",r.gameObject,1.05f);
    Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.3f); int n0=c.Livres().Count; Door real=null; foreach(var p in c.Livres()){ var w=c.Parede(p); if(w==null||w.IsCorner()||!Preview.Position.IsValidDoorPosition(Salas.Chao,c.Cel(p),1,Mathf.RoundToInt(c.Fora(p).eulerAngles.y))) continue; real=Salas.Chao.BuildObject(Salas.PortaNormal(),c.Cel(p),c.Fora(p),false) as Door; Dungeon.Instance.objects.AddObject(real,true); break; } yield return Arena.Pausa(0.9f); A.Prova(real!=null&&c.Livres().Count==n0-1,"porta do jogo por cima: "+s.Nome,"com uma porta real, sobram "+c.Livres().Count+" de "+n0+" que transportam"); }
   if(s.Descanso){ var g=r.allObjects.FirstOrDefault(o=>o!=null&&o.info.id==s.IdDescanso); var cf=g!=null?g.GetComponent<Campfire>():null; A.Prova(cf!=null&&cf.sittingSpots.Count==s.J["assentos"].Count(),"lugares: "+s.Nome,cf!=null?cf.sittingSpots.Count+" lugares, comida para "+cf.dailyStock+" por dia, energia "+cf.energyPerInterval+" por vez":"o descanso não apareceu");
    if(cf!=null){ int velho=cf.usedStock; cf.usedStock=cf.dailyStock+1; A.Prova(cf.HasStock(),"comida ilimitada: "+s.Nome,"estoque continua disponível mesmo acima da capacidade nominal"); cf.usedStock=velho; } var bas=GridObjects.all.Where(o=>o!=null&&!Salas.Ocultos.ContainsKey(o.info.id)&&o.placementType==GridObject.PlacementType.InRoom&&o.GetComponent<Campfire>()!=null).OrderBy(o=>o.info.unlocked?0:1).ThenBy(o=>o.info.price).First().GetComponent<Campfire>(); if(cf!=null){ int b0=Traverse.Create(bas).Field("_dailyStock").GetValue<int>(), b1=Traverse.Create(cf).Field("_dailyStock").GetValue<int>(); A.Prova(b1==Mathf.RoundToInt(b0*s.Comida)&&cf.energyPerInterval==Mathf.RoundToInt(bas.energyPerInterval*s.Cura),"números: "+s.Nome,"comida "+b0+" → "+b1+", energia "+bas.energyPerInterval+" → "+cf.energyPerInterval+", cura "+bas.healPerInterval+" → "+cf.healPerInterval);
     Game.Instance.gameMode=Game.GameMode.PLAY; Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default; if(!Game.Instance.dateTimeManager.dayStarted) Game.Instance.dateTimeManager.StartNewDay(); yield return Arena.Pausa(0.4f); A.Prova(Game.Instance.dateTimeManager.dayStarted,"dia em jogo: "+s.Nome,"início pelo ciclo diário nativo, sem impedir saída voluntária"); var hs=new List<Hero>(); foreach(var sp in cf.sittingSpots.ToList()){ var h=Arena.Guerreiro(); hs.Add(h); if(h!=null) HeroQA.Add(h.GetInstanceID()); yield return null; h.StopAllCoroutines(); var p=c.Dentro(s.Portas.First(q=>q.Propria),1f)+new Vector3(UnityEngine.Random.value-0.5f,0,UnityEngine.Random.value-0.5f)*0.3f; h.transform.position=p; try{ h.pathfindingAgent.Teleport(p,true); }catch{} h.currentlyInRoom=r; if(!r.heroesInside.Contains(h)) r.heroesInside.Add(h); h.health.value=h.health.maxValue*0.7f; try{ h.Energy.value=(int)(h.Energy.maxValue*0.5f); }catch{} yield return null; cf.Interact(h,ok=>Debug.Log("RIP-QA campfire callback "+h.GetInstanceID()+" ok="+ok+" pos="+h.transform.position+" destino="+h.pathfindingAgent.destination)); }
     float lim=Time.realtimeSinceStartup+25f; int sent=0,passou=0,vistos=0; var inicio=hs.Where(h=>h!=null).ToDictionary(h=>h,h=>h.transform.position); var andaram=new HashSet<Hero>(); while(Time.realtimeSinceStartup<lim){ foreach(var h in hs) if(h!=null&&!h.anim.GetBool("camping")){ if(inicio.ContainsKey(h)&&Vector3.Distance(inicio[h],h.transform.position)>0.25f){ andaram.Add(h); vistos++; if(NoMovel(c,h.transform.position)) passou++; } } sent=cf.sittingSpots.Count(x=>{ try{ return x.occupant!=null&&x.occupant.anim.GetBool("camping"); }catch{ return false; } }); if(sent==cf.sittingSpots.Count) break; yield return Arena.Pausa(0.1f); } yield return Arena.Pausa(2.5f); foreach(var h in hs) if(h!=null){ var sp=cf.sittingSpots.FirstOrDefault(x=>x.occupant==h); Debug.Log("RIP-QA fim herói "+h.GetInstanceID()+" pos="+h.transform.position+" destino="+h.pathfindingAgent.destination+" reserva="+h.sitting+" animação="+h.anim.GetBool("camping")+" cadeira="+(sp!=null?sp.transform.position.ToString():"nenhuma")+" distância="+(sp!=null?Vector3.Distance(sp.transform.position,h.transform.position).ToString():"n/a")); } var dr=g.GetComponent<DescansoRip>();
     A.Prova(passou==0&&vistos>0&&andaram.Count>0,"não atravessa mobília: "+s.Nome,passou+" de "+vistos+" medidas da caminhada caíram dentro de um móvel"); A.Prova(sent==cf.sittingSpots.Count&&cf.sittingSpots.Count>0&&andaram.Count>0,"sentados: "+s.Nome,sent+" guerreiros andaram da porta até a cadeira e sentaram"); A.Prova(dr.Curado>0,"cura: "+s.Nome,dr.Curado.ToString("0")+" pontos de vida recuperados enquanto sentados"); yield return A.Foto("06-"+s.Id+"-sentados",c.decor.gameObject,0.9f); foreach(var h in hs) if(h!=null){ r.heroesInside.Remove(h); Game.Instance.heroes.Remove(h); UnityEngine.Object.Destroy(h.gameObject); } foreach(var x in cf.sittingSpots) x.Clear(); Game.Instance.gameMode=Game.GameMode.BUILD; } }
   if(s.Vela){ int n=c.decor.GetComponentsInChildren<Light>().Count(l=>l.name=="RIP_LuzVela"), j=c.decor.GetComponentsInChildren<Light>().Count(l=>l.name=="RIP_LuzJanela"); A.Prova(n>0&&(!s.Janela||j>0)&&r.luminosity>0.95f,"luz: "+s.Nome,n+" luzes de vela, "+j+" janela iluminando, claridade da sala "+(r.luminosity*100f).ToString("0")+"%"); }
   yield return A.Foto("06-"+s.Id,c.decor.gameObject,1.0f,true);
   if(s.Encaixe){ /* girar: apaga e refaz em outro lado */ int a0=c.Ang; r.Delete(); yield return Arena.Pausa(0.5f); string o2; var r2=Erguer(s,new[]{(a0+90)%360,(a0+180)%360,(a0+270)%360},out o2); yield return Arena.Pausa(1f); A.Feito(s.Id,r2); A.Prova(r2!=null&&Salas.Ang(r2.GetRotation())!=a0&&r2.GetComponent<SalaRip>().Parede(s.Portas.First(p=>p.Propria)).HasDoor(),"girar: "+s.Nome,r2!=null?"encaixou "+o2+" com a porta no lugar":"não achei outro lado livre"); }
  }
  /* emendar dois corredores */
  var cs=Salas.PorId.Values.Where(x=>x.Corredor&&x.Fixas).ToList(); if(cs.Count>=2){ bool ok=false; string t="nenhum par de corredores coube em linha"; foreach(var a in cs){ var ga=Dungeon.Instance.objects.rooms.FirstOrDefault(x=>x!=null&&x.info.id==a.Id); if(ga==null) continue; var ca=ga.GetComponent<SalaRip>(); foreach(var b in cs){ if(ok) break; for(int an=0;an<360&&!ok;an+=90) foreach(var pa in a.Portas) foreach(var pb in b.Portas){ if(ok||(SalaDados.AnguloFora(pa.Lado)+ca.Ang+180)%360!=(SalaDados.AnguloFora(pb.Lado)+an)%360) continue; var p=ca.Cel(pa)-Salas.Gira(b.CelLocal(pb),an); if(!Salas.CabeSala(b,p,an,true)) continue; var r=Salas.Chao.BuildObject(GridObjects.byID[b.Id],p,Quaternion.Euler(0,an,0),true) as Room; Dungeon.Instance.objects.AddObject(r,true); var w=ca.Parede(pa); ok=w!=null&&w.HasDoor()&&Salas.Chao.GetCellFromGridPosition(ca.Cel(pa)).GetRoomsCellIsIn().Count==2; t=a.Nome+" emendado em "+b.Nome+", com a porta dos dois no mesmo lugar"; A.Extras++; } } } yield return Arena.Pausa(1f); A.Prova(ok,"emendar corredores",t); }
 }
 static IEnumerator Voltou(Arena A){ yield return Arena.Pausa(1.5f); foreach(var id in feitas){ var s=Salas.PorId[id]; var rs=Dungeon.Instance.objects.rooms.Where(x=>x!=null&&x.info.id==id).ToList(); bool ok=rs.Count>0&&rs.All(r=>{ var c=r.GetComponent<SalaRip>(); return c.decor!=null&&(!s.Fixas||s.Portas.All(p=>{ var w=c.Parede(p); return w!=null&&w.HasDoor(); }))&&(!s.Descanso||r.allObjects.Count(o=>o!=null&&o.info.id==s.IdDescanso)==1); }); A.Prova(ok,"voltou do save: "+s.Nome,rs.Count+" no lugar, com portas"+(s.Descanso?" e descanso, sem duplicar":"")); } }
}
}
`;
if(typeof module!=="undefined"&&module.exports)module.exports={codigo};else globalThis.RIPModUnitySalas={codigo};})();
