# Delta de integração candidata

Oficina real aplicou as três alterações abaixo em cópias de fonte compatíveis com o candidato R1. Hashes antes/depois em `proofs/R2-OFICINA-IPC-FRONTEND.json`. Esta publicação não sobrescreve diretamente src/ oficial; as alterações precisam ser avaliadas no checkout compatível e homologadas na UI Electron.

**src/mesa-ipc.cjs** — inserir antes de `if(key==='uxAudit')`, mantendo a validação de origem existente:
```js
 if(key==='uxAuditR2'){
  if(!d.snapshot||!d.evidence||JSON.stringify(d).length>1500000)throw Error('Recibo R2 inválido');
  const {auditarR2}=await import('./core/ux-audit-r2/audit-r2.mjs');return auditarR2(d.snapshot,d.evidence);
 }
```
**src/interface/app.html** — carregar `ux-audit-r2-panel.js` antes de `mesas.js`.

**src/interface/mesas.js** — na função `photo()`, antes de `photo8(c,preview,pair,refresh,draw,raw)`, inserir `window.RIPUXAuditR2?.mount(W);`. Painel recolhido por padrão, na mesa Por Foto, sem menu novo; carrega recibo JSON autorizado, apresenta contagens/resultados, não executa correções. O bridge Oficina chama apenas a operação candidata. Sintaxe validada; não declarar teste end-to-end Electron desta integração até executar a versão candidata nativa.
