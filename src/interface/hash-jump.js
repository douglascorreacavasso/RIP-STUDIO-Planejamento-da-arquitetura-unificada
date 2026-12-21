"use strict";
/* Atalho de abertura direta: app.html#perguntas ou app.html#ajuda.
   Também usado para as provas visuais automatizadas. */
(function(){
if(typeof show!=="function")return;
const t=(location.hash||"").replace("#","");
if(t==="perguntas")show("companion");
else if(t==="ajuda")show("docs");
})();
