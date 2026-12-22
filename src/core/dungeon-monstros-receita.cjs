"use strict";
const fs=require("node:fs"),p=require("node:path"),S=require("./dungeon-plano-lab.cjs");
const LIMITES=`
public static class MonstroEscalasRIP {
 public static float Esperada(bool gigante,float esc){return esc>0&&!float.IsNaN(esc)&&!float.IsInfinity(esc)?(gigante?2f:1f)*esc:0f;}
 public static bool Confere(float medida,bool gigante,float esc){var e=Esperada(gigante,esc);return e>0f&&medida>=e*0.88f&&medida<=e*1.12f;}
}
`;
const MATH=`
using System;
class Provas {
 static int n; static void A(bool ok){if(!ok)throw new Exception("Caso "+(n+1));n++;}
 static void Main(){
 A(MonstroEscalasRIP.Esperada(true,2.5f)==5f);
 A(MonstroEscalasRIP.Esperada(true,1f)==2f);
 A(MonstroEscalasRIP.Esperada(false,1f)==1f);
 A(MonstroEscalasRIP.Confere(4.8f,true,2.5f));
 A(!MonstroEscalasRIP.Confere(2f,true,2.5f));
 A(MonstroEscalasRIP.Confere(2.1f,true,1f));
 A(!MonstroEscalasRIP.Confere(0f,true,-1f));
 A(!MonstroEscalasRIP.Confere(float.NaN,false,1f));
 Console.WriteLine(n+"/8 provas puras, sem Unity");
 }}
`;
function one(s,x,y){if(s.split(x).length!==2)throw Error("Ancora de escala ausente ou ambigua");return s.replace(x,()=>y);}
function generate(root,request){
 if(request!=="monstros-legados-v1")throw Error("Receita de escalas legadas desconhecida.");
 const base=fs.realpathSync(root);
 function read(name){const src=p.join(base,name);if(fs.realpathSync(src)!==src)throw Error("Fonte redirecionada.");return fs.readFileSync(src);}
 const ar="gerado/Arena.cs",q="pedido/mod.json",mj="gerado/rip-monstros.json";
 const arena=read(ar),input=read(q),generated=read(mj);
 const decode=x=>JSON.parse(x.toString("utf8").replace(/^\uFEFF/,""));
 const old=decode(input),m=decode(generated);
 function tune(xs){
  const kraken=xs.find(x=>x.id===920001&&x.modelo==="kraken"),shark=xs.find(x=>x.id===920002&&x.modelo==="tubarao"),mirror=xs.find(x=>x.id===920003&&x.modelo==="espelho");
  if(xs.length!==3||!kraken?.gigante||!shark?.gigante||!mirror?.chefe||mirror.gigante||[kraken,shark,mirror].some(x=>x.escala!=null&&x.escala!==1)||typeof kraken.descricao!=="string")throw Error("Catalogo do mod nao e a base legada esperada.");
  kraken.escala=2.5; kraken.descricao=kraken.descricao.replace("2× maior","5× maior");
  if(!kraken.descricao.includes("5× maior"))throw Error("Descricao de escala Kraken divergente");
  return xs;
 }
 tune(old.monstros);tune(m);
 let a=one(arena.toString("utf8"),"public class Arena : MonoBehaviour {",LIMITES+"\npublic class Arena : MonoBehaviour {");
 a=one(a,'   if(m.Gigante){ Prova(razao>1.8f&&razao<2.2f,"tamanho 2×: "+m.Nome,razao.ToString("0.00")+"×");',
 '   float alvoEscala=MonstroEscalasRIP.Esperada(m.Gigante,m.Escala); Prova(MonstroEscalasRIP.Confere(razao,m.Gigante,m.Escala),"escala legada: "+m.Nome,"medida "+razao.ToString("0.00")+"x; esperada "+alvoEscala.ToString("0.00")+"x");\n   if(m.Gigante){');
 return {schema:S.KIND,group:"monstros",files:[{path:ar,before:S.digest(arena),proposed:a},{path:q,before:S.digest(input),proposed:JSON.stringify(old,null,1)+"\n"},{path:mj,before:S.digest(generated),proposed:JSON.stringify(m,null,1)+"\n"}]};
}
module.exports={generate,LIMITES,MATH};
