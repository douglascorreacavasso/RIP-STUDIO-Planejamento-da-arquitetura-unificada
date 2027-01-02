'use strict';
function studyProgressUI(c){
 const g=c?.objectiveProgress,steps=c?.passos;
 if(!c?.local||c.tag!=='Estudo'||c.destino!=='Estudo funcional'||!c.objetivo||
    c.reviewOnly||c.sourceAlias||(c.canonicalProjectId&&c.canonicalProjectId!==c.id)||
    c.aviso||c.marco||c.pct!=null||c.completo!==true||c.feitos!==6||
    !g||g.error!==false||g.pending!==0||g.phase!==null||g.reviewHolds!==0||
    !Array.isArray(steps)||steps.length!==6||steps.some(s=>s?.estado!=='ok'))return null;
 const titles=['Pasta acessível','Código-fonte','Objetivo registrado','Inventário','Matriz de integração','Testes em simulação'];
 if(!titles.every((title,i)=>steps[i].titulo===title))return null;
 const qa=/^(\d+)\/(\d+) aprovados no relatório salvo\.$/.exec(String(steps[5].detalhe||''));
 if(!qa||Number(qa[1])<1||qa[1]!==qa[2])return null;
 return {pct:100,label:'100% · Estudo',tag:'Estudo concluído',title:'Estudo funcional: seis verificações atuais, incluindo relatório de testes aprovado. Não certifica entrega, execução nativa ou paridade do programa.'};
}
function applyStudyProgress(source){
 if(typeof source!=='string'||source.includes('function studyProgressUI('))throw Error('base inexistente ou já alterada');
 function once(a,b){if(source.split(a).length!==2)throw Error('âncora divergente: '+a.slice(0,70));source=source.replace(a,b);}
 once('function start(){',studyProgressUI.toString()+'\n\nfunction start(){');
 once("const pct=c.pct,row=el('div',undefined,'caso5row')","const study=studyProgressUI(c),pct=study?.pct??c.pct,row=el('div',undefined,'caso5row')");
 once("prog.append(barra,el('span',pct==null?'Preparação':pct+'%'))","prog.append(barra,el('span',study?.label??(pct==null?'Preparação':pct+'%')));if(study){prog.title=study.title;barra.setAttribute('role','progressbar');barra.setAttribute('aria-valuemin','0');barra.setAttribute('aria-valuemax','100');barra.setAttribute('aria-valuenow','100');barra.setAttribute('aria-label','Progresso do estudo funcional')}");
 once("c.marco?(c.completo?'Concluído':'Concluído¹'):c.tag,'caso5tag'","study?.tag??(c.marco?(c.completo?'Concluído':'Concluído¹'):c.tag),'caso5tag'");
 once("const chip=el('span',(c.pct==null?'Preparação local':c.pct+'%')+","const study=studyProgressUI(c);const chip=el('span',(study?.label??(c.pct==null?'Preparação local':c.pct+'%'))+");
 once("'chip7 '+(!c.local&&c.completo?'ok':'pendente'))","'chip7 '+(study||!c.local&&c.completo?'ok':'pendente'));if(study)chip.title=study.title");
 return source;
}
module.exports={studyProgressUI,applyStudyProgress};
