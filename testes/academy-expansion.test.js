function testExpansion(create,courses,catalog,previous){
 const A=create(courses,catalog),rows=[];const test=(name,f)=>{try{if(!f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};
 test("catálogo preservado",()=>A.search("").length===56&&A.search("").filter(x=>x.available>0).length===10);
 test("50 módulos",()=>courses.reduce((s,c)=>s+c.lessons.length,0)===50);
 test("sem duplicação de ID",()=>new Set(courses.map(x=>x.id)).size===courses.length);
 test("aulas anteriores idênticas",()=>previous.every(p=>JSON.stringify(p)===JSON.stringify(A.get(p.id))));
 test("progresso anterior compatível",()=>{const old=create(previous,catalog).answer(create(previous,catalog).empty(),10,0,previous[0].lessons[0].answer).state;return A.summary(A.restore(old),10).completed===1;});
 test("programa sem curso não inventa conteúdo",()=>A.summary(A.empty(),38).available===0&&A.summary(A.empty(),47).available===0);
 for(const c of courses.filter(c=>!previous.some(p=>p.id===c.id))){
  test(c.name+" procedência",()=>c.sources.length===2&&c.sources.every(s=>/^[a-f0-9]{40}$/.test(s.sha)&&s.path.length>0)&&c.sources[0].sha===c.sha);
  for(const [i,l] of c.lessons.entries()){
   test(c.name+" "+i+" conteúdo",()=>l.steps.length===3&&l.exercise.length>10&&l.options.length===3&&l.answer>=0&&l.answer<3&&c.sources[l.sourceIndex]);
   test(c.name+" "+i+" quiz",()=>{const s=A.empty(),wrong=A.answer(s,c.id,i,(l.answer+1)%3),right=A.answer(wrong.state,c.id,i,l.answer),again=A.answer(right.state,c.id,i,l.answer);return !wrong.correct&&wrong.state.completed.length===0&&right.correct&&again.state.completed.length===1&&A.summary(A.restore(JSON.parse(JSON.stringify(again.state))),c.id).completed===1;});
  }
 }
 test("progresso completo exportável",()=>{let s=A.empty();for(const c of courses)for(const [i,l] of c.lessons.entries())s=A.answer(s,c.id,i,l.answer).state;return A.restore(JSON.parse(JSON.stringify(s))).completed.length===50;});
 return rows;
}
const r=testExpansion(require("../src/core/academy.js"),require("../tutoriais/cursos-alpha14.json"),require("../tutoriais/catalogo.json"),require("../tutoriais/cursos-alpha6.json"));const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
