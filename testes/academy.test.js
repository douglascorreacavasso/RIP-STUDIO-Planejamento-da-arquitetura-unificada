function academyTests(create,courses,catalog){
 const A=create(courses,catalog),results=[];const test=(name,f)=>{try{if(!f())throw Error("resultado divergente");results.push({name,ok:true});}catch(e){results.push({name,ok:false,error:e.message});}};
 test("56 fichas preservadas",()=>A.search("").length===56);
 test("5 cursos específicos",()=>A.search("").filter(x=>x.available>0).length===5);
 test("programa pendente não inventa aula",()=>A.summary(A.empty(),43).available===0);
 test("busca",()=>A.search("nexsql")[0].id===15);
 test("resposta inválida",()=>{try{A.answer(A.empty(),10,0,99);return false;}catch{return true;}});
 for(const c of courses)for(const [i,l] of c.lessons.entries()){
  test(c.name+" "+i+" conteúdo",()=>l.steps.length>=3&&l.exercise.length>10&&l.answer>=0&&l.answer<l.options.length&&/^[a-f0-9]{40}$/.test(c.sha));
  test(c.name+" "+i+" avaliação",()=>{let s=A.empty();const wrong=(l.answer+1)%l.options.length,r=A.answer(s,c.id,i,wrong);if(r.correct||r.state.completed.length)return false;const a=A.answer(s,c.id,i,l.answer),b=A.answer(a.state,c.id,i,l.answer);return a.correct&&b.state.completed.length===1&&s.completed.length===0&&A.summary(A.restore(JSON.parse(JSON.stringify(b.state))),c.id).completed===1;});
 }
 test("mudança da fonte invalida progresso",()=>A.restore({schema:"rip-academy/1",completed:[{id:10,lesson:0,sha:"antigo"}]}).completed.length===0);
 return results;
}
const r=academyTests(require("../src/core/academy.js"),require("../tutoriais/cursos-alpha6.json"),require("../tutoriais/catalogo.json"));const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
