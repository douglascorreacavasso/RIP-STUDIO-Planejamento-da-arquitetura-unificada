'use strict'
/* RIP · Aula ao vivo — serve a pasta do projeto estudado em rip-aula://<sessão>/ para o site rodar DE VERDADE
   dentro do RIP (scripts, CSS, animações). Só leitura: nada é gravado no projeto. Em cada HTML servido:
   - injeta a sonda (src/interface/aula-sonda.js) no começo do <head>;
   - marca cada tag de abertura com data-rip-l="linha" para o RIP apontar a linha exata do código. */
const fs=require('fs'),p=require('path')
const ESQUEMA='rip-aula'
const raizes=new Map()
const MIME={'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.mp4':'video/mp4','.webm':'video/webm','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'}
const sondaArq=p.join(__dirname,'interface','aula-sonda.js')

/* marca as tags com a linha onde aparecem (fora de <script>, <style> e comentários) */
function marcarLinhas(html,arquivo){
 let linha=1,ultimo=0
 return html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|pre)\b[^>]*>[\s\S]*?<\/\1\s*>|<([a-zA-Z][\w:-]*)(?=[\s/>])/g,(bruto,bloco,tag,i)=>{
  linha+=(html.slice(ultimo,i).match(/\n/g)||[]).length;ultimo=i
  if(bloco){
   // a própria tag <script>/<style> recebe a linha; o conteúdo fica intacto
   const abre=bruto.match(/^<(\w+)/)[0]
   return abre+' data-rip-l="'+linha+'"'+bruto.slice(abre.length)
  }
  if(!tag)return bruto
  if(/^(html|head|meta|base|link|title)$/i.test(tag))return bruto
  return bruto+' data-rip-l="'+linha+'" data-rip-f="'+arquivo.replace(/"/g,'')+'"'
 })
}
function injetar(html,arquivo){
 const marcado=marcarLinhas(html,arquivo)
 const tag='<script src="/__rip/sonda.js"></script>'
 if(/<head[^>]*>/i.test(marcado))return marcado.replace(/<head[^>]*>/i,m=>m+tag)
 if(/<html[^>]*>/i.test(marcado))return marcado.replace(/<html[^>]*>/i,m=>m+tag)
 return tag+marcado
}
function resposta(corpo,tipo,status=200){
 return new Response(corpo,{status,headers:{'content-type':tipo,'cache-control':'no-store','x-content-type-options':'nosniff'}})
}
function registrarEsquema(protocol){
 protocol.registerSchemesAsPrivileged([{scheme:ESQUEMA,privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,corsEnabled:true}}])
}
function servir(protocol){
 protocol.handle(ESQUEMA,req=>{
  try{
   const u=new URL(req.url),raiz=raizes.get(u.host)
   if(!raiz)return resposta('Sessão de aula encerrada','text/plain',404)
   let rel=decodeURIComponent(u.pathname).replace(/^\/+/,'')
   if(rel==='__rip/sonda.js')return resposta(fs.readFileSync(sondaArq),MIME['.js'])
   if(rel===''||rel.endsWith('/'))rel+='index.html'
   const arq=p.resolve(raiz,rel)
   if(arq!==raiz&&!arq.startsWith(raiz+p.sep))return resposta('Fora do projeto','text/plain',403)
   if(!fs.existsSync(arq)||!fs.statSync(arq).isFile())return resposta('Não encontrado: '+rel,'text/plain',404)
   const ext=p.extname(arq).toLowerCase(),tipo=MIME[ext]||'application/octet-stream'
   if(ext==='.html'||ext==='.htm')return resposta(injetar(fs.readFileSync(arq,'utf8').replace(/^\uFEFF/,''),rel),tipo)
   if(/sw\.js$|service-?worker/i.test(rel))return resposta('/* service worker desligado na aula */',MIME['.js'])
   return resposta(fs.readFileSync(arq),tipo)
  }catch(e){return resposta('Erro: '+e.message,'text/plain',500)}
 })
}
/* uma sessão do modo Aula vira um "site" próprio; o id da sessão é o host */
function liberar(id,raiz){const h=String(id).toLowerCase().replace(/[^a-z0-9-]/g,'');raizes.set(h,p.resolve(raiz));return ESQUEMA+'://'+h+'/'}
function fechar(id){raizes.delete(String(id).toLowerCase())}
module.exports={ESQUEMA,registrarEsquema,servir,liberar,fechar,marcarLinhas,injetar}
