# Mimetismo RIP — PROGRAMA

Extensões estudadas: G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer v1.0.0, 3MF G-code Preview v0.7.0, G-code Genius v0.1.6, GCode Viewer v1.3.0, GCode Viewer, CNC Viewer & 3D Print Preview v0.2.8

**O alvo não tem 3 de 25 funcionalidades: Abrir STEP/IGES (OCCT); Técnica: linhas grossas (LineSegments2/LineMaterial); Técnica: WebAssembly (OCCT para CAD)**

| funcionalidade | quem tem | alvo tem? |
|---|---|---|
| Arcos G2/G3 (I/J/K, R, hélice) | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Ciclos de furação G81–G89 | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, G-code Genius, GCode Viewer | sim |
| Identificar o fatiador/CAM que gerou o arquivo | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Ler a estimativa de tempo escrita pelo fatiador | 3MF G-code Preview, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Miniaturas embutidas no G-code | GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| 3MF fatiado (placas, G-code dentro do zip) | 3MF G-code Preview | sim |
| Comparar dois arquivos de G-code | 3MF G-code Preview, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Renumerar / remover números de linha N | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, GCode Viewer | sim |
| Formatador seguro de G-code | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, G-code Genius | sim |
| Validação com correções rápidas | 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Explicação de comandos G/M (hover docs por firmware) | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, G-code Genius | sim |
| Transformar trajetória (mover/escalar/girar/espelhar) | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Pico de fluxo volumétrico por camada/tipo | GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Peso do filamento pela densidade | 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Resumo de pasta em CSV | GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Estrutura/outline (programas, ferramentas, operações, camadas) | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Tabela de ferramentas e rotação do fuso | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, G-code Genius, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Abrir STEP/IGES (OCCT) | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, GCode Viewer | **não** |
| Vista 3D da trajetória com régua de camadas | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Tempo de execução calculado | G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer, 3MF G-code Preview, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Técnica: análise em Web Worker (tela não trava) | 3MF G-code Preview, GCode Viewer | sim |
| Técnica: InstancedMesh para milhões de segmentos | 3MF G-code Preview, G-code Genius, GCode Viewer, GCode Viewer, CNC Viewer & 3D Print Preview | sim |
| Técnica: ler ZIP (3MF) — fflate/JSZip/pako | 3MF G-code Preview, GCode Viewer | sim |
| Técnica: linhas grossas (LineSegments2/LineMaterial) | GCode Viewer | **não** |
| Técnica: WebAssembly (OCCT para CAD) | GCode Viewer | **não** |

## Por extensão
- **G-Code Viewer & Editor: 3D Toolpath, CNC, 3D Printer** v1.0.0 — 7 arquivos lidos (0.1 MB) · comandos: Open Toolpath Viewer, Renumber Lines (N), Remove Line Numbers (N), Format G-Code (Safe), Show Statistics and Run Time, Upgrade to Pro, Remove Pro License from This Editor · funcionalidades: arcos, ciclos, fatiador, renumerar, formatar, dicionario, transformar, estrutura, ferramentas, cad, vista3d, tempo · bibliotecas: 
- **3MF G-code Preview** v0.7.0 — 12 arquivos lidos (2.9 MB) · comandos: %command.open.title%, %command.compare.title% · funcionalidades: arcos, fatiador, estimativa, 3mf, comparar, validar, transformar, peso, estrutura, vista3d, tempo, tec-worker, tec-instanced, tec-zip · bibliotecas: three.js r180, OrbitControls, fflate
- **G-code Genius** v0.1.6 — 22 arquivos lidos (0.9 MB) · comandos: Show G-code Visualization, Format G-code · funcionalidades: arcos, ciclos, formatar, validar, dicionario, transformar, peso, ferramentas, vista3d, tec-instanced · bibliotecas: three.js, OrbitControls
- **GCode Viewer** v1.3.0 — 11 arquivos lidos (4.6 MB) · comandos: — · funcionalidades: arcos, ciclos, estimativa, miniaturas, comparar, renumerar, validar, transformar, peso, estrutura, cad, vista3d, tempo, tec-worker, tec-instanced, tec-zip, tec-linhas, tec-wasm · bibliotecas: JSZip, pako, occt-import-js (WASM)
- **GCode Viewer, CNC Viewer & 3D Print Preview** v0.2.8 — 11 arquivos lidos (0.8 MB) · comandos: Get Started, Open in GCode Viewer, Support the developer, More free viewers, Job Report: Layers, Time and Filament (Pro), Compare Two G-code Files (Pro), Folder Summary of G-code Files, CSV (Pro), Resume Print from a Layer (Pro), Flow Check: Peak Flow per Layer and Feature (Pro), Get Zovo Pro (USD 19 once, all 22 Zovo extensions), Pay for Zovo Pro with PayPal (USD 19, team of 5 USD 59), I already paid: activate with GitHub Sponsors, Enter Zovo Pro license key, Remove Zovo Pro from this editor, Pay for Zovo Pro by card (USD 19), Zovo Pro: Job report, Zovo Pro: Compare two G-code files, Zovo Pro: Folder summary, Zovo Pro: Resume from a layer, Zovo Pro: Flow check, Enter a key · funcionalidades: arcos, fatiador, estimativa, miniaturas, comparar, validar, transformar, fluxo, peso, csv, estrutura, ferramentas, vista3d, tempo, tec-instanced · bibliotecas: OrbitControls

Grafo: 31 nós · 99 arestas