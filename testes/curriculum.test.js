const create=require("../src/core/curriculum.js");
const catalog=require("../tutoriais/catalogo.json");
const base=require("../tutoriais/cursos-alpha14.json");
const courses=create(catalog,base);
const fail=[];
function ok(name,value){if(!value)fail.push(name);}
ok("56 projetos",courses.length===56);
ok("todos com 25 aulas",courses.every(c=>c.lessons.length===25));
ok("1400 aulas",courses.reduce((n,c)=>n+c.lessons.length,0)===1400);
ok("hash curricular",courses.every(c=>/^[a-f0-9]{40}$/.test(c.sha)));
ok("lições detalhadas",courses.every(c=>c.lessons.every(l=>l.steps.length>=3&&l.exercise.length>20&&l.options.length===3)));
ok("cursos anteriores preservados",base.every(old=>courses.find(c=>c.id===old.id).lessons.slice(0,5).every((l,i)=>l.steps[0]===old.lessons[i].steps[0])));
ok("novos projetos presentes",["PLAYER---criar-jogos","Marketron","CAIN_Lab","RIP---replica-imagem-programas","New-API"].every(name=>courses.some(c=>c.name===name)));
console.log(JSON.stringify({total:courses.length,lessons:courses.reduce((n,c)=>n+c.lessons.length,0),failed:fail},null,2));if(fail.length)process.exitCode=1;
