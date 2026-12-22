// Gerado pelo RIP (core/mod-unity.js) em 2026-12-22 a partir do mapa de classes do jogo.
// Não edite à mão: edite mod.json e gere de novo pelo RIP. Pedido: Caveirona, Porta do Ás, monstros 3D e Café (RIP)
using System; using System.Collections.Generic; using System.IO; using System.Linq;
using BepInEx; using BepInEx.Logging; using HarmonyLib; using UnityEngine;

namespace RipMod {
using GridObjects = Pooling.GridObjects;
using Info = GridObject.Info;
[BepInPlugin("rip.mod.dungeon-tycoon-caveira-as", "Caveirona, Porta do Ás, monstros 3D e Café (RIP)", "1.3.0")]
public class Plugin : BaseUnityPlugin {
 /* muda junto com o pedido: a DLL nova obriga a arena a testar de novo */
 internal const string Pedido="b864f7bc42bdd178";
 internal static ManualLogSource Log; internal static string Pasta;
 void Awake(){ Log=Logger; Pasta=Path.GetDirectoryName(Info.Location); var h=new Harmony("rip.mod.dungeon-tycoon-caveira-as"); h.PatchAll(); Seguro.Rodar("saves isolados",()=>SavesIsolados.Ligar(h)); Seguro.Rodar("lista de monstros",()=>Modelos.LerConfig()); var vig=new GameObject("RIP_Vigia"); vig.hideFlags=HideFlags.HideAndDontSave; DontDestroyOnLoad(vig); vig.AddComponent<VigiaMonstros>(); if(Arena.Ativa) Arena.Ligar(); Log.LogInfo("RIP: mod carregado com "+Itens.Lista.Length+" itens novos e "+Modelos.Monstros.Count+" monstros novos"); }
}
/* RIP-ARENA-v1 · erro dentro do mod nunca pode interromper o jogo: registra e segue */
public static class Seguro { static readonly HashSet<string> ditos=new HashSet<string>(); public static void Rodar(string onde,Action f){ try{ f(); }catch(Exception e){ if(ditos.Add(onde+e.GetType().Name)) Debug.LogError("RIP: erro em "+onde+": "+e); } } }
public class ItemNovo { public int Id, Preco; public string Nome, Descricao, Icone, Mundo, MundoAberta, Visual, Categoria, BaseTipo, BaseCampo, BaseValor, Comportamento, Tag; public string[] Excluir; public float TempoLimite, Recarga, MultDano; public string Modelo=""; public bool SemParedes, BaseMaior; public float GiroY, Fator=1f; public int Largura, Fundo; }

public static class Itens {
 public static readonly ItemNovo[] Lista = new ItemNovo[]{
   new ItemNovo{Id=910001,Nome="Caveirona",Descricao="Crânio gigante de olhos flamejantes. Abre a boca e encara quem chega; quem demora a passar leva a mordida. Criada pelo RIP.",Preco=2,Icone="caveirona.png",Mundo="caveira_fechada.png",Visual="caveira-boca",Modelo="",SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Trap",BaseTipo="Trap",BaseCampo="trapType",BaseValor="Spike",Excluir=new string[]{},MundoAberta="caveira_aberta.png",Comportamento="morder-se-demorar",TempoLimite=2.5f,Recarga=3f,MultDano=3f,Tag="Hero"},
   new ItemNovo{Id=910002,Nome="Porta do Ás",Descricao="Porta em forma de carta: o Ás de espadas. Quando abre, a carta gira. Criada pelo RIP.",Preco=2,Icone="as_porta.png",Mundo="as_porta.png",Visual="carta-porta",Modelo="",SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Door",BaseTipo="Door",BaseCampo="",BaseValor="",Excluir=new string[]{"isEntranceDoor"},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910003,Nome="Café isométrico",Descricao="Cenário 3D completo de um café (paredes, balcão, mesas, prateleiras e luzes). Grátis. Trazido pelo RIP a partir do arquivo do Blender.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="modelo3d",Modelo="cafe",SemParedes=false,BaseMaior=true,GiroY=0f,Largura=6,Fundo=6,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910004,Nome="Café isométrico (sem paredes)",Descricao="O mesmo café sem as duas paredes do fundo, para encostar nas paredes da sua masmorra e se conectar ao cenário. Grátis.",Preco=0,Icone="cafe_aberto.png",Mundo="cafe_aberto.png",Visual="modelo3d",Modelo="cafe_aberto",SemParedes=false,BaseMaior=true,GiroY=0f,Largura=6,Fundo=6,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""}
 };
 public static readonly Dictionary<int,ItemNovo> PorId = new Dictionary<int,ItemNovo>();
 public static readonly List<GridObject> Criados = new List<GridObject>();
 static GameObject guarda;
 public static Texture2D Textura(string arq){
  var p=Path.Combine(Plugin.Pasta,arq);
  if(!File.Exists(p)){ Plugin.Log.LogWarning("RIP: imagem ausente "+p); return null; }
  var t=new Texture2D(2,2,TextureFormat.RGBA32,false); ImageConversion.LoadImage(t,File.ReadAllBytes(p));
  t.filterMode=FilterMode.Point; t.wrapMode=TextureWrapMode.Clamp; return t;
 }
 static GridObject Base(ItemNovo it){
  GridObject maior=null; int maiorArea=-1;
  foreach(var g in GridObjects.all){
   if(g==null||g.info==null||PorId.ContainsKey(g.info.id)) continue;
   if(g.GetType().Name!=it.BaseTipo) continue;
   if(g.info.category.ToString()!=it.Categoria) continue;
   var tr=Traverse.Create(g);
   if(it.BaseCampo.Length>0){ var v=tr.Field(it.BaseCampo).GetValue(); if(v==null||v.ToString()!=it.BaseValor) continue; }
   if(it.Excluir.Any(c=>tr.Field(c).GetValue() is bool b && b)) continue;
   if(it.BaseMaior){ var sz=tr.Field("size").GetValue<Vector2Int>(); int area=sz.x*sz.y; if(maior==null||area>maiorArea){ maior=g; maiorArea=area; } continue; }
   return g;
  }
  return maior;
 }
 public static void Registrar(){
  if(Criados.Count>0||GridObjects.all==null||GridObjects.all.Count==0) return;
  if(GridObjects.byID==null) return;
  var ids=new HashSet<int>();
  foreach(var item in Lista){
   if(!ids.Add(item.Id)||GridObjects.byID.ContainsKey(item.Id)||GridObjects.all.Any(existing=>existing!=null&&existing.info!=null&&existing.info.id==item.Id)){
    Plugin.Log.LogError("RIP: conflito no ID "+item.Id+". Nenhum item adicionado.");
    return;
   }
  }
  guarda=new GameObject("RIP_ItensNovos"); guarda.SetActive(false); UnityEngine.Object.DontDestroyOnLoad(guarda);
  foreach(var it in Lista) Seguro.Rodar("criar "+it.Nome,()=>Criar(it));
 }
 static void Criar(ItemNovo it){
   var b=Base(it);
   if(b==null){ Plugin.Log.LogError("RIP: não achei objeto-base "+it.BaseTipo+" para "+it.Nome); return; }
   var go=UnityEngine.Object.Instantiate(b.gameObject,guarda.transform); go.name="RIP_"+it.Id;
   var g=go.GetComponent<GridObject>();
   if(g==null||g.info==null||object.ReferenceEquals(g.info,b.info)){
    UnityEngine.Object.Destroy(go);
    Plugin.Log.LogError("RIP: dados não isolados para "+it.Nome);
    return;
   }
   g.info.id=it.Id; g.info.price=it.Preco; g.info.unlocked=true; g.info.unlockedByDLC=null;
   var tx=Textura(it.Icone); if(tx!=null) g.info.icon=Sprite.Create(tx,new Rect(0,0,tx.width,tx.height),new Vector2(0.5f,0.5f),tx.width);
   /* cenário maior que o objeto-base: muda quantos quadrados ocupa e a colisão junto */
   if(it.Largura>0){ var ft=Traverse.Create(g).Field("size"); if(ft.FieldExists()){ var s0=ft.GetValue<Vector2Int>(); it.Fator=Mathf.Max(it.Largura,it.Fundo)/(float)Mathf.Max(1,Mathf.Max(s0.x,s0.y)); ft.SetValue(new Vector2Int(it.Largura,it.Fundo)); foreach(var bc in go.GetComponentsInChildren<BoxCollider>(true)){ bc.size=Vector3.Scale(bc.size,new Vector3(it.Fator,1f,it.Fator)); bc.center=Vector3.Scale(bc.center,new Vector3(it.Fator,1f,it.Fator)); } } }
   try{ Visuais.Aplicar(go,it); }catch(Exception e){ Plugin.Log.LogWarning("RIP: visual de "+it.Nome+" falhou: "+e.Message); }
   GridObjects.all.Add(g); if(GridObjects.baseContent!=null&&!GridObjects.baseContent.Contains(g)) GridObjects.baseContent.Add(g); if(GridObjects.availableContent!=null&&!GridObjects.availableContent.Contains(g)) GridObjects.availableContent.Add(g); GridObjects.byID.Add(it.Id,g); Criados.Add(g); PorId.Add(it.Id,it);
   Plugin.Log.LogInfo("RIP: criado "+it.Nome+" (id "+it.Id+", preço "+it.Preco+") a partir de "+b.name);
 }
 public static void Liberar(PlayerResearch p){
  Registrar(); if(p==null||p.unlockedGridObjects==null) return;
  foreach(var g in Criados){ if(!p.unlockedGridObjects.Contains(g)) p.unlockedGridObjects.Add(g); if(p.unlockedGridObjectIDs!=null&&!p.unlockedGridObjectIDs.Contains(g.info.id)) p.unlockedGridObjectIDs.Add(g.info.id); }
 }
}

[HarmonyPatch(typeof(GridObjects),"Load")] static class P_Banco{ static void Postfix(){ Seguro.Rodar("registrar itens",()=>Itens.Registrar()); } }
[HarmonyPatch(typeof(Info),"get_name")] static class P_Nome{ static void Postfix(Info __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Nome; } }
[HarmonyPatch(typeof(Info),"get_description")] static class P_Desc{ static void Postfix(Info __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Descricao; } }
[HarmonyPatch(typeof(PlayerResearch),"CheckUnlockedGridObjects")] static class P_Libera0{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
[HarmonyPatch(typeof(PlayerResearch),"Load")] static class P_Libera1{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
[HarmonyPatch(typeof(PlayerResearch),"Init")] static class P_Libera2{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
/* itens com comportamento próprio: o disparo original (Trap.OnTriggerEnter) não roda para eles */
[HarmonyPatch(typeof(Trap),"OnTriggerEnter")] static class P_Disparo0{ static bool Prefix(Trap __instance){ ItemNovo it; return !(__instance!=null&&__instance.info!=null&&Itens.PorId.TryGetValue(__instance.info.id,out it)&&it.Comportamento.Length>0); } }
[HarmonyPatch(typeof(BuildMenu),"Start")] static class P_Menu{ static void Postfix(BuildMenu __instance){ Seguro.Rodar("menu de construir",()=>Por(__instance)); } static void Por(BuildMenu __instance){ Itens.Registrar(); var l=Traverse.Create(__instance).Field("allGridObjects").GetValue<List<GridObject>>(); if(l==null) return; bool mudou=false; foreach(var g in Itens.Criados) if(!l.Contains(g)){ l.Add(g); mudou=true; } if(mudou) Plugin.Log.LogInfo("RIP: itens novos no menu de construir"); } }

/* Visual no mundo: placa pixel art feita com o MATERIAL do próprio objeto (shader do jogo, sem tela rosa). */
public static class Visuais {
 public static void Aplicar(GameObject go, ItemNovo it){
  if(it.Visual=="nenhum") return;
  if(it.Visual=="modelo3d"){ Modelos.AplicarItem(go,it); return; }
  var tx=Itens.Textura(it.Mundo); if(tx==null) return;
  var rend=go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null);
  var b=Limites(go);
  var placa=Placa(go,rend,tx,"RIP_Placa");
  float lado=Mathf.Max(b.size.x,b.size.z,0.6f);
  if(it.Visual=="caveira-tochas"){
   placa.transform.localScale=Vector3.one*lado*1.6f;
   placa.transform.localPosition=new Vector3(b.center.x,b.max.y+lado*0.8f,b.center.z);
   placa.AddComponent<Olhar>();
   foreach(var lx in new[]{-0.55f,0.55f}){
    var l=new GameObject("RIP_Tocha"); l.transform.SetParent(placa.transform,false); l.transform.localPosition=new Vector3(lx,0.1f,-0.1f);
    var luz=l.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.55f,0.15f); luz.range=lado*3f; luz.intensity=2.2f;
    l.AddComponent<Chama>().luz=luz;
   }
  } else if(it.Visual=="caveira-boca"){
   placa.transform.localScale=Vector3.one*lado*1.8f;
   placa.transform.localPosition=new Vector3(b.center.x,b.max.y+lado*0.9f,b.center.z);
   var olhar=placa.AddComponent<Olhar>();
   var luzes=new List<Light>();
   foreach(var lx in new[]{-0.2f,0.2f}){
    var l=new GameObject("RIP_OlhoEmChamas"); l.transform.SetParent(placa.transform,false); l.transform.localPosition=new Vector3(lx,0.1f,-0.15f);
    var luz=l.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.42f,0.06f); luz.range=lado*2.5f; luz.intensity=2.5f;
    l.AddComponent<Chama>().luz=luz; luzes.Add(luz);
   }
   if(it.Comportamento=="morder-se-demorar"){
    var m=go.AddComponent<Mandibula>();
    m.tempoLimite=it.TempoLimite; m.recarga=it.Recarga; m.tagAlvo=it.Tag; m.alcance=Mathf.Max(b.size.x,b.size.z,0.8f)*0.5f+0.35f; m.placa=placa.transform; m.olhar=olhar; m.olhos=luzes.ToArray();
    m.mat=placa.GetComponent<MeshRenderer>().sharedMaterial; m.fechada=tx; m.aberta=Itens.Textura(it.MundoAberta);
    var basico=go.GetComponent<Trap>(); m.dano=(basico!=null?basico.damage:10)*it.MultDano;
   }
  } else if(it.Visual=="carta-porta"){
   float alt=Mathf.Max(b.size.y,1f);
   placa.transform.localScale=new Vector3(alt*0.42f,alt*0.6f,1f);
   placa.transform.localPosition=new Vector3(b.center.x,b.center.y,b.min.z-0.02f);
   var tras=Placa(go,rend,tx,"RIP_PlacaTras"); tras.transform.localScale=placa.transform.localScale;
   tras.transform.localPosition=new Vector3(b.center.x,b.center.y,b.max.z+0.02f); tras.transform.localRotation=Quaternion.Euler(0,180,0);
   var gira=go.AddComponent<CartaGira>(); gira.cartas=new[]{placa.transform,tras.transform}; gira.tipoPorta=it.BaseTipo;
  }
 }
 static GameObject Placa(GameObject pai, Renderer modelo, Texture2D tx, string nome){
  var q=GameObject.CreatePrimitive(PrimitiveType.Quad); q.name=nome; q.layer=pai.layer;
  var col=q.GetComponent<Collider>(); if(col!=null) UnityEngine.Object.DestroyImmediate(col);
  q.transform.SetParent(pai.transform,false);
  var r=q.GetComponent<MeshRenderer>();
  var mat=modelo!=null?new Material(modelo.sharedMaterial):r.sharedMaterial;
  if(mat.HasProperty("_BaseMap")) mat.SetTexture("_BaseMap",tx);
  if(mat.HasProperty("_MainTex")) mat.SetTexture("_MainTex",tx);
  if(mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor",Color.white);
  if(mat.HasProperty("_Color")) mat.SetColor("_Color",Color.white);
  if(mat.HasProperty("_EmissionColor")){ mat.EnableKeyword("_EMISSION"); mat.SetTexture("_EmissionMap",tx); mat.SetColor("_EmissionColor",new Color(0.35f,0.35f,0.35f)); }
  if(mat.HasProperty("_Cutoff")){ mat.SetFloat("_AlphaClip",1f); mat.SetFloat("_Cutoff",0.5f); mat.EnableKeyword("_ALPHATEST_ON"); }
  if(mat.HasProperty("_Cull")) mat.SetFloat("_Cull",0f); /* visível dos dois lados */
  r.sharedMaterial=mat; r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
  return q;
 }
 static Bounds Limites(GameObject go){
  var inv=go.transform.worldToLocalMatrix; bool tem=false; var bb=new Bounds(Vector3.zero,Vector3.one);
  foreach(var mf in go.GetComponentsInChildren<MeshFilter>(true)){
   if(mf.sharedMesh==null||mf.name.StartsWith("RIP_")) continue;
   var m=inv*mf.transform.localToWorldMatrix; var lb=mf.sharedMesh.bounds;
   foreach(var s in new[]{-1,1}) foreach(var t in new[]{-1,1}) foreach(var u in new[]{-1,1}){
    var p=m.MultiplyPoint3x4(lb.center+Vector3.Scale(lb.extents,new Vector3(s,t,u)));
    if(!tem){ bb=new Bounds(p,Vector3.zero); tem=true; } else bb.Encapsulate(p);
   }
  }
  return bb;
 }
}
public class Olhar : MonoBehaviour { void LateUpdate(){ var c=Camera.main; if(c!=null) transform.rotation=Quaternion.LookRotation(transform.position-c.transform.position); } }
/* Caveirona: abre a boca e encara quem chega; quem demora mais que tempoLimite leva a mordida (boca fecha + dano). */
public class Mandibula : MonoBehaviour {
 public float tempoLimite=2.5f, recarga=3f, dano=30f; public string tagAlvo="Hero";
 public Texture2D aberta, fechada; public Material mat; public Transform placa; public Olhar olhar; public Light[] olhos;
 /* RIP-PRESENCA-v1: quem está em cima é medido pela posição (4× por segundo), não pelos eventos de colisão:
    o guerreiro anda com o próprio navegador do jogo e entra/sai do gatilho a toda hora, o que zerava o relógio da mordida. */
 readonly Dictionary<Hero,float> dentro=new Dictionary<Hero,float>(), visto=new Dictionary<Hero,float>();
 public float alcance=0.85f; const float Tolerancia=0.6f;
 static Hero[] todos=new Hero[0]; static float lidoEm=-1f; float olharEm;
 static Hero[] Todos(){ if(Time.unscaledTime-lidoEm>0.2f||Time.unscaledTime<lidoEm){ lidoEm=Time.unscaledTime; todos=UnityEngine.Object.FindObjectsOfType<Hero>(); } return todos; }
 float pronto; bool aberto;
 bool Construida(){ var g=GetComponent<GridObject>(); if(g==null) return false; var v=Traverse.Create(g).Property("isBuilt").GetValue(); return v is bool b && b; }
 void Start(){ var r=placa!=null?placa.GetComponent<MeshRenderer>():null; if(r!=null) mat=r.material; /* material próprio desta cópia */ Trocar(fechada); aberto=false; }
 bool EmCima(Hero h){ if(h==null||!h.isAlive||!h.gameObject.activeInHierarchy) return false; var d=h.transform.position-transform.position; return Mathf.Abs(d.x)<=alcance&&Mathf.Abs(d.z)<=alcance&&Mathf.Abs(d.y)<=2f; }
 void Medir(){
  if(Time.unscaledTime<olharEm) return; olharEm=Time.unscaledTime+0.2f; if(!Construida()){ dentro.Clear(); visto.Clear(); return; }
  foreach(var h in Todos()) if(EmCima(h)){ visto[h]=Time.time; if(!dentro.ContainsKey(h)) dentro[h]=Time.time; }
  foreach(var k in dentro.Keys.Where(k=>k==null||!k.isAlive||!visto.ContainsKey(k)||Time.time-visto[k]>Tolerancia).ToList()){ dentro.Remove(k); visto.Remove(k); }
 }
 void Update(){
  Medir();
  if(dentro.Count==0){ if(aberto) Fechar(); if(olhar!=null&&!olhar.enabled) olhar.enabled=true; return; }
  var alvo=dentro.Keys.FirstOrDefault(k=>k!=null); if(alvo==null) return;
  if(placa!=null){ if(olhar!=null) olhar.enabled=false; var d=placa.position-alvo.transform.position; d.y=0; if(d.sqrMagnitude>0.001f) placa.rotation=Quaternion.Slerp(placa.rotation,Quaternion.LookRotation(d),Time.deltaTime*6f); }
  if(Time.time<pronto) return;
  var lentos=dentro.Where(kv=>kv.Key!=null&&Time.time-kv.Value>=tempoLimite).Select(kv=>kv.Key).ToList();
  if(lentos.Count==0){ Abrir(); return; }
  Fechar(); pronto=Time.time+recarga;
  foreach(var h in lentos){
   if(h.isAlive){ h.TakeDamage(dano,null,false); Plugin.Log.LogInfo("RIP: Caveirona mordeu "+h.name+" ("+dano+")"); }
   dentro[h]=Time.time+recarga;
  }
  StartCoroutine(Brilho()); StartCoroutine(Reabrir());
 }
 System.Collections.IEnumerator Brilho(){ var a=olhos.Select(l=>l!=null?l.range:0f).ToArray(); foreach(var l in olhos) if(l!=null) l.range*=1.8f; yield return new WaitForSeconds(0.5f); for(int i=0;i<olhos.Length;i++) if(olhos[i]!=null) olhos[i].range=a[i]; }
 System.Collections.IEnumerator Reabrir(){ yield return new WaitForSeconds(0.7f); if(dentro.Count>0) Abrir(); }
 void Abrir(){ if(aberto) return; aberto=true; Trocar(aberta); }
 void Fechar(){ aberto=false; Trocar(fechada); }
 void Trocar(Texture2D t){ if(mat==null||t==null) return; foreach(var p in new[]{"_BaseMap","_MainTex","_EmissionMap"}) if(mat.HasProperty(p)) mat.SetTexture(p,t); }
}
/* Porta do Ás: quando a porta abre, a carta gira como carta virando na mesa. */
public class CartaGira : MonoBehaviour {
 public Transform[] cartas; public string tipoPorta, campoAberta="open"; float ang; Component porta;
 void Start(){ porta=GetComponent(tipoPorta); }
 void Update(){
  if(cartas==null||porta==null) return;
  var v=Traverse.Create(porta).Field(campoAberta).GetValue(); bool aberta=v is bool b && b;
  ang=Mathf.MoveTowards(ang,aberta?180f:0f,Time.deltaTime*360f);
  for(int i=0;i<cartas.Length;i++) if(cartas[i]!=null) cartas[i].localRotation=Quaternion.Euler(0,(i==0?0f:180f)+ang,0);
 }
}
public class Chama : MonoBehaviour { public Light luz; float b0; void Start(){ b0=luz!=null?luz.intensity:1f; } void Update(){ if(luz!=null) luz.intensity=b0*(0.7f+0.3f*Mathf.PerlinNoise(Time.time*7f,transform.position.x*3f)); } }
}
