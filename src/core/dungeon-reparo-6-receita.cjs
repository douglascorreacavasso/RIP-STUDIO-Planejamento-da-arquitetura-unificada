"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class MaterialCafeRIP{public static bool UsarDecoracao(bool sala,int id){return sala&&id==910003;}}';
const MATH='using System;class P{static void Main(){if(!MaterialCafeRIP.UsarDecoracao(true,910003)||MaterialCafeRIP.UsarDecoracao(false,910003)||MaterialCafeRIP.UsarDecoracao(true,910004))throw new Exception();Console.WriteLine("3/3 escopo de material, sem Unity");}}';
function generate(root,key){
 if(key!=="reparo-qa-6")throw Error("Receita de material desconhecida");
 const r=fs.realpathSync(root),rel="gerado/Modelos.cs",f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");
 const raw=fs.readFileSync(f);let m=raw.toString("utf8").replace(/\r\n/g,"\n");
 function one(x,y){if(m.split(x).length!==2)throw Error("Ancora do material divergente: "+x.slice(0,60));m=m.replace(x,()=>y);}
 one("public static class Modelos {",LIMITES+"\npublic static class Modelos {");
 one('  var m=mdl.Montar(go.transform,rend!=null?rend.sharedMaterial:null,it.SemParedes?',`  Material baseMat=rend!=null?rend.sharedMaterial:null;
  if(MaterialCafeRIP.UsarDecoracao(go.GetComponent<Room>()!=null,it.Id)){
   var beforeShader=baseMat?.shader?.name;
   var dec=Pooling.GridObjects.all.Where(x=>x!=null&&x.info!=null&&x.info.category.ToString()=="Decoration"&&x.GetType()==typeof(GridObject)&&!Itens.PorId.ContainsKey(x.info.id)).OrderByDescending(x=>x.size.x*x.size.y)
    .Select(x=>x.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(q=>q.sharedMaterial!=null&&q.sharedMaterial.shader!=null&&q.sharedMaterial.HasProperty("_BaseMap"))?.sharedMaterial).FirstOrDefault(x=>x!=null);
   baseMat=dec;
   Plugin.Log.LogInfo("RIP QA Cafe: shader de molde de sala "+beforeShader+" -> "+(baseMat?.shader?.name??"fallback URP Lit"));
  }
  var m=mdl.Montar(go.transform,baseMat,it.SemParedes?`);
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:rel,before:S.digest(raw),proposed:m}]};
}
module.exports={generate,LIMITES,MATH};
