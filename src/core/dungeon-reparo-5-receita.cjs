"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class JanelaGiroRIP {public static float Maximo(float anterior,float amostra){return float.IsNaN(amostra)?anterior:Math.Max(anterior,amostra);}public static bool Passa(float maximo){return maximo>15f;}}';
const MATH='using System;class P{static void Main(){if(JanelaGiroRIP.Maximo(60,0)!=60||JanelaGiroRIP.Maximo(0,45)!=45||JanelaGiroRIP.Maximo(20,float.NaN)!=20||!JanelaGiroRIP.Passa(20)||JanelaGiroRIP.Passa(0))throw new Exception();Console.WriteLine("5/5 medicao, sem Unity");}}';
function one(s,x,y){if(s.split(x).length!==2)throw Error("Ancora QA5 divergente: "+x.slice(0,70));return s.replace(x,()=>y);}
function generate(root,key){
 if(key!=="reparo-qa-5")throw Error("Receita QA desconhecida");
 const r=fs.realpathSync(root),aa="gerado/Arena.cs",mm="gerado/Modelos.cs";
 function read(rel){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");return fs.readFileSync(f);}
 const ar=read(aa),model=read(mm);let a=ar.toString("utf8").replace(/\r\n/g,"\n"),m=model.toString("utf8").replace(/\r\n/g,"\n");
 m=one(m,"   var f=RModelo.Caixa(floor,transform,false);",`   var f=RModelo.Caixa(floor,transform,false);
   var vis=floor.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(x=>x.enabled&&x.GetComponent<MeshFilter>()?.sharedMesh!=null);
   if(vis==null)continue;
   int camada=vis.gameObject.layer;
   foreach(var child in mob.GetComponentsInChildren<Transform>(true))child.gameObject.layer=camada;
   Plugin.Log.LogInfo("RIP QA cafe: move decoracao para camada de piso nativa "+camada);`);
 a=one(a,"public class Arena : MonoBehaviour {",LIMITES+"\npublic class Arena : MonoBehaviour {");
 a=one(a,`  yield return move;
  yield return Pausa(0.8f);
  bool girou=Quaternion.Angle(p0,faces[0].parent.localRotation)>15f;
  Prova(girou,"porta as: adesivos seguem a dobradica nativa","giro medido="+Quaternion.Angle(p0,faces[0].parent.localRotation));`,`  StartCoroutine(move);
  float giroMax=0f;var t0=Time.realtimeSinceStartup;
  while(Time.realtimeSinceStartup-t0<2.5f){
   if(faces[0]==null||faces[0].parent==null)break;
   giroMax=JanelaGiroRIP.Maximo(giroMax,Quaternion.Angle(p0,faces[0].parent.localRotation));
   yield return null;
  }
  Prova(JanelaGiroRIP.Passa(giroMax),"porta as: adesivos seguem a dobradica nativa","giro maximo durante ciclo="+giroMax);`);
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:aa,before:S.digest(ar),proposed:a},{path:mm,before:S.digest(model),proposed:m}]};
}
module.exports={generate,LIMITES,MATH};
