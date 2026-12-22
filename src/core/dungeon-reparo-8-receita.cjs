"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class EstoqueProvaRIP {public static bool Pronto(bool built,int stock){return built&&stock>0;}public static bool Confere(bool ativo,int baseStock,int lido){return ativo&&baseStock>0&&(long)baseStock*20==lido;}}';
const MATH='using System;class P{static void Main(){if(EstoqueProvaRIP.Pronto(false,5)||EstoqueProvaRIP.Pronto(true,0)||!EstoqueProvaRIP.Pronto(true,5)||!EstoqueProvaRIP.Confere(true,5,100)||EstoqueProvaRIP.Confere(false,5,100)||EstoqueProvaRIP.Confere(true,0,0))throw new Exception();Console.WriteLine("6/6 controle de estoque");}}';
function generate(root,key){
if(key!=="reparo-qa-8")throw Error("Receita desconhecida");
const r=fs.realpathSync(root);
function mod(rel,fn){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada");const a=fs.readFileSync(f);let x=a.toString("utf8").replace(/\r\n/g,"\n");function one(s,t){if(x.split(s).length!==2)throw Error("Ancora QA8: "+s.slice(0,32));x=x.replace(s,()=>t);}fn(one);return {path:rel,before:S.digest(a),proposed:x};}
return {schema:S.KIND,group:"corneta",files:[
mod("gerado/Plugin.cs",one=>{
one("public sealed class CornetaCloneRIP : MonoBehaviour {",LIMITES+"\npublic sealed class CornetaCloneRIP : MonoBehaviour {");
one("ProvaCurtaArena(int carga,out", "ProvaCurtaArena(int carga,Campfire camp,out");
one("  var camp=Pooling.GridObjects.all.OfType<Campfire>().FirstOrDefault(x=>x!=null);","");
one("   estoque=baseStock>0&&camp!=null&&field!=null&&(int)field.Invoke(camp,null)==CornetaSessaoRIP.Multiplicar(baseStock,20);", "   int stockAtivo=camp!=null&&field!=null?(int)field.Invoke(camp,null):-1; estoque=camp!=null&&EstoqueProvaRIP.Pronto(camp.gameObject.activeInHierarchy,baseStock)&&EstoqueProvaRIP.Confere(c.sessao.Ativa,baseStock,stockAtivo);");
one('+"; estoque basico="+baseStock+"; dano nativo="+baseDano;', '+"; fogueira nativa="+(camp!=null&&camp.gameObject.activeInHierarchy)+"; estoque basico="+baseStock+"; estoque ativo="+stockAtivo+"; sessao="+c.sessao.Ativa+"; dano nativo="+baseDano;');
}),
mod("gerado/Arena.cs",one=>{
one(" IEnumerator ProvaCornetaCurta(){",` IEnumerator ProvaCornetaCurta(){
  var f=AccessTools.PropertyGetter(typeof(Campfire),"dailyStock");
  var camp=Dungeon.Instance.objects.all.Where(x=>x!=null&&x.isBuilt).Select(x=>x.GetComponentInChildren<Campfire>(true)).FirstOrDefault(x=>x!=null&&f!=null&&(int)f.Invoke(x,null)>0);
  if(camp==null&&f!=null){
   var modelo=GridObjects.all.FirstOrDefault(x=>x!=null&&x.placeable&&x.GetComponentInChildren<Campfire>(true)!=null&&(int)f.Invoke(x.GetComponentInChildren<Campfire>(true),null)>0);
   if(modelo!=null){var construida=PorNaSala(modelo);camp=construida!=null&&construida.isBuilt?construida.GetComponentInChildren<Campfire>(true):null;yield return Pausa(.8f);}
  }
  bool pronto=camp!=null&&camp.gameObject.activeInHierarchy&&f!=null&&(int)f.Invoke(camp,null)>0;
  Prova(pronto,"corneta precondicao fogueira nativa","fogueira real construida com estoque inicial positivo="+pronto);`);
one("ProvaCurtaArena(carga,out", "ProvaCurtaArena(carga,camp,out");
})]};}
module.exports={generate,LIMITES,MATH};