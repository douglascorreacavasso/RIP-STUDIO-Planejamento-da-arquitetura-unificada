'use strict'
/* Até 3 trabalhos pesados juntos; o 4º espera a vaga; o mesmo projeto não entra duas vezes; erro libera a vaga. */
const assert=require('node:assert/strict'),{criar}=require('../src/mesas/fila.cjs'),S=ms=>new Promise(r=>setTimeout(r,ms))
;(async()=>{
 const f=criar();let agora=0,pico=0;const avisos=[]
 const t=erro=>async()=>{agora++;pico=Math.max(pico,agora);await S(30);agora--;if(erro)throw Error('falhou');return 1}
 const l=['a','b','c','d','e'].map((k,i)=>f.entrar(k,t(i===1),{nome:k,aviso:n=>avisos.push(k+n)}).catch(e=>e.message))
 assert.equal(f.estado().rodando.length,3);assert.equal(f.estado().espera.length,2);assert.ok(avisos.includes('d1'))
 let repetido;try{repetido=await Promise.race([f.entrar('a',t(),{nome:'a'}).then(()=>'entrou'),S(5).then(()=>'espera')])}catch(e){repetido=e.message}
 assert.notEqual(repetido,'entrou')
 assert.deepEqual(await Promise.all(l),[1,'falhou',1,1,1]);await S(80);assert.equal(pico,3);assert.equal(f.estado().rodando.length,0)
 console.log('fila ok: no máximo '+pico+' juntos')
})().catch(e=>{console.error(e);process.exit(1)})
