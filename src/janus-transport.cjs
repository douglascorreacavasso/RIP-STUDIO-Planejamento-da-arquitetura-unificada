"use strict";
const {spawn}=require("node:child_process"),path=require("node:path"),fs=require("node:fs");
const runner=path.join(__dirname,"integracoes","janus_cpu","runner.py");
const fallback=reason=>({estado:"abster_motor",motivo:reason});
function validPair(raw){
 if(!raw||Object.keys(raw).length!==1||!raw.visual_pair||Object.keys(raw.visual_pair).sort().join(",")!=="copia,original")return false;
 const {original:a,copia:b}=raw.visual_pair;
 if(!Array.isArray(a)||!Array.isArray(b)||a.length<16||a.length>128||b.length!==a.length)return false;
 const w=a[0]?.length;
 if(!Number.isInteger(w)||w<16||w>128)return false;
 return [a,b].every(im=>im.every(row=>Array.isArray(row)&&row.length===w&&row.every(px=>Array.isArray(px)&&px.length===3&&px.every(v=>Number.isInteger(v)&&v>=0&&v<=255))));
}
function runJanus(raw){
 if(!validPair(raw))return Promise.resolve(fallback("contrato RGB 16-128 invalido"));
 const python=process.env.RIP_JANUS_PYTHON;
 if(!python||!path.isAbsolute(python)||!fs.existsSync(python)||!fs.existsSync(runner))return Promise.resolve(fallback("Motor local não configurado; use Python/NumPy existente explicitamente"));
 const data=JSON.stringify(raw);
 if(Buffer.byteLength(data)>600000)return Promise.resolve(fallback("orçamento de entrada excedido"));
 const env={};
 for(const key of ["SystemRoot","SYSTEMROOT","WINDIR","PATH","Path","TEMP","TMP","TMPDIR","LD_LIBRARY_PATH","DYLD_LIBRARY_PATH","RIP_JANUS_NUMPY_DIR"])if(process.env[key])env[key]=process.env[key];
 env.OPENBLAS_MAIN_FREE="1";env.PYTHONDONTWRITEBYTECODE="1";
 return new Promise(resolve=>{
  let finished=false,stdout="",timer;
  const child=spawn(python,["-B","-I",runner],{shell:false,windowsHide:true,env,stdio:["pipe","pipe","ignore"]});
  const finish=x=>{if(finished)return;finished=true;clearTimeout(timer);resolve(x);};
  timer=setTimeout(()=>{child.kill();finish(fallback("tempo limite do motor"));},15000);
  child.on("error",()=>finish(fallback("motor indisponível")));
  child.stdout.on("data",chunk=>{stdout+=chunk.toString("utf8");if(stdout.length>32768){child.kill();finish(fallback("saída acima do limite"));}});
  child.on("close",code=>{if(code!==0)return finish(fallback("execução não concluída"));try{finish(JSON.parse(stdout));}catch{finish(fallback("saída inválida"));}});
  child.stdin.on("error",()=>finish(fallback("entrada não entregue")));
  child.stdin.end(data);
 });
}
module.exports={runJanus,validPair};

