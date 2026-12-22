"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class PoolProntoRIP {public static bool PodeEmitir(int n,bool gerador){return gerador&&n>0;}public static bool PodeRepor(bool mudou,bool aindaNosso){return mudou&&aindaNosso;}}';
const MATH='using System;class P{static void Main(){if(PoolProntoRIP.PodeEmitir(0,true)||!PoolProntoRIP.PodeEmitir(1,true)||PoolProntoRIP.PodeEmitir(4,false)||!PoolProntoRIP.PodeRepor(true,true)||PoolProntoRIP.PodeRepor(true,false)||PoolProntoRIP.PodeRepor(false,true))throw new Exception();Console.WriteLine("6/6 prontidao e posse, sem Unity");}}';
function generate(root,key){
 if(key!=="reparo-qa-7")throw Error("Receita QA desconhecida");
 const r=fs.realpathSync(root),rel="gerado/Plugin.cs",f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");
 const raw=fs.readFileSync(f);let s=raw.toString("utf8").replace(/\r\n/g,"\n");
 function one(x,y){if(s.split(x).length!==2)throw Error("Ancora da prontidao divergente: "+x.slice(0,70));s=s.replace(x,()=>y);}
 one("public sealed class CornetaCloneRIP : MonoBehaviour {",LIMITES+"\npublic sealed class CornetaCloneRIP : MonoBehaviour {");
 one('  var obj=new GameObject("RIP_QA_Corneta"); var c=obj.AddComponent<CornetaCloneRIP>();atual=c;',`  var generator=Game.Instance!=null?Game.Instance.heroGenerator:null;
  if(generator==null)return "precondicao: gerador ausente";
  var tr=Traverse.Create(generator);var pool=tr.Field("currentSpawnPool");
  if(!pool.FieldExists())return "precondicao: contrato do pool desconhecido";
  var original=pool.GetValue<List<Hero>>();List<Hero> temporario=null;
  if(!PoolProntoRIP.PodeEmitir(original==null?0:original.Count,true)){
   temporario=new List<Hero>();
   foreach(var key in new[]{"warriorPrefab","rangerPrefab"}){
    var prefab=tr.Field(key);if(!prefab.FieldExists())continue;var hero=prefab.GetValue<Hero>();
    if(hero!=null&&!temporario.Contains(hero))temporario.Add(hero);
   }
   if(!PoolProntoRIP.PodeEmitir(temporario.Count,true))return "precondicao: lista de prefabs nativos vazia";
  }
  var obj=new GameObject("RIP_QA_Corneta"); var c=obj.AddComponent<CornetaCloneRIP>();atual=c;`);
 one('  try {\n   c.Comecar(carga);', '  try {\n   if(temporario!=null)pool.SetValue(temporario);\n   c.Comecar(carga);');
 one('   c.Parar();\n   restaurou=!c.sessao.Ativa',`   c.Parar();
   bool poolRestaurado=temporario==null;
   if(PoolProntoRIP.PodeRepor(temporario!=null,object.ReferenceEquals(pool.GetValue<List<Hero>>(),temporario))){
    pool.SetValue(original);poolRestaurado=object.ReferenceEquals(pool.GetValue<List<Hero>>(),original);
   }
   restaurou=poolRestaurado&&!c.sessao.Ativa`);
 one('  g=Game.Instance;escolha=false;lote.Clear();limite=Time.realtimeSinceStartup+480f;',`  var pool=Traverse.Create(Game.Instance.heroGenerator).Field("currentSpawnPool");
  var disponiveis=pool.FieldExists()?pool.GetValue<List<Hero>>():null;
  if(!PoolProntoRIP.PodeEmitir(disponiveis==null?0:disponiveis.Count,true)){
   Plugin.Log.LogWarning("RIP Corneta: adiada sem pool de herois nativo pronto.");return;
  }
  g=Game.Instance;escolha=false;lote.Clear();limite=Time.realtimeSinceStartup+480f;`);
 const ar="gerado/Arena.cs",arPath=p.join(r,ar);if(fs.realpathSync(arPath)!==arPath)throw Error("Fonte redirecionada.");
 const old=fs.readFileSync(arPath);let foto=old.toString("utf8").replace(/\r\n/g,"\n");
 const a="  float giroMax=0f;var t0=Time.realtimeSinceStartup;";
 const b="   giroMax=JanelaGiroRIP.Maximo(giroMax,Quaternion.Angle(p0,faces[0].parent.localRotation));";
 if(foto.split(a).length!==2||foto.split(b).length!==2)throw Error("Ancora da foto de giro ausente.");
 foto=foto.replace(a,a+" bool capturou=false;").replace(b,b+'\n   if(!capturou&&giroMax>60f){capturou=true;try{Tirar("02-porta-as-aberta",g.gameObject,1.12f,false);}catch(Exception e){Nota("captura de giro: "+e.Message);}}');
 return {schema:S.KIND,group:"corneta",files:[{path:rel,before:S.digest(raw),proposed:s},{path:ar,before:S.digest(old),proposed:foto}]};
}
module.exports={generate,LIMITES,MATH};
