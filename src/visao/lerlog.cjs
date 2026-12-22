// lê o .log do LevelDB (armazenamento de extensões do Chromium) sem dependências: WriteBatch por WriteBatch
const fs=require('fs'),path=require('path');
function varint(b,i){let r=0,s=0,x;do{x=b[i++];r|=(x&127)<<s;s+=7}while(x&128);return [r>>>0,i]}
function lerArmazenamento(pasta){
 const kv={};
 const logs=fs.readdirSync(pasta).filter(f=>/\.log$/.test(f)&&!/^LOG/.test(f)).sort();
 for(const f of logs){
  const b=fs.readFileSync(path.join(pasta,f));let i=0,frag=[];
  while(i+7<=b.length){
   const bloco=32768-(i%32768);if(bloco<7){i+=bloco;continue}
   const len=b.readUInt16LE(i+4),tipo=b[i+6];if(len===0&&tipo===0){i+=bloco;continue}
   const dados=b.slice(i+7,i+7+len);i+=7+len;
   if(tipo===1){frag=[dados]}else if(tipo===2){frag=[dados];continue}else if(tipo===3){frag.push(dados);continue}else if(tipo===4){frag.push(dados)}else continue;
   const lote=Buffer.concat(frag);frag=[];
   let j=12;const n=lote.readUInt32LE(8);
   for(let k=0;k<n&&j<lote.length;k++){
    const tag=lote[j++];let kl;[kl,j]=varint(lote,j);const chave=lote.slice(j,j+kl).toString('utf8');j+=kl;
    if(tag===1){let vl;[vl,j]=varint(lote,j);kv[chave]=lote.slice(j,j+vl).toString('utf8');j+=vl}else delete kv[chave];
   }
  }
 }
 return kv;
}
module.exports={lerArmazenamento};
if(require.main===module){const kv=lerArmazenamento(process.argv[2]);console.log(Object.keys(kv).length,Object.keys(kv).slice(0,30))}
