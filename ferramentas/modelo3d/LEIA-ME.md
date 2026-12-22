# RIP · modelos 3D para jogos (formato rip-modelo/1)

- `converter.py <arquivo .gltf/.glb> <pasta de saída> <nome> [suave]` — gera `<nome>.rmodelo.json` + texturas.
  Converte o glTF (mão direita) para a Unity (mão esquerda): X negado, quaternions (x,-y,-z,w), triângulos invertidos.
  Guarda nós (hierarquia), malhas, materiais (cor, textura, recorte de transparência, dupla face, emissão) e animações (posição/rotação/escala).
  `suave` = textura com filtro bilinear (cenários); sem isso fica pixelado (modelos estilo Blockbench).
- `.blend`: abrir no Blender (bpy), religar as texturas e exportar .glb antes (veja o histórico do café no AULA.md do mod).
- `icone.py -- <modelo> <png> <ângulo>` — ícone 256 px com fundo transparente.

No jogo, o `Modelos.cs` gerado pelo RIP lê o `.rmodelo.json`, monta as malhas com o MATERIAL do próprio objeto (mesmo shader do jogo),
toca as animações (parado/andar/atacar) ou anima por procedimento (respirar, bote, tentáculos “Arm*”).
