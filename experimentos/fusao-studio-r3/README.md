# FUSÃO Studio R3-on-R1 — contraste adaptativo (candidato experimental)
Base real FUSÃO/RIP R1: 6e911b3dc077d30d4d466806120fe9c3f2856139; fonte R2 histórico de baixo contraste não localizada na rama, **não é reprodução de R2**. Main/R1 preservados. Cloud Linux Node 24.24.0, sem PC do Douglas, sem imagens pessoais, sem instalação.
 
## Método e evidência
Comparador A é a implementação existente RIPVision.regions → RIPAdvanced.detectRegions (limiar 45, minArea24, limit80); A5 é o mesmo em limiar 5 para controle sensível. B estima fundo bilinear pelos cantos 3×3 opacos, limiar adaptativo P90 do resíduo da borda, componentes conectados limitados, preenche/contornos com quatro bordas coerentes, abstém sem sinal ou fundo incompatível. Só lê RGBA, não OCR, classificador de widgets ou função. Entradas limitadas a 24×24 ou mais e área ≤512², RIP valida buffer. 
Pré-registro com hashes, 24 desenvolvimento +72 reserva disjunta, seis famílias autorais, sementes distintas. Avaliador usa caixas exatas do gerador apenas para IoU≥.75/matching um-a-um e métricas micro. Sem ajuste após ler reserva.
 
| Reserva | A original | A5 sensível | B adaptativo |
|---|---:|---:|---:|
| Baixo contraste TP/FP/FN (144 verdade) | 0/0/144 | 48/17/96 | 144/0/0 |
| Baixo contraste F1 | 0 | .459330 | 1.000000 |
| Alto contraste TP/48 | 48 | 48 | 48 |
| Vazios/invisíveis abstinências/24 | 24 | 0 | 24 |
| Vazios/invisíveis falsos positivos | 0 | 51 | 0 |
B acerta 48/48 contornos, 48/48 preenchimentos planos, 48/48 gradientes; IoU 1 nas caixas pareadas; gate 7/7 aprovado **apenas neste domínio sintético simples**, não 100% em imagens reais. As imagens invisíveis têm quatro formas latentes declaradas que não deixam nenhum contraste de pixel; nenhuma região inferida.
 
## Contraprova fora do domínio, sem retunar
24 novos cenários autorais não usados no gate: B encontrou 8/8 bordas arredondadas, 4/8 quando um painel toca borda, 0/8 fundo radial, 0/8 ruído forte, 0/8 cantos transparentes, 0/8 contraste 1 com ruído. Total 12 TP/36 FN/0 FP; 16/24 imagens com abstenção total, quatro parciais. A ausência de falso positivo não é capacidade geral; não inferir regiões ausentes. Falta modelo de fundo não bilinear, regiões parcialmente fora de quadro, separação por transparência e ruído complexo. **Não promover automaticamente**.
 
## Merge e exportação
Duas referências RGBA sintéticas próprias detectadas, três caixas cada. Anotação individual explícita de papel/texto exigida; anotação faltante e quadro sem sinal recusados. Motor FUSÃO R1 validado reaproveitado sem cópia: seis caixas com dois pares semanticamente iguais → quatro únicas, um conflito de cor precisa escolha humana, seis proveniências retidas, zero sobreposição depois da resolução, originais imutáveis. Export não resolvido e sobreposição introduzida bloqueados. Export real RIPCore cell/project/exportHtml produz quatro células estáticas, sem executar código/ações. Regressões FUSÃO R1 18/18 e RIPVision 200/200; core checkout normalizado ao blob original para teste hash.
 
## Usar/reproduzir
Na pasta experimentos/fusao-studio-r3: node test.cjs; node stress.cjs. Receipts: receipt.json, cases.json, stress-proof.json, merge-proof.json, r1-regression.json e hashes. Página index.html offline, fonte A/B + seletor de família/semente, sem uploads ou rede; usa motores RIP reais via scripts relativos. Node --check demo.js aprovado; **browser não homologado**, ambiente Chromium indisponível em teste prévio, não há screenshot real. render-proof.py gera PNG de pixels e contornos efetivamente calculados (Pillow e DejaVuSans já disponíveis; parâmetro caminho PNG novo); prancha é raster sintético rotulado, não captura de interface. PNG não publicado. Sem mudança nos arquivos de R1, sem instalador, sem reconhecimento semântico, sem acesso a screenshots reais.

