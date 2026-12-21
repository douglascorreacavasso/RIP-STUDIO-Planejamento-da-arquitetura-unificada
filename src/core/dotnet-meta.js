"use strict";
/* RIP · leitor de metadados .NET (ECMA-335 §II.22–24), puro, sem dependências.
   Vai além do parseDotNetNames (nomes soltos): devolve CLASSES com herança, visibilidade, campos com TIPO,
   métodos com ASSINATURA e se são estáticos. É o mapa que o RIP usa para entender um jogo/programa .NET
   e gerar mods (core/mod-unity.js). */
function createDotNetMeta(){
 const ACC=["compilador","private","famandassem","internal","protected","famorassem","public","?"];
 function u8(buf){return buf instanceof Uint8Array?buf:new Uint8Array(buf.buffer||buf,buf.byteOffset||0,buf.byteLength);}

 function read(bufIn){
  const b=u8(bufIn);
  if(b.length<512||b[0]!==0x4d||b[1]!==0x5a)throw Error("Não é um executável/DLL (MZ ausente)");
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const pe=dv.getUint32(0x3c,true);
  if(dv.getUint32(pe,true)!==0x4550)throw Error("Cabeçalho PE inválido");
  const nsec=dv.getUint16(pe+6,true),optSize=dv.getUint16(pe+20,true),opt=pe+24;
  const magic=dv.getUint16(opt,true),ddBase=opt+(magic===0x20b?112:96);
  const cliRva=dv.getUint32(ddBase+14*8,true);
  if(!cliRva)throw Error("Sem cabeçalho CLI: não é assembly .NET (pode ser nativo ou IL2CPP)");
  const secs=[];for(let i=0;i<nsec;i++){const s=opt+optSize+i*40;secs.push({va:dv.getUint32(s+12,true),vs:dv.getUint32(s+8,true),raw:dv.getUint32(s+20,true),rs:dv.getUint32(s+16,true)});}
  const off=rva=>{for(const s of secs)if(rva>=s.va&&rva<s.va+Math.max(s.vs,s.rs))return rva-s.va+s.raw;throw Error("RVA fora das seções");};
  const cli=off(cliRva),mdRoot=off(dv.getUint32(cli+8,true));
  if(dv.getUint32(mdRoot,true)!==0x424a5342)throw Error("Metadados .NET (BSJB) não encontrados");
  const vlen=dv.getUint32(mdRoot+12,true);let p=mdRoot+16+vlen;
  const nstreams=dv.getUint16(p+2,true);p+=4;
  const streams={};
  for(let i=0;i<nstreams;i++){
   const o=dv.getUint32(p,true),sz=dv.getUint32(p+4,true);p+=8;let name="";
   while(b[p]){name+=String.fromCharCode(b[p]);p++;}p++;p=(p+3)&~3;
   streams[name]={o:mdRoot+o,sz};
  }
  const T=streams["#~"]||streams["#-"];if(!T)throw Error("Tabela de metadados #~ ausente");
  const S=streams["#Strings"],B=streams["#Blob"];
  const heap=b[T.o+6];const strW=heap&1?4:2,guidW=heap&2?4:2,blobW=heap&4?4:2;
  const validLo=dv.getUint32(T.o+8,true),validHi=dv.getUint32(T.o+12,true);
  const rows=new Array(64).fill(0);let q=T.o+24;
  for(let i=0;i<64;i++){const on=i<32?(validLo>>>i)&1:(validHi>>>(i-32))&1;if(on){rows[i]=dv.getUint32(q,true);q+=4;}}
  const idxW=t=>rows[t]<65536?2:4;
  const coded=(tabs,bits)=>Math.max(...tabs.map(t=>rows[t]))<(1<<(16-bits))?2:4;
  const TDOR=coded([0x02,0x01,0x1b],2),RS=coded([0x00,0x1a,0x23,0x01],2);
  const size={0x00:2+strW+guidW*3,0x01:RS+strW*2,0x02:4+strW*2+TDOR+idxW(0x04)+idxW(0x06),0x03:idxW(0x04),0x04:2+strW+blobW,0x05:idxW(0x06),0x06:4+2+2+strW+blobW+idxW(0x08)};
  const start={};let cur=q;
  for(let t=0;t<=6;t++){start[t]=cur;cur+=(size[t]||0)*rows[t];}
  const rd=(o,w)=>w===2?dv.getUint16(o,true):dv.getUint32(o,true);
  const str=o=>{let i=S.o+o,e=i;while(b[e])e++;return new TextDecoder("utf-8").decode(b.subarray(i,e));};
  const blob=o=>{let i=B.o+o,x=b[i],n;if((x&0x80)===0){n=x;i+=1;}else if((x&0xc0)===0x80){n=((x&0x3f)<<8)|b[i+1];i+=2;}else{n=((x&0x1f)<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3];i+=4;}return b.subarray(i,i+n);};

  const typeRefs=[];for(let r=0;r<rows[1];r++){const o=start[1]+r*size[1];typeRefs.push({name:str(rd(o+RS,strW)),ns:str(rd(o+RS+strW,strW))});}
  const tdRaw=[];for(let r=0;r<rows[2];r++){let o=start[2]+r*size[2];const flags=dv.getUint32(o,true);o+=4;const name=str(rd(o,strW));o+=strW;const ns=str(rd(o,strW));o+=strW;const ext=rd(o,TDOR);o+=TDOR;const fl=rd(o,idxW(4));o+=idxW(4);const ml=rd(o,idxW(6));tdRaw.push({flags,name,ns,ext,fl,ml});}
  const tdName=i=>tdRaw[i-1]?tdRaw[i-1].name:"?";
  const tok=(tag,idx)=>tag===0?tdName(idx):tag===1?(typeRefs[idx-1]?typeRefs[idx-1].name:"?"):"TypeSpec";
  const extName=v=>{if(!v)return null;const tag=v&3,idx=v>>>2;return tok(tag,idx);};

  const P={1:"void",2:"bool",3:"char",4:"sbyte",5:"byte",6:"short",7:"ushort",8:"int",9:"uint",0x0a:"long",0x0b:"ulong",0x0c:"float",0x0d:"double",0x0e:"string",0x16:"TypedReference",0x18:"IntPtr",0x19:"UIntPtr",0x1c:"object"};
  function sigType(s,st){
   const cu=()=>{const x=s[st.i];if((x&0x80)===0){st.i+=1;return x;}if((x&0xc0)===0x80){st.i+=2;return((x&0x3f)<<8)|s[st.i-1];}st.i+=4;return((x&0x1f)<<24)|(s[st.i-3]<<16)|(s[st.i-2]<<8)|s[st.i-1];};
   st.cu=cu;
   const e=s[st.i++];
   if(P[e])return P[e];
   if(e===0x11||e===0x12){const t=cu();return tok(t&3,t>>>2);}
   if(e===0x1d)return sigType(s,st)+"[]";
   if(e===0x0f)return sigType(s,st)+"*";
   if(e===0x10)return "ref "+sigType(s,st);
   if(e===0x1f||e===0x20){cu();return sigType(s,st);}
   if(e===0x13)return "T"+cu();
   if(e===0x1e)return "M"+cu();
   if(e===0x15){const g=sigType(s,st).replace(/`\d+$/,"");const n=cu();const a=[];for(let k=0;k<n;k++)a.push(sigType(s,st));return g+"<"+a.join(",")+">";}
   if(e===0x14){const t=sigType(s,st);const rank=cu();const ns=cu();for(let k=0;k<ns;k++)cu();const nl=cu();for(let k=0;k<nl;k++)cu();return t+"["+",".repeat(Math.max(0,rank-1))+"]";}
   throw Error("assinatura desconhecida 0x"+e.toString(16));
  }
  const fields=[];for(let r=0;r<rows[4];r++){const o=start[4]+r*size[4];const flags=dv.getUint16(o,true);let type="?";try{const s=blob(rd(o+2+strW,blobW));type=sigType(s,{i:1});}catch(e){}fields.push({name:str(rd(o+2,strW)),flags,type});}
  const methods=[];for(let r=0;r<rows[6];r++){const o=start[6]+r*size[6];const flags=dv.getUint16(o+6,true);let ret="?",params=[];try{const s=blob(rd(o+8+strW,blobW));const st={i:0};const cc=s[st.i++];st.cu=null;const cuF=()=>{const x=s[st.i];if((x&0x80)===0){st.i+=1;return x;}if((x&0xc0)===0x80){st.i+=2;return((x&0x3f)<<8)|s[st.i-1];}st.i+=4;return((x&0x1f)<<24)|(s[st.i-3]<<16)|(s[st.i-2]<<8)|s[st.i-1];};if(cc&0x10)cuF();const n=cuF();ret=sigType(s,st);for(let k=0;k<n;k++)params.push(sigType(s,st));}catch(e){}methods.push({name:str(rd(o+8,strW)),flags,ret,params});}

  const classes=tdRaw.map((t,i)=>{
   const fEnd=i+1<tdRaw.length?tdRaw[i+1].fl:fields.length+1,mEnd=i+1<tdRaw.length?tdRaw[i+1].ml:methods.length+1;
   const fs=fields.slice(t.fl-1,fEnd-1).map(f=>({name:f.name,type:f.type,access:ACC[f.flags&7],static:!!(f.flags&0x10)}));
   const ms=methods.slice(t.ml-1,mEnd-1).map(m=>({name:m.name,ret:m.ret,params:m.params,access:ACC[m.flags&7],static:!!(m.flags&0x10),virtual:!!(m.flags&0x40)}));
   const vis=t.flags&7;
   return {name:t.name,ns:t.ns,extends:extName(t.ext),public:vis===1||vis===2,nested:vis>=2,abstract:!!(t.flags&0x80),sealed:!!(t.flags&0x100),serializable:!!(t.flags&0x2000),fields:fs,methods:ms};
  }).filter(c=>c.name!=="<Module>");
  return {schema:"rip-dotnet-classes/1",classes,counts:{types:classes.length,fields:fields.length,methods:methods.length,typeRefs:typeRefs.length}};
 }
 function find(map,name){return map.classes.filter(c=>c.name===name);}
 function describe(c){
  return c.name+(c.extends?" : "+c.extends:"")+"\n"+c.fields.map(f=>"  "+(f.static?"static ":"")+f.access+" "+f.type+" "+f.name).join("\n")+"\n"+c.methods.map(m=>"  "+(m.static?"static ":"")+m.access+" "+m.ret+" "+m.name+"("+m.params.join(", ")+")").join("\n");
 }
 return {read,find,describe};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createDotNetMeta;else globalThis.RIPDotNetMeta=createDotNetMeta;
