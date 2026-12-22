"use strict";
/* RIP · gerador de mods para jogos Unity (Mono) — primeira versão (21/12/2026, desafio do Doug).
   Entrada: o mapa de classes do jogo (core/dotnet-meta.js) + um pedido (mod.json) com os itens novos.
   O RIP DESCOBRE no mapa o padrão "catálogo de objetos construíveis":
     · banco estático   → classe com static Dictionary<int,X> e static List<X> (+ método static Load)
     · ficha do item     → campo de X cujo tipo tem id:int, preço:int, liberado:bool, ícone:Sprite, get_name()
     · categoria         → enum na ficha (Trap, Door...)
     · desbloqueio       → classe com List<X> "unlocked*" (+ List<int> "*IDs") e métodos Init/Load
     · menu de construir → classe com List<X> e método Start
   e gera um plugin BepInEx 5 + Harmony (C#), o projeto, o .bat de compilar/instalar, a AULA e o grafo.
   Nada do jogo é copiado: o mod clona objetos em tempo de execução, dentro do próprio jogo. */
function createModUnity(){
 const isList=(t,x)=>t==="List<"+x+">";
 function discover(map){
  if(!map||map.schema!=="rip-dotnet-classes/1")throw Error("Mapa de classes do RIP necessário (core/dotnet-meta.js)");
  const C=map.classes,by=n=>C.filter(c=>c.name===n&&!c.nested)[0]||C.filter(c=>c.name===n)[0];
  const found={};
  const fichaDe=Xc=>{
   for(const f of Xc.fields){
    const T=by(f.type);if(!T)continue;
    const g=n=>T.fields.find(x=>x.access==="public"&&!x.static&&n.test(x.name));
    const id=T.fields.find(x=>x.name==="id"&&x.type==="int"),price=g(/^(price|cost|preco)$/i),unl=g(/^unlocked$/i),icon=T.fields.find(x=>x.type==="Sprite"&&/icon/i.test(x.name));
    const enm=T.fields.find(x=>{const e=by(x.type);return e&&e.extends==="Enum";});
    if(id&&price&&unl&&icon&&T.methods.some(m=>m.name==="get_name"))
     return {campo:f.name,classe:T.name,id:"id",preco:price.name,liberado:unl.name,icone:icon.name,
      categoria:enm?enm.name:null,categorias:enm?by(enm.type).fields.filter(x=>x.static).map(x=>x.name):[],
      dlc:(T.fields.find(x=>/unlockedByDLC/i.test(x.name))||{}).name||null,
      descricao:T.methods.some(m=>m.name==="get_description")};
   }
   return null;
  };
  const candidatos=[];
  for(const c of C){
   const dict=c.fields.find(f=>f.static&&f.access==="public"&&/^Dictionary<int,(\w+)>$/.test(f.type));
   if(!dict)continue;
   const X=/^Dictionary<int,(\w+)>$/.exec(dict.type)[1];
   const lists=c.fields.filter(f=>f.static&&f.access==="public"&&isList(f.type,X));
   const load=c.methods.find(m=>m.static&&m.access==="public"&&m.name==="Load"&&!m.params.length);
   const Xc=by(X);
   if(!lists.length||!load||!Xc)continue;
   const ficha=fichaDe(Xc);
   candidatos.push({classe:c.name,item:X,ficha:!!ficha});
   if(ficha&&!found.registro){const principal=(lists.find(l=>/^(all|tudo|todos|items|lista)$/i.test(l.name))||lists[0]).name;found.registro={classe:c.name,item:X,byId:dict.name,principal,listas:lists.map(l=>l.name),load:load.name};found.ficha=ficha;}
  }
  found.candidatos=candidatos;
  if(!found.registro)throw Error("Não achei banco de itens construíveis (Dictionary<int,X> + List<X> + Load() com ficha de preço/ícone). Candidatos: "+candidatos.map(c=>c.classe+"→"+c.item).join(", "));
  const X=found.registro.item;
  if(!found.ficha)throw Error("Não achei a ficha do item (id, preço, liberado, ícone, get_name) em "+X);
  for(const c of C){
   const l=c.fields.find(f=>f.access==="public"&&!f.static&&isList(f.type,X)&&/unlocked/i.test(f.name));
   if(!l)continue;
   const ids=c.fields.find(f=>f.access==="public"&&f.type==="List<int>"&&/unlocked.*ids?$/i.test(f.name));
   const hooks=c.methods.filter(m=>!m.static&&/^(Init|Load|CheckUnlocked\w*)$/.test(m.name)).map(m=>m.name);
   found.desbloqueio={classe:c.name,lista:l.name,ids:ids?ids.name:null,ganchos:[...new Set(hooks)]};break;
  }
  for(const c of C){
   const l=c.fields.find(f=>!f.static&&isList(f.type,X)&&/all/i.test(f.name));
   /* só classe de MENU (nunca a lista dos objetos já construídos no mapa, ex. DungeonObjects.all) */
   if(l&&/menu|build|shop|store|catalog/i.test(c.name)&&c.methods.some(m=>m.name==="Start")&&c.name!==found.registro.classe){found.menu={classe:c.name,lista:l.name,acesso:l.access};break;}
  }
  Object.defineProperty(found,"_by",{value:by,enumerable:false});
  found.subtipos=C.filter(c=>c.extends===X).map(c=>({classe:c.name,enums:c.fields.filter(f=>{const e=by(f.type);return e&&e.extends==="Enum"&&!f.static;}).map(f=>({campo:f.name,tipo:f.type,valores:by(f.type).fields.filter(x=>x.static).map(x=>x.name)})),flags:c.fields.filter(f=>f.type==="bool"&&f.access==="public").map(f=>f.name)}));
  return found;
 }

 const marca=t=>{let a=2166136261,b=5381;for(const c of t){const k=c.codePointAt(0);a=Math.imul(a^k,16777619)>>>0;b=(Math.imul(b,33)^k)>>>0;}return a.toString(16)+b.toString(16);};
 const cs=s=>'"'+String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';
 function validar(spec,d){
  if(!spec||!Array.isArray(spec.itens)||!spec.itens.length||spec.itens.length>20)throw Error("mod.json: lista de itens (1 a 20) necessária");
  const by=n=>d._by(n);
  const ids=new Set();
  for(const it of spec.itens){
   if(!Number.isSafeInteger(it.id)||it.id<10000||it.id>2000000000)throw Error("id do item deve ser inteiro ≥ 10000 (longe dos ids do jogo)");
   if(ids.has(it.id))throw Error("id repetido: "+it.id);ids.add(it.id);
   if(!/^[\w .,'À-ÿ()!-]{1,40}$/.test(it.nome||""))throw Error("nome inválido: "+it.nome);
   if(!Number.isSafeInteger(it.preco)||it.preco<0||it.preco>1e7)throw Error("preço inválido em "+it.nome);
   if(!/^[\w.-]+\.png$/i.test(it.icone||""))throw Error("ícone deve ser .png simples: "+it.icone);
   if(d.ficha.categorias.length&&!d.ficha.categorias.includes(it.categoria))throw Error("categoria "+it.categoria+" não existe no jogo ("+d.ficha.categorias.join(", ")+")");
   const sub=d.subtipos.find(s=>s.classe===it.base.tipo);
   if(!sub&&it.base.tipo!==d.registro.item)throw Error("tipo-base "+it.base.tipo+" não herda de "+d.registro.item);
   if(it.base.campo){const e=sub&&sub.enums.find(x=>x.campo===it.base.campo);if(!e||!e.valores.includes(it.base.valor))throw Error("campo/valor-base inválido: "+it.base.campo+"="+it.base.valor);}
   for(const fl of it.base.excluirSeVerdadeiro||[])if(!sub||!sub.flags.includes(fl))throw Error("campo "+fl+" não existe em "+it.base.tipo);
   if(!["caveira-tochas","caveira-boca","carta-porta","modelo3d","sala","nenhum"].includes(it.visual||"nenhum"))throw Error("visual desconhecido: "+it.visual);
   if(it.visual==="modelo3d"&&!/^[\w-]{1,40}$/.test(it.modelo||""))throw Error("modelo3d precisa de modelo (nome do .rmodelo.json, sem extensão)");
   if(it.visual==="sala"){if(it.base.tipo!=="Room")throw Error("cômodo precisa de tipo-base Room em "+it.nome);if(!/^[\w-]{1,40}$/.test(it.modelo||""))throw Error("cômodo "+it.nome+" precisa de modelo");const s=it.sala||{};for(const k of ["cura","comida"])if(s[k]!=null&&!(s[k]>0&&s[k]<=100))throw Error("sala."+k+" deve ser de 0 a 100 em "+it.nome);}
   if(it.tamanho&&!(Array.isArray(it.tamanho)&&it.tamanho.length===2&&it.tamanho.every(n=>Number.isInteger(n)&&n>=1&&n<=12)))throw Error("tamanho deve ser [largura, fundo] de 1 a 12 em "+it.nome);
   if(it.visual==="caveira-boca"&&!/^[\w.-]+\.png$/i.test(it.mundoAberta||""))throw Error("caveira-boca precisa de mundoAberta (.png da boca aberta)");
   if(it.visual==="carta-porta"){const pt=by(it.base.tipo);if(!pt||!pt.fields.some(f=>f.name==="open"&&f.type==="bool"))throw Error("carta-porta precisa de tipo-base com campo open:bool");}
   const cp=it.comportamento;
   if(cp){
    if(cp.tipo!=="morder-se-demorar")throw Error("comportamento desconhecido: "+cp.tipo);
    for(const k of ["tempoLimite","recarga","multiplicadorDano"])if(typeof cp[k]!=="number"||!(cp[k]>0)||cp[k]>100)throw Error("comportamento."+k+" deve ser número entre 0 e 100");
    const alvo=cp.alvo||{};
    const chain=n=>{const out=[];let c=by(n);while(c&&out.length<12){out.push(c);c=by(c.extends);}return out;};
    const ch=chain(alvo.classe);
    if(!ch.length)throw Error("classe-alvo "+alvo.classe+" não existe no jogo");
    if(!ch.some(c=>c.methods.some(m=>m.name==="TakeDamage"&&m.access==="public"&&m.params.length===3&&m.params[0]==="float")))throw Error("classe-alvo "+alvo.classe+" sem TakeDamage(float,Entity,bool) público");
    if(!/^[\w-]{1,30}$/.test(alvo.tag||""))throw Error("tag do alvo inválida");
    const bt=by(it.base.tipo);if(!bt||!bt.methods.some(m=>m.name==="OnTriggerEnter"))throw Error("tipo-base sem OnTriggerEnter para desligar o disparo original");
    if(!bt.fields.some(f=>f.name==="damage"&&f.type==="int"&&f.access==="public"))throw Error("tipo-base sem campo público damage:int para calcular a mordida");
   }
  }
  for(const m of spec.modos||[]){
   if(!/^[a-z0-9-]{2,30}$/.test(m.id||"")||!/^[\w .,'À-ÿ()!-]{1,40}$/.test(m.nome||""))throw Error("modo sem id ou nome válido");
   if(!/^[\w.-]+\.png$/i.test(m.icone||""))throw Error("ícone do modo deve ser .png simples: "+m.icone);
   if(m.herois!=null&&!(Number.isInteger(m.herois)&&m.herois>=0&&m.herois<=2000))throw Error("modo "+m.nome+": heróis de 0 a 2000");
   if(m.opcoes!=null&&!(Array.isArray(m.opcoes)&&m.opcoes.length<=4&&m.opcoes.every(n=>Number.isInteger(n)&&n>=1&&n<=2000)))throw Error("modo "+m.nome+": opções de 1 a 2000 heróis");
   for(const k of ["estoque","nascimento","forca","velocidade","armadilha"])if(m[k]!=null&&!(m[k]>=0.1&&m[k]<=100))throw Error("modo "+m.nome+": "+k+" de 0,1 a 100");
   if(m.porVez!=null&&!(Number.isInteger(m.porVez)&&m.porVez>=1&&m.porVez<=5))throw Error("modo "+m.nome+": porVez de 1 a 5");
  }
  for(const m of spec.monstros||[]){
   if(!Number.isSafeInteger(m.id)||m.id<10000||m.id>2000000000)throw Error("id do monstro deve ser inteiro ≥ 10000");
   if(ids.has(m.id))throw Error("id repetido: "+m.id);ids.add(m.id);
   if(!/^[\w .,'À-ÿ()!-]{1,40}$/.test(m.nome||""))throw Error("nome de monstro inválido: "+m.nome);
   if(!/^[\w-]{1,40}$/.test(m.modelo||""))throw Error("monstro "+m.nome+" precisa de modelo (nome do .rmodelo.json)");
   if(!/^[\w.-]+\.png$/i.test(m.icone||""))throw Error("ícone do monstro deve ser .png simples: "+m.icone);
   if(m.escala!=null&&!(m.escala>=0.1&&m.escala<=10))throw Error("escala de "+m.nome+" deve ficar entre 0,1 e 10");
   for(const k of ["vida","ataque"])if(m[k]!=null&&!(Number.isInteger(m[k])&&m[k]>=1&&m[k]<=1e6))throw Error(k+" de "+m.nome+" deve ser um número inteiro de 1 a 1000000");
   if(m.divide!=null&&!(Number.isInteger(m.divide)&&m.divide>=2&&m.divide<=5))throw Error("divide de "+m.nome+" deve ser de 2 a 5");
   if(!d.candidatos.some(c=>c.classe==="Monsters"))throw Error("o jogo não tem registro de monstros (Monsters) para receber "+m.nome);
  }
  if(!/^[a-z0-9-]{3,40}$/.test(spec.slug||""))throw Error("slug inválido");
 }

 function gerar(map,spec,opts={}){
  const d=discover(map);validar(spec,d);
  const R=d.registro,F=d.ficha,U=d.desbloqueio,M=d.menu,X=R.item;
  const itens=spec.itens.map(it=>"new ItemNovo{Id="+it.id+",Nome="+cs(it.nome)+",Descricao="+cs(it.descricao||"")+",Preco="+it.preco+",Icone="+cs(it.icone)+",Mundo="+cs(it.mundo||it.icone)+",Visual="+cs(it.visual||"nenhum")+",Modelo="+cs(it.modelo||"")+",Oculto="+(it.oculto?"true":"false")+",SemParedes="+(it.semParedes?"true":"false")+",BaseMaior="+(it.visual==="modelo3d"?"true":"false")+",GiroY="+(+(it.giroY||0))+"f"+(it.tamanho?",Largura="+it.tamanho[0]+",Fundo="+it.tamanho[1]:"")+",Categoria="+cs(it.categoria)+",BaseTipo="+cs(it.base.tipo)+",BaseCampo="+cs(it.base.campo||"")+",BaseValor="+cs(it.base.valor||"")+",Excluir=new string[]{"+(it.base.excluirSeVerdadeiro||[]).map(cs).join(",")+"},MundoAberta="+cs(it.mundoAberta||"")+",Comportamento="+cs(it.comportamento?it.comportamento.tipo:"")+(it.comportamento?",TempoLimite="+it.comportamento.tempoLimite+"f,Recarga="+it.comportamento.recarga+"f,MultDano="+it.comportamento.multiplicadorDano+"f,Tag="+cs(it.comportamento.alvo.tag):"")+"}").join(",\n   ");
  const temSala=spec.itens.some(i=>i.visual==="sala"),temModo=(spec.modos||[]).length>0;
  const modelos=temSala||temModo||(spec.monstros||[]).length>0||spec.itens.some(i=>i.visual==="modelo3d"||i.visual==="carta-porta");
  const comport=spec.itens.filter(i=>i.comportamento);
  const alvoClasse=comport.length?comport[0].comportamento.alvo.classe:null;
  const basesComport=[...new Set(comport.map(i=>i.base.tipo))];
  const adds=R.listas.filter(l=>l!==R.principal).map(l=>"if("+R.classe+"."+l+"!=null&&!"+R.classe+"."+l+".Contains(g)) "+R.classe+"."+l+".Add(g);").join(" ");
  const unlockHooks=U?U.ganchos.map((h,i)=>`[HarmonyPatch(typeof(${U.classe}),${cs(h)})] static class P_Libera${i}{ static void Postfix(${U.classe} __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }`).join("\n"):"";
  const code=`// Gerado pelo RIP (core/mod-unity.js) em ${opts.data||"?"} a partir do mapa de classes do jogo.
// Não edite à mão: edite mod.json e gere de novo pelo RIP. Pedido: ${spec.titulo}
using System; using System.Collections.Generic; using System.IO; using System.Linq;
using BepInEx; using BepInEx.Logging; using HarmonyLib; using UnityEngine;

namespace RipMod {
${R.classe==="GridObjects"&&X==="GridObject"&&F.classe==="Info"?"using GridObjects = Pooling.GridObjects;\nusing Info = GridObject.Info;":""}
[BepInPlugin(${cs("rip.mod."+spec.slug)}, ${cs(spec.titulo)}, ${cs(spec.versao||"1.0.0")})]
public class Plugin : BaseUnityPlugin {
 /* muda junto com o pedido: a DLL nova obriga a arena a testar de novo */
 internal const string Pedido=${cs(marca(JSON.stringify(spec)))};
 internal static ManualLogSource Log; internal static string Pasta;
 void Awake(){ Log=Logger; Pasta=Path.GetDirectoryName(Info.Location); var h=new Harmony(${cs("rip.mod."+spec.slug)}); h.PatchAll(); ${modelos?"Seguro.Rodar(\"saves isolados\",()=>SavesIsolados.Ligar(h)); Seguro.Rodar(\"lista de monstros\",()=>Modelos.LerConfig()); var vig=new GameObject(\"RIP_Vigia\"); vig.hideFlags=HideFlags.HideAndDontSave; DontDestroyOnLoad(vig); vig.AddComponent<VigiaMonstros>(); Seguro.Rodar(\"cômodos\",()=>Salas.LerConfig()); Seguro.Rodar(\"modos\",()=>Modos.Ligar()); if(Arena.Ativa){ SalasArena.Ligar(); ModosArena.Ligar(); Arena.Ligar(); } ":""}Log.LogInfo("RIP: mod carregado com "+Itens.Lista.Length+" itens novos${modelos?" e \"+Modelos.Monstros.Count+\" monstros novos":""}"); }
}
/* RIP-ARENA-v1 · erro dentro do mod nunca pode interromper o jogo: registra e segue */
public static class Seguro { static readonly HashSet<string> ditos=new HashSet<string>(); public static void Rodar(string onde,Action f){ try{ f(); }catch(Exception e){ if(ditos.Add(onde+e.GetType().Name)) Debug.LogError("RIP: erro em "+onde+": "+e); } } }
public class ItemNovo { public int Id, Preco; public string Nome, Descricao, Icone, Mundo, MundoAberta, Visual, Categoria, BaseTipo, BaseCampo, BaseValor, Comportamento, Tag; public string[] Excluir; public float TempoLimite, Recarga, MultDano; public string Modelo=""; public bool SemParedes, BaseMaior, Oculto; public float GiroY, Fator=1f; public int Largura, Fundo; }

public static class Itens {
 public static readonly ItemNovo[] Lista = new ItemNovo[]{
   ${itens}
 };
 /* item aposentado (Oculto): existe para o jogo salvo antigo abrir, mas saiu da loja */
 public static ItemNovo[] NaLoja { get { return Lista.Where(i=>!i.Oculto).ToArray(); } }
 public static readonly Dictionary<int,ItemNovo> PorId = new Dictionary<int,ItemNovo>();
 public static readonly List<${X}> Criados = new List<${X}>();
 static GameObject guarda; public static Transform Guarda { get { return guarda.transform; } }
 /* objeto de apoio (porta que já vem no cômodo, descanso): o save encontra, mas não aparece na loja */
 public static void Publicar(${X} g,int id){ if(${R.classe}.${R.byId}.ContainsKey(id)){ Plugin.Log.LogError("RIP: conflito no ID "+id); return; } ${R.classe}.${R.principal}.Add(g); ${adds} ${R.classe}.${R.byId}.Add(id,g); }
 public static Texture2D Textura(string arq){
  var p=Path.Combine(Plugin.Pasta,arq);
  if(!File.Exists(p)){ Plugin.Log.LogWarning("RIP: imagem ausente "+p); return null; }
  var t=new Texture2D(2,2,TextureFormat.RGBA32,false); ImageConversion.LoadImage(t,File.ReadAllBytes(p));
  t.filterMode=FilterMode.Point; t.wrapMode=TextureWrapMode.Clamp; return t;
 }
 static ${X} Base(ItemNovo it){
  ${modelos?`if(it.Visual=="carta-porta"&&it.BaseTipo=="Door"){ var pn=Salas.PortaNormal(); if(pn!=null) return pn; }`:""}
  ${X} maior=null; int maiorArea=-1; bool barato=it.Visual=="sala"; int melhor=int.MaxValue;
  foreach(var g in ${R.classe}.${R.principal}){
   if(g==null||g.${F.campo}==null||PorId.ContainsKey(g.${F.campo}.id)) continue;
   if(g.GetType().Name!=it.BaseTipo) continue;
   ${F.categoria?`if(g.${F.campo}.${F.categoria}.ToString()!=it.Categoria) continue;`:""}
   var tr=Traverse.Create(g);
   if(it.BaseCampo.Length>0){ var v=tr.Field(it.BaseCampo).GetValue(); if(v==null||v.ToString()!=it.BaseValor) continue; }
   if(it.Excluir.Any(c=>tr.Field(c).GetValue() is bool b && b)) continue;
   if(barato){ int nota=(g.${F.campo}.${F.liberado}?0:1000000)+g.${F.campo}.${F.preco}; if(nota<melhor){ melhor=nota; maior=g; } continue; }
   if(it.BaseMaior){ var sz=tr.Field("size").GetValue<Vector2Int>(); int area=sz.x*sz.y; if(maior==null||area>maiorArea){ maior=g; maiorArea=area; } continue; }
   return g;
  }
  return maior;
 }
 public static void Registrar(){
  if(Criados.Count>0||${R.classe}.${R.principal}==null||${R.classe}.${R.principal}.Count==0) return;
  if(${R.classe}.${R.byId}==null) return;
  var ids=new HashSet<int>();
  foreach(var item in Lista){
   if(!ids.Add(item.Id)||${R.classe}.${R.byId}.ContainsKey(item.Id)||${R.classe}.${R.principal}.Any(existing=>existing!=null&&existing.${F.campo}!=null&&existing.${F.campo}.id==item.Id)){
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
   var g=go.GetComponent<${X}>();
   if(g==null||g.${F.campo}==null||object.ReferenceEquals(g.${F.campo},b.${F.campo})){
    UnityEngine.Object.Destroy(go);
    Plugin.Log.LogError("RIP: dados não isolados para "+it.Nome);
    return;
   }
   g.${F.campo}.id=it.Id; g.${F.campo}.${F.preco}=it.Preco; g.${F.campo}.${F.liberado}=true;${F.dlc?` g.${F.campo}.${F.dlc}=null;`:""}
   var tx=Textura(it.Icone); if(tx!=null) g.${F.campo}.${F.icone}=Sprite.Create(tx,new Rect(0,0,tx.width,tx.height),new Vector2(0.5f,0.5f),tx.width);
   /* cenário maior que o objeto-base: muda quantos quadrados ocupa e a colisão junto */
   if(it.Largura>0){ var ft=Traverse.Create(g).Field("size"); if(ft.FieldExists()){ var s0=ft.GetValue<Vector2Int>(); it.Fator=Mathf.Max(it.Largura,it.Fundo)/(float)Mathf.Max(1,Mathf.Max(s0.x,s0.y)); ft.SetValue(new Vector2Int(it.Largura,it.Fundo)); foreach(var bc in go.GetComponentsInChildren<BoxCollider>(true)){ bc.size=Vector3.Scale(bc.size,new Vector3(it.Fator,1f,it.Fator)); bc.center=Vector3.Scale(bc.center,new Vector3(it.Fator,1f,it.Fator)); } } }
   try{ Visuais.Aplicar(go,it); }catch(Exception e){ Plugin.Log.LogWarning("RIP: visual de "+it.Nome+" falhou: "+e.Message); }
   ${R.classe}.${R.principal}.Add(g); ${adds} ${R.classe}.${R.byId}.Add(it.Id,g); PorId.Add(it.Id,it); if(it.Oculto){ g.placeable=false; return; } Criados.Add(g);
   Plugin.Log.LogInfo("RIP: criado "+it.Nome+" (id "+it.Id+", preço "+it.Preco+") a partir de "+b.name);
 }
 ${U?`public static void Liberar(${U.classe} p){
  Registrar(); if(p==null||p.${U.lista}==null) return;
  foreach(var g in Criados){ if(!p.${U.lista}.Contains(g)) p.${U.lista}.Add(g);${U.ids?` if(p.${U.ids}!=null&&!p.${U.ids}.Contains(g.${F.campo}.id)) p.${U.ids}.Add(g.${F.campo}.id);`:""} }
 }`:""}
}

[HarmonyPatch(typeof(${R.classe}),${cs(R.load)})] static class P_Banco{ static void Postfix(){ Seguro.Rodar("registrar itens",()=>Itens.Registrar()); } }
[HarmonyPatch(typeof(${F.classe}),"get_name")] static class P_Nome{ static void Postfix(${F.classe} __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Nome; } }
${F.descricao?`[HarmonyPatch(typeof(${F.classe}),"get_description")] static class P_Desc{ static void Postfix(${F.classe} __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Descricao; } }`:""}
${unlockHooks}
${basesComport.map((b,i)=>`/* itens com comportamento próprio: o disparo original (${b}.OnTriggerEnter) não roda para eles */
[HarmonyPatch(typeof(${b}),"OnTriggerEnter")] static class P_Disparo${i}{ static bool Prefix(${b} __instance){ ItemNovo it; return !(__instance!=null&&__instance.${F.campo}!=null&&Itens.PorId.TryGetValue(__instance.${F.campo}.id,out it)&&it.Comportamento.Length>0); } }`).join("\n")}
${M?`[HarmonyPatch(typeof(${M.classe}),"Start")] static class P_Menu{ static void Postfix(${M.classe} __instance){ Seguro.Rodar("menu de construir",()=>Por(__instance)); } static void Por(${M.classe} __instance){ Itens.Registrar(); var l=Traverse.Create(__instance).Field(${cs(M.lista)}).GetValue<List<${X}>>(); if(l==null) return; bool mudou=false; foreach(var g in Itens.Criados) if(!l.Contains(g)){ l.Add(g); mudou=true; } if(mudou) Plugin.Log.LogInfo("RIP: itens novos no menu de construir"); } }`:""}

/* Visual no mundo: placa pixel art feita com o MATERIAL do próprio objeto (shader do jogo, sem tela rosa). */
public static class Visuais {
 public static void Aplicar(GameObject go, ItemNovo it){
  if(it.Visual=="nenhum") return;
  ${modelos?`if(it.Visual=="modelo3d"){ Modelos.AplicarItem(go,it); return; }
  if(it.Visual=="sala"){ Salas.Aplicar(go,it); return; }`:""}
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
   ${alvoClasse?`if(it.Comportamento=="morder-se-demorar"){
    var m=go.AddComponent<Mandibula>();
    m.tempoLimite=it.TempoLimite; m.recarga=it.Recarga; m.tagAlvo=it.Tag; m.alcance=Mathf.Max(b.size.x,b.size.z,0.8f)*0.5f+0.35f; m.placa=placa.transform; m.olhar=olhar; m.olhos=luzes.ToArray();
    m.mat=placa.GetComponent<MeshRenderer>().sharedMaterial; m.fechada=tx; m.aberta=Itens.Textura(it.MundoAberta);
    var basico=go.GetComponent<${spec.itens.find(i=>i.comportamento).base.tipo}>(); m.dano=(basico!=null?basico.damage:10)*it.MultDano;
   }`:""}
  } else if(it.Visual=="carta-porta"){
   var porta=go.GetComponent(it.BaseTipo); CartaCobre.Vestir(go,porta,rend,tx);
  }
 }
 public static GameObject Placa(GameObject pai, Renderer modelo, Texture2D tx, string nome){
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
${alvoClasse?`/* Caveirona: abre a boca e encara quem chega; quem demora mais que tempoLimite leva a mordida (boca fecha + dano). */
public class Mandibula : MonoBehaviour {
 public float tempoLimite=2.5f, recarga=3f, dano=30f; public string tagAlvo="Hero";
 public Texture2D aberta, fechada; public Material mat; public Transform placa; public Olhar olhar; public Light[] olhos;
 /* RIP-PRESENCA-v1: quem está em cima é medido pela posição (4× por segundo), não pelos eventos de colisão:
    o guerreiro anda com o próprio navegador do jogo e entra/sai do gatilho a toda hora, o que zerava o relógio da mordida. */
 readonly Dictionary<${alvoClasse},float> dentro=new Dictionary<${alvoClasse},float>(), visto=new Dictionary<${alvoClasse},float>();
 public float alcance=0.85f; const float Tolerancia=0.6f;
 static ${alvoClasse}[] todos=new ${alvoClasse}[0]; static float lidoEm=-1f; float olharEm;
 static ${alvoClasse}[] Todos(){ if(Time.unscaledTime-lidoEm>0.2f||Time.unscaledTime<lidoEm){ lidoEm=Time.unscaledTime; todos=UnityEngine.Object.FindObjectsOfType<${alvoClasse}>(); } return todos; }
 float pronto; bool aberto;
 bool Construida(){ var g=GetComponent<${X}>(); if(g==null) return false; var v=Traverse.Create(g).Property("isBuilt").GetValue(); return v is bool b && b; }
 void Start(){ var r=placa!=null?placa.GetComponent<MeshRenderer>():null; if(r!=null) mat=r.material; /* material próprio desta cópia */ Trocar(fechada); aberto=false; }
 bool EmCima(${alvoClasse} h){ if(h==null||!h.isAlive||!h.gameObject.activeInHierarchy) return false; var d=h.transform.position-transform.position; return Mathf.Abs(d.x)<=alcance&&Mathf.Abs(d.z)<=alcance&&Mathf.Abs(d.y)<=2f; }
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
}`:""}
/* a carta veste a folha da porta normal do jogo: cobre os dois lados inteiros e abre junto com ela */
public class CartaCobre : MonoBehaviour {
 public Transform[] cartas; public Bounds folha; public bool larguraX=true;
 public static void Vestir(GameObject go,Component porta,Renderer tinta,Texture2D tx){
  var c=go.AddComponent<CartaCobre>(); var velha=go.transform.Find("RIP_Placa"); if(velha!=null) UnityEngine.Object.DestroyImmediate(velha.gameObject);
  var partes=new List<KeyValuePair<Transform,Bounds>>(); var hs=porta!=null?Traverse.Create(porta).Field("hinges").GetValue() as System.Collections.IEnumerable:null;
  if(hs!=null) foreach(var h in hs){ var t=Traverse.Create(h).Field("modelToMove").GetValue<Transform>(); if(t==null) continue; bool tem=false; var b=new Bounds(); var inv=go.transform.worldToLocalMatrix; foreach(var mf in t.GetComponentsInChildren<MeshFilter>(true)){ if(mf.sharedMesh==null||mf.GetComponent<MeshRenderer>()==null) continue; var m=inv*mf.transform.localToWorldMatrix; var lb=mf.sharedMesh.bounds; foreach(var x in new[]{-1,1}) foreach(var y in new[]{-1,1}) foreach(var z in new[]{-1,1}){ var p=m.MultiplyPoint3x4(lb.center+Vector3.Scale(lb.extents,new Vector3(x,y,z))); if(!tem){ b=new Bounds(p,Vector3.zero); tem=true; } else b.Encapsulate(p); } } if(tem) partes.Add(new KeyValuePair<Transform,Bounds>(t,b)); }
  if(partes.Count==0) return; var tudo=partes[0].Value; foreach(var p in partes) tudo.Encapsulate(p.Value); c.folha=tudo; c.larguraX=tudo.size.x>=tudo.size.z; var l=new List<Transform>(); float L0=c.larguraX?tudo.min.x:tudo.min.z, LT=c.larguraX?tudo.size.x:tudo.size.z;
  foreach(var p in partes) foreach(var lado in new[]{-1,1}){ var b=p.Value; var q=Visuais.Placa(go,tinta,tx,"RIP_Carta"); float larg=c.larguraX?b.size.x:b.size.z, prof=(c.larguraX?b.extents.z:b.extents.x)+0.015f; q.transform.localScale=new Vector3(larg,b.size.y,1); q.transform.localPosition=b.center+(c.larguraX?new Vector3(0,0,lado*prof):new Vector3(lado*prof,0,0)); q.transform.localRotation=Quaternion.LookRotation(c.larguraX?new Vector3(0,0,-lado):new Vector3(-lado,0,0));
   /* porta de duas folhas: cada uma leva a sua metade da carta */
   float u0=((c.larguraX?b.min.x:b.min.z)-L0)/LT,u1=((c.larguraX?b.max.x:b.max.z)-L0)/LT; bool vira=Vector3.Dot(q.transform.localRotation*Vector3.right,c.larguraX?Vector3.right:Vector3.forward)<0; if(vira){ float a=1-u1; u1=1-u0; u0=a; } var me=UnityEngine.Object.Instantiate(q.GetComponent<MeshFilter>().sharedMesh); var uv=me.uv; for(int i=0;i<uv.Length;i++) uv[i]=new Vector2(Mathf.Lerp(u0,u1,uv[i].x),uv[i].y); me.uv=uv; q.GetComponent<MeshFilter>().sharedMesh=me;
   q.transform.SetParent(p.Key,true); l.Add(q.transform); }
  c.cartas=l.ToArray();
 }
 /* quanto da folha está coberto por carta, de frente ou de trás (0 a 1) */
 public float Cobertura(bool frente){ float area=0; var inv=transform.worldToLocalMatrix; foreach(var q in cartas){ var c=inv.MultiplyPoint3x4(q.position); if(((larguraX?c.z-folha.center.z:c.x-folha.center.x)>0)!=frente) continue; var x=inv.MultiplyVector(q.TransformVector(Vector3.right)).magnitude; var y=inv.MultiplyVector(q.TransformVector(Vector3.up)).magnitude; area+=x*y; } return area/Mathf.Max(1e-4f,(larguraX?folha.size.x:folha.size.z)*folha.size.y); }
}
public class Chama : MonoBehaviour { public Light luz; float b0; void Start(){ b0=luz!=null?luz.intensity:1f; } void Update(){ if(luz!=null) luz.intensity=b0*(0.7f+0.3f*Mathf.PerlinNoise(Time.time*7f,transform.position.x*3f)); } }
}
`;
  const managed=opts.managed||"$(Jogo)\\"+(opts.dataDir||"Jogo_Data")+"\\Managed";
  const refs=["Assembly-CSharp","UnityEngine","UnityEngine.CoreModule","UnityEngine.ImageConversionModule","UnityEngine.PhysicsModule"].concat(modelos?["Newtonsoft.Json","AstarPathfindingProject","UnityEngine.UI","UnityEngine.UIModule","UnityEngine.TextRenderingModule","UnityEngine.AnimationModule","UnityEngine.ParticleSystemModule","UnityEngine.InputLegacyModule"]:[]).map(n=>`  <Reference Include="${n}"><HintPath>${managed}\\${n}.dll</HintPath><Private>false</Private></Reference>`).concat(["BepInEx","0Harmony"].map(n=>`  <Reference Include="${n}"><HintPath>$(BepCore)\\${n}.dll</HintPath><Private>false</Private></Reference>`)).join("\n");
  const csproj=`<Project Sdk="Microsoft.NET.Sdk">
 <PropertyGroup>
  <TargetFramework>netstandard2.1</TargetFramework>
  <AssemblyName>RipMod.${spec.slug}</AssemblyName>
  <LangVersion>latest</LangVersion>
  <Nullable>disable</Nullable>
  <GenerateDocumentationFile>false</GenerateDocumentationFile>
  <Jogo>${opts.jogo||"C:\\Jogo"}</Jogo>
  <BepCore Condition="'$(BepCore)'==''">$(Jogo)\\BepInEx\\core</BepCore>
 </PropertyGroup>
 <ItemGroup>
${refs}
 </ItemGroup>
</Project>
`;
  const plug="%JOGO%\\BepInEx\\plugins\\RipMod."+spec.slug;
  const bat=`@echo off
rem Gerado pelo RIP: compila o mod e instala no jogo. Log em compilar.log.
setlocal
cd /d "%~dp0"
set "JOGO=${opts.jogo||"C:\\Jogo"}"
echo [RIP] %date% %time% > compilar.log
if not exist "%JOGO%\\BepInEx\\core\\BepInEx.dll" (echo [RIP] BepInEx nao instalado no jogo >> compilar.log & exit /b 2)
where dotnet >> compilar.log 2>&1 || (echo [RIP] dotnet nao encontrado >> compilar.log & exit /b 3)
dotnet build "RipMod.${spec.slug}.csproj" -c Release -o saida >> compilar.log 2>&1
if errorlevel 1 (echo [RIP] COMPILACAO FALHOU >> compilar.log & exit /b 1)
if not exist "${plug}" mkdir "${plug}"
copy /y "saida\\RipMod.${spec.slug}.dll" "${plug}\\" >> compilar.log
${[...new Set(spec.itens.flatMap(i=>[i.icone,i.mundo||i.icone,i.mundoAberta].filter(Boolean)).concat((spec.monstros||[]).concat(spec.modos||[]).map(m=>m.icone)))].map(f=>`copy /y "${f}" "${plug}\\" >> compilar.log`).join("\n")}${modelos?`
copy /y "rip-*.json" "${plug}\\" >> compilar.log
xcopy /y /i /q "modelos" "${plug}\\modelos" >> compilar.log`:""}
echo [RIP] OK: mod instalado em ${plug} >> compilar.log
exit /b 0
`;
  const passos=[
   "1 · O que o RIP leu: "+map.counts.types+" classes do jogo. Banco de itens: "+R.classe+" (static "+R.byId+" + listas "+R.listas.join(", ")+", carregado em "+R.classe+"."+R.load+"()).",
   "2 · Ficha de cada item: "+X+"."+F.campo+" ("+F.classe+"): id, "+F.preco+" (preço), "+F.liberado+" (liberado), "+F.icone+" (ícone)"+(F.categoria?", "+F.categoria+" ("+F.categorias.join("/")+")":"")+". Nome e descrição vêm de "+F.classe+".get_name()/get_description().",
   "3 · Desbloqueio: "+(U?U.classe+"."+U.lista+(U.ids?" + "+U.ids:"")+", recalculado em "+U.ganchos.join("/"):"não encontrado")+". Menu de construir: "+(M?M.classe+"."+M.lista:"não encontrado")+".",
   "4 · Técnica: BepInEx 5 carrega o plugin; Harmony coloca código DEPOIS (Postfix) de métodos do jogo sem alterar o arquivo do jogo. Desinstalar = apagar a pasta do plugin.",
   "5 · Como o item nasce: depois de "+R.classe+"."+R.load+"(), o mod clona um objeto-base ("+spec.itens.map(i=>i.base.tipo+(i.base.campo?" "+i.base.campo+"="+i.base.valor:"")).join("; ")+"), troca id, preço, liberado e ícone, e registra no banco (incluindo "+R.byId+", que o save usa para recarregar).",
   "6 · Nome e descrição: Postfix em get_name/get_description devolve o texto novo quando o id é de um item do mod.",
   "7 · Já disponível no início: Postfix em "+(U?U.ganchos.join("/"):"(sem desbloqueio)")+" coloca os itens na lista de liberados do jogador; o menu recebe os itens antes de montar os botões.",
   "8 · Visual e comportamento novos: placa pixel art com o MATERIAL do próprio objeto (mesmo shader do jogo, sem tela rosa) e luzes com chama tremulando (Perlin)."+(spec.itens.some(i=>i.comportamento)?" Caveirona: o disparo original ("+[...new Set(spec.itens.filter(i=>i.comportamento).map(i=>i.base.tipo))].join("/")+".OnTriggerEnter) é desligado só para ela (Prefix que devolve false); o componente Mandibula abre a boca quando um alvo com tag \""+spec.itens.find(i=>i.comportamento).comportamento.alvo.tag+"\" entra, vira para encará-lo e, se ele ficar mais de "+spec.itens.find(i=>i.comportamento).comportamento.tempoLimite+" s, fecha a boca e chama TakeDamage(dano, null, false) — a MESMA chamada que o IL da armadilha original usa — com dano = damage-base × "+spec.itens.find(i=>i.comportamento).comportamento.multiplicadorDano+"; recarga "+spec.itens.find(i=>i.comportamento).comportamento.recarga+" s.":"")+(spec.itens.some(i=>i.visual==="carta-porta")?" Porta do Ás: o componente CartaCobre veste os dois lados da folha da porta normal do jogo; a carta acompanha a dobradiça quando ela abre.":""),
   "9 · Cuidado: um save que usa itens do mod precisa do mod para carregar. Ids "+spec.itens.map(i=>i.id).join(", ")+" foram escolhidos longe dos ids do jogo.",
   "10 · Para mudar: edite mod.json (nome, preço, ícone, base) e peça ao RIP para gerar de novo; depois rode COMPILAR_E_INSTALAR.bat."
  ];
  const t=Number.isSafeInteger(opts.at)?opts.at:Date.now();
  const P="projeto:mod-"+spec.slug,A="aula:mod-"+spec.slug;
  const nodes=[{id:P,type:"projeto",label:("Mod · "+spec.titulo).slice(0,100),count:1,last:t},{id:A,type:"aula",label:("Como o RIP editou: "+spec.titulo).slice(0,100),count:1,last:t}];
  const edges=[{from:P,to:A,type:"ensina",count:1,last:t}];
  for(const [k,v] of [["banco",R.classe],["ficha",F.classe],["desbloqueio",U&&U.classe],["menu",M&&M.classe]])if(v){const id="tema:mod-"+spec.slug+"/"+k;nodes.push({id,type:"tema",label:(k+": "+v).slice(0,100),count:1,last:t});edges.push({from:A,to:id,type:"usa",count:1,last:t});}
  for(const it of spec.itens){const id="evidencia:mod-"+spec.slug+"/item-"+it.id;nodes.push({id,type:"evidencia",label:(it.nome+" · preço "+it.preco).slice(0,100),count:1,last:t});edges.push({from:P,to:id,type:"cria",count:1,last:t});}
  const grafo={schema:"rip-learning-graph/1",version:1,enabled:true,nodes,edges,events:[{id:"ev-mod-"+t.toString(36),kind:"evidence",at:t,nodes:[P,A],outcome:"mod gerado pelo RIP",source:"rip:mod-unity"}]};
  const verificar=`@echo off
rem Gerado pelo RIP: SÓ compila (não instala nada no jogo). Usa as DLLs do BepInEx da pasta lib ao lado. Log em verificar.log.
cd /d "%~dp0"
echo [RIP] %date% %time% > verificar.log
dotnet build "RipMod.${spec.slug}.csproj" -c Release -o saida-teste -p:BepCore="%~dp0lib" >> verificar.log 2>&1
if errorlevel 1 (echo [RIP] COMPILACAO FALHOU >> verificar.log & exit /b 1)
echo [RIP] COMPILOU OK >> verificar.log
`;
  const MODS=modelos?(typeof require==="function"?require("./mod-unity-modelos.js"):globalThis.RIPModUnityModelos):null;
  const ARENA=modelos?(typeof require==="function"?require("./mod-unity-arena.js"):globalThis.RIPModUnityArena):null;
  const SALAS=modelos?(typeof require==="function"?require("./mod-unity-salas.js"):globalThis.RIPModUnitySalas):null,MODOS=modelos?(typeof require==="function"?require("./mod-unity-modos.js"):globalThis.RIPModUnityModos):null;
  const salas=spec.itens.filter(i=>i.visual==="sala").map(i=>{const a=(opts.salas||{})[i.id];if(!a)throw Error("cômodo "+i.nome+" sem o cenário analisado");const s=i.sala||{};return {id:i.id,nome:i.nome,anatomia:a,encaixe:!!s.encaixe,portasFixas:s.portasFixas!==false&&!a.teleporte,vela:!!s.vela,janela:!!s.janela,descanso:!!s.descanso&&a.assentos.length>0,cura:s.cura||2,comida:s.comida||5};});
  const extra=modelos?{["Salas.cs"]:SALAS.codigo,["Modos.cs"]:MODOS.codigo,["rip-salas.json"]:JSON.stringify(salas),["rip-modos.json"]:JSON.stringify((spec.modos||[]).map(m=>({niveis:[1,2,3],...m})),null,1),["Modelos.cs"]:MODS.codigo,["Arena.cs"]:ARENA.codigo,["rip-monstros.json"]:JSON.stringify((spec.monstros||[]).map(m=>({id:m.id,nome:m.nome,descricao:m.descricao||"",modelo:m.modelo,icone:m.icone,gigante:!!m.gigante,chefe:!!m.chefe,vida:m.vida||0,ataque:m.ataque||0,giroY:typeof m.giroY==="number"?m.giroY:180,escala:typeof m.escala==="number"?m.escala:1,divide:m.divide||0})),null,1)}:{};
  return {descoberta:d,arquivos:{...extra,["Plugin.cs"]:code,["RipMod."+spec.slug+".csproj"]:csproj,["COMPILAR_E_INSTALAR.bat"]:bat.replace(/\n/g,"\r\n"),["VERIFICAR_COMPILACAO.bat"]:verificar.replace(/\n/g,"\r\n")},aula:{titulo:"Como o RIP editou "+spec.titulo,passos},grafo};
 }
 return {discover,gerar};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createModUnity;else globalThis.RIPModUnity=createModUnity;

