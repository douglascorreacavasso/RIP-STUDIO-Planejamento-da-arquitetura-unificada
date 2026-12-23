# FUSÃO Studio R1 — merge visual autoral
Mini-programa local independente/integrável ao RIP; **não é FORJA nem substitui CIS, PLAYER ou RIP**. Primeiro foi construída a tela, depois o motor e as provas. Sem instalações ou novo repositório.

## Fluxo testável
1. Abrir demonstração ou importar 2–6 JSONs com caixas anotadas, schema `fusion.source/1` (exemplos em fixtures.js). Exige IDs, papéis, textos, geometria normalizada e cor explícitos; não faz OCR ou captura de imagens brutas nesta versão.
2. Analisar referências: transforma papéis e textos normalizados em unidades semânticas, deduplica apenas pares distinguíveis; não inventa função.
3. Resolver variantes de cor/caixa explicitamente. Rótulos duplicados na mesma fonte ou papel semântico diferente exigem revisão de preservação separada.
4. Ajustar caixa/cor/texto no inspector. Portão verifica limites e sobreposições. Preserva originais e histórico.
5. Verificar proposta / tentar de novo: mantém contraprova e feedback. Se apenas sobreposição, propõe reposicionamento limitado a 40 elementos, preservando texto, papel, dimensões e procedência; apenas aceita candidato com menos pendências. Conflito semântico não é resolvido automaticamente. Sem melhoria, abstém.
6. Exportar JSON com contrato semântico e `rip-project/1`, HTML visual estático do RIP. Sem executar código gerado, inferir eventos, funções, login, backend, navegação de terceiros ou publicar sites.

## Reutilização comprovada
- CIS `hierarquia_ui.estrutura`, blob 9432924144a508337571ca025aaefe499475a3e9, e `interface_modern` 5779210ca5d82ebeea3e48d702f592eb88923283, em pre-processamento de referências anotadas.
- RIP `src/core/core.js`, blob 31e11a6c05346b9ee18c15709e33dcf18715f675; funções reais `cell`, `project`, `exportHtml`. Integração não duplica o motor; carrega fonte existente no repo.
- MOTRIZ medidor imagem 0.1.1 guard nativo, SHA de fontes no recibo; A/B de raster determinístico (não screenshot) de caixas contra uma referência independente.

## Resultados
18/18 Node e 5/5 QA nativo MOTRIZ. Duas referências com 5+5 elementos → 7 únicos (duplicatas semânticas 3→0), dois conflitos (Salvar/Buscar), terceira referência comprovada, export bloqueado antes de revisão, tentativa melhora geometria com feedback, semântica ambígua abstém, origem inalterada. Raster naive 850 pixels diferentes, MAE 1.3167, ΔE médio .45628; candidato zero frente à referência sintética. O raster independente **não** representa fidelidade de screenshots reais.
A captura real headless offline de FUSÃO (1440×950, SHA c59b76ef2e6b24ee0539beb8390558707e8a51923ac89496db38e976766e31d7) mostra duas referências, 10 lidos/7 únicos/2 pendências e export bloqueado. Perfil descartável removido. Captura anterior ao ajuste não visual do orçamento de tentativa; demonstração visual inalterada. Testes de controle do browser não foram executados.
## Usar
Abrir `experimentos/fusao-studio-r1/index.html` no checkout RIP. Sem servidor e sem rede, CSP restritiva, dois layouts de demonstração já incluídos. `#demo` abre a análise da fixture. Testes Node: `node test-fusion.cjs receipt-novo.json fixture-layouts-novo.json`. Preparo das referências exige as duas fontes CIS com blobs fixos e NumPy já existente. QA MOTRIZ exige o ambiente de laboratório auditado, não instalar automaticamente. Não é clonador de screenshot, nem síntese de layout funcional de produção.
