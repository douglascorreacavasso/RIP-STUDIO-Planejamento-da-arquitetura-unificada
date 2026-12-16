"use strict";
function createAcademy(courses,catalog){
 const get=id=>courses.find(x=>x.id===id);
 const empty=()=>({schema:"rip-academy/1",completed:[]});
 function restore(raw){if(!raw||raw.schema!=="rip-academy/1"||!Array.isArray(raw.completed)||raw.completed.length>10000)throw Error("Progresso inválido");const completed=[];for(const x of raw.completed){const c=get(x?.id);if(!c||x.sha!==c.sha||!Number.isInteger(x.lesson)||x.lesson<0||x.lesson>=c.lessons.length)continue;if(!completed.some(y=>y.id===x.id&&y.lesson===x.lesson))completed.push({id:x.id,lesson:x.lesson,sha:c.sha});}return {schema:"rip-academy/1",completed};}
 function answer(raw,id,index,choice){const state=restore(raw),c=get(id),l=c?.lessons[index];if(!l||!Number.isInteger(index)||!Number.isInteger(choice)||choice<0||choice>=l.options.length)throw Error("Resposta inválida");const correct=choice===l.answer;if(correct&&!state.completed.some(x=>x.id===id&&x.lesson===index))state.completed.push({id,lesson:index,sha:c.sha});return {state,correct,explanation:l.explanation};}
 function summary(raw,id){const s=restore(raw),c=get(id);return {id,available:c?.lessons.length??0,completed:s.completed.filter(x=>x.id===id).length};}
 function search(q){return catalog.filter(p=>p.name.toLowerCase().includes(String(q).toLowerCase())).map(p=>({...p,available:get(p.id)?.lessons.length??0}));}
 return {get,empty,restore,answer,summary,search};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createAcademy;else globalThis.RIPAcademy=createAcademy;
