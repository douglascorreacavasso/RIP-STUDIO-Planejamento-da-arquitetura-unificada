"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class CornetaProvaLimiteRIP {public static bool Permite(int escolha,int n){return (escolha==200||escolha==500)&&n>=0&&n<=2;}}';
const MATH='using System;class P{static void Main(){if(!CornetaProvaLimiteRIP.Permite(200,2)||!CornetaProvaLimiteRIP.Permite(500,2)||CornetaProvaLimiteRIP.Permite(500,3)||CornetaProvaLimiteRIP.Permite(201,1))throw new Exception();Console.WriteLine("4/4 limite da prova, sem Unity");}}';
const SMOKE=`
 public static string ProvaCurtaArena(int carga,out int emitidos,out bool limite,out bool estoque,out bool dano,out bool restaurou){
  limite=false; estoque=false; dano=false; restaurou=false;emitidos=0;
  if(!Arena.Ativa||!Environment.GetCommandLineArgs().Contains("-ripCornetaSmoke")||!CornetaProvaLimiteRIP.Permite(carga,2)||atual!=null)return "prova nao habilitada";
  var obj=new GameObject("RIP_QA_Corneta"); var c=obj.AddComponent<CornetaCloneRIP>();atual=c;
  var camp=Pooling.GridObjects.all.OfType<Campfire>().FirstOrDefault(x=>x!=null);
  var trap=Dungeon.Instance.objects.all.OfType<Trap>().FirstOrDefault(x=>x!=null);
  var field=AccessTools.PropertyGetter(typeof(Campfire),"dailyStock");
  int baseStock=camp!=null&&field!=null?(int)field.Invoke(camp,null):0;
  int baseDano=trap!=null?trap.damage:0;
  try {
   c.Comecar(carga);
   limite=c.sessao.Restam==carga;
   estoque=baseStock>0&&camp!=null&&field!=null&&(int)field.Invoke(camp,null)==CornetaSessaoRIP.Multiplicar(baseStock,20);
   dano=baseDano>0&&trap!=null&&trap.damage==CornetaSessaoRIP.Multiplicar(baseDano,2);
   if(c.sessao.Ativa)emitidos=c.sessao.Gerar(n=>{
    var h=c.g.heroGenerator.SpawnHeroWithLevel(n);
    if(h==null)return null;
    var id=h.GetInstanceID();if(c.lote.ContainsKey(id))return null;c.lote[id]=h;return id;
   },2);
   return "pedido "+carga+"; emitidos="+emitidos+"; estoque basico="+baseStock+"; dano nativo="+baseDano;
  }finally {
   c.Parar();
   restaurou=!c.sessao.Ativa&&(trap==null||trap.damage==baseDano)&&(camp==null||field==null||(int)field.Invoke(camp,null)==baseStock);
   atual=null;UnityEngine.Object.Destroy(obj);
  }
 }
`;
function one(s,x,y){if(s.split(x).length!==2)throw Error("Ancora QA Corneta divergente: "+x.slice(0,70));return s.replace(x,()=>y);}
function generate(root,key){
 if(key!=="corneta-smoke-v1")throw Error("Receita de integracao divergente");
 const r=fs.realpathSync(root),pp="gerado/Plugin.cs",aa="gerado/Arena.cs";
 function read(rel){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada");return fs.readFileSync(f);}
 const pl=read(pp),ar=read(aa);let plugin=pl.toString("utf8"),a=ar.toString("utf8");
 plugin=one(plugin,"public sealed class CornetaCloneRIP : MonoBehaviour {",LIMITES+"\npublic sealed class CornetaCloneRIP : MonoBehaviour {\n"+SMOKE);
 const e=a.split(/\r?\n/).find(x=>x.includes('yield return Etapa("salvar e carregar"'));
 if(!e)throw Error("Etapa de save da Arena ausente");
 a=one(a,e,e+`\n  if(Environment.GetCommandLineArgs().Contains("-ripCornetaSmoke"))yield return Etapa("corneta real curta",ProvaCornetaCurta(),30);`);
 a=one(a," IEnumerator Fim(){",` IEnumerator ProvaCornetaCurta(){
  foreach(int carga in new[]{200,500}){
   int emitidos; bool opcao, estoque,dano,restaurou;
   string texto=CornetaCloneRIP.ProvaCurtaArena(carga,out emitidos,out opcao,out estoque,out dano,out restaurou);
   Prova(opcao&&emitidos==2,"corneta opcao "+carga+": amostra nativa de dois",texto);
   Prova(estoque,"corneta estoque 20x "+carga,texto);
   Prova(dano,"corneta armadilha 2x "+carga,texto);
   Prova(restaurou,"corneta restaura "+carga,texto);
   yield return Pausa(.2f);
  }
 }
 IEnumerator Fim(){`);
 return {schema:S.KIND,group:"corneta",files:[{path:pp,before:S.digest(pl),proposed:plugin},{path:aa,before:S.digest(ar),proposed:a}]};
}
module.exports={generate,LIMITES,MATH};
