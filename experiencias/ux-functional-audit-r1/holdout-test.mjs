import fs from 'node:fs'; import path from 'node:path'; import {createHash} from 'node:crypto'; import {motors,auditar,fromNative} from './src/core/ux-audit/audit.mjs';
const b=process.argv[2]||'.';const fixture=(kind,objective,observations=[],runtime={})=>({kind,viewport:{width:700,height:520},objective,observations,runtime});
const h=[
['semantica',fixture('screenshot',{requiredActions:['download']},[{id:'title',kind:'ocr',source:'native-ocr',text:'Baixar Documentos',confidence:.98}]),['ACAO_NAO_VERIFICAVEL']],
['semantica',fixture('screenshot',{requiredActions:['selectall']},[{id:'category',kind:'ocr',source:'native-ocr',text:'Todos 12',confidence:.96}]),['ACAO_NAO_VERIFICAVEL']],
['semantica',fixture('screenshot',{requiredActions:['download']},[{kind:'ocr',text:'Baixar',confidence:.33}]),['ACAO_NAO_VERIFICAVEL']],
['estado',fixture('instrumented',{task:'imagem',requiredActions:['filter']},[],{instrumented:true,resolutionFilter:{operator:'=',threshold:720,results:[720,721]}}),['FILTRO_INCORRETO']],
['hierarquia',fixture('synthetic',{task:'imagem',requiresLargePreview:true,minPreviewFraction:.4},[{id:'w',kind:'panel',source:'fixture',role:'workspace',box:{x:0,y:0,w:700,h:500}},{id:'p',kind:'panel',source:'fixture',role:'preview',box:{x:0,y:0,w:560,h:400}}]),['PREVIEW_AREA_OK']],
['layout',fixture('screenshot',{task:'documento'},[{id:'r',kind:'visual_region',source:'native-vision',box:{x:699,y:0,w:1,h:520}}]),['SCROLL_NAO_VERIFICAVEL']],
['affordance',fixture('synthetic',{task:'imagem'},[{kind:'control',source:'fixture',id:'zoom',interactive:true,accessibleName:'Zoom',keyboardReachable:true,hitTest:true,colorSource:'computed-solid',largeText:false,foreground:'#ffffff',background:'#000000'}]),['SEM_FALHA_NAS_MEDIDAS']],
['funcional',fixture('synthetic',{task:'conversao',functionalChecks:['integrityResult']},[],{instrumented:true,functional:{integrityResult:{pass:true}}}),['FUNCAO_NAO_VERIFICAVEL']],
['contexto',fixture('screenshot',{task:'documento',context:{incompatibleLabels:[{task:'imagem',label:'outro',patterns:['cronômetro']}]}},[{id:'a',kind:'ocr',source:'native-ocr',text:'Cronômetro',confidence:.95,box:{x:10,y:10,w:90,h:20}}]),['CONTEXTO_NAO_MEDIDO']],
['contexto',fixture('screenshot',{task:'imagem',context:{duplicateActions:[{task:'imagem',label:'Atualizar',patterns:['atualizar']}]}},[{id:'a',kind:'ocr',source:'native-ocr',text:'Atualizar agora',confidence:.99,box:{x:10,y:10,w:90,h:20}}]),['REDUNDANCIA_NAO_VERIFICAVEL']]
]; const tests=h.map(([motor,snapshot,expected])=>{const actual=motors[motor]({snapshot}).codes;return {motor,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)}});
fs.writeFileSync(path.join(b,'holdout-proof.json'),JSON.stringify({scope:'10 fixtures sintéticas independentes dos exemplos dos contratos; não treino',tests},null,2));if(tests.some(t=>!t.pass))throw Error('holdout falhou');
