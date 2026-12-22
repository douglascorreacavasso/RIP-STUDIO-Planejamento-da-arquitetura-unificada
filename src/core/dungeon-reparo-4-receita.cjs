"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES='public static class QABoundsRIP {public static bool FolhaNativa(float largura,float espessura){return largura>0&&espessura>0&&espessura<largura*.70f;}public static bool Piso(float x,float z){return x>1f&&z>1f&&!float.IsInfinity(x+z);}}';
const MATH='using System;class P{static void Main(){if(!QABoundsRIP.FolhaNativa(1,.63f)||QABoundsRIP.FolhaNativa(1,.75f)||QABoundsRIP.FolhaNativa(0,.1f)||!QABoundsRIP.Piso(8,6)||QABoundsRIP.Piso(0,6)||QABoundsRIP.Piso(float.PositiveInfinity,8))throw new Exception();Console.WriteLine("6/6 geometria pura, sem Unity");}}';
function one(s,a,b){if(s.split(a).length!==2)throw Error("Ancora QA4 divergente: "+a.slice(0,70));return s.replace(a,()=>b);}
function generate(root,key){
 if(key!=="reparo-qa-4")throw Error("Receita QA desconhecida");
 const r=fs.realpathSync(root),pp="gerado/Plugin.cs",mm="gerado/Modelos.cs";
 function read(rel){const f=p.join(r,rel);if(fs.realpathSync(f)!==f)throw Error("Fonte redirecionada.");return fs.readFileSync(f);}
 const pl=read(pp),model=read(mm);let v=pl.toString("utf8"),m=model.toString("utf8");
 v=one(v,'grossura<largura*0.35f','QABoundsRIP.FolhaNativa(largura,grossura)');
 m=one(m,'public sealed class CafeEscalaSeloRIP : MonoBehaviour {',LIMITES+"\npublic sealed class CafeEscalaSeloRIP : MonoBehaviour {");
 m=one(m,' public bool medida; public float porta,muro,altura; public string motivo;',` public bool medida; public float porta,muro,altura; public string motivo;
 System.Collections.IEnumerator Start(){
  var room=GetComponent<Room>();if(room==null)yield break;
  for(int i=0;i<8;i++){
   yield return new WaitForSecondsRealtime(.05f);
   if(!room.isBuilt)continue;
   var obj=AccessTools.Field(typeof(Room),"floor")?.GetValue(room);
   var floor=obj is Component c?c.gameObject:obj as GameObject;
   var mob=transform.Find("RIP_Modelo_cafe");
   if(floor==null||mob==null)continue;
   var f=RModelo.Caixa(floor,transform,false);
   var a=RModelo.Caixa(mob.gameObject,transform,true);
   if(!QABoundsRIP.Piso(f.size.x,f.size.z)||a.size.y<=0)continue;
   mob.localPosition+=new Vector3(f.center.x-a.center.x,f.max.y-a.min.y+.015f,f.center.z-a.center.z);
   Plugin.Log.LogInfo("RIP QA cafe: alinhado ao piso nativo "+f.size+" posto="+mob.localPosition);
   yield break;
  }
  Plugin.Log.LogWarning("RIP QA cafe: sem piso nativo medido; sem reposicionamento.");
 }`);
 return {schema:S.KIND,group:"cafe-geometria",files:[{path:pp,before:S.digest(pl),proposed:v},{path:mm,before:S.digest(model),proposed:m}]};
}
module.exports={generate,LIMITES,MATH};
