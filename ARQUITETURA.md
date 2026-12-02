# ARQUITETURA — EXOSWARM (FPS 2.5D Co-op)

Regra de ouro: `src/sim/` nunca importa Three.js nem PeerJS. `src/render/` nunca altera o estado do jogo.

## Raiz e Entrada
- `index.html`: Canvas 3D/2D (640x360), overlay `#lobby-ui` (Solo/Host/Entrar), CDN PeerJS e importmap Three.js.
- `src/main.js`: Lobby, loop principal (20 Hz simulação / 60 FPS render interpolado) e ponte entre `net`, `sim` e `render`.

## Input e Rede (`src/input/`, `src/net/`)
- `src/input/input.js`: Pointer Lock no canvas, teclado e mouse convertidos em `InputSnapshot`.
- `src/net/net.js`: `NetworkManager` (PeerJS WebRTC Host-Autoritativo, códigos `COOP-XXXX`, inputs e snapshots a 20 Hz).

## Simulação Pura (`src/sim/`)
- `src/sim/map.js`: Grade 24x24 da base industrial sci-fi, alturas e colisão AABB por raio.
- `src/sim/state.js`: Estado único, `createPlayer`/`addPlayer`/`removePlayer`, pools (`grenades`/`enemies`/`acid`), `mission`, `nests` e `resetState`.
- `src/sim/player.js`: Física do jogador (WASD, pulo, agachar, gravidade, degraus e colisão por eixo).
- `src/sim/weapons.js`: Rifle hitscan (mapa, inimigos e ninhos), recarga, granadas e explosões em área.
- `src/sim/enemies.js`: Spawner por nível de alerta, IA mirando o jogador vivo mais próximo e projéteis de ácido.
- `src/sim/mission.js`: Ninhos, níveis de alerta (1-3), extração por qualquer jogador vivo na zona e vitória.
- `src/sim/sim.js`: Executa 1 tick (20 Hz), trata derrota coletiva/vitória (`R`) e coordena todos os sistemas.

## Renderização (`src/render/`)
- `src/render/engine.js`: Setup do Three.js (640x360 sem antialias, névoa escura sci-fi, luzes e câmera).
- `src/render/world.js`: Gera os blocos 3D do cenário a partir de `src/sim/map.js`.
- `src/render/players.js`: Billboards 2D pixel-art (32x32) dos soldados remotos com interpolação suave.
- `src/render/enemies.js`: Billboards 2D pixel-art (32x32) de Zangão/Cuspidor com flash de dano e esferas de ácido.
- `src/render/effects.js`: Granadas interpoladas, traçantes, marcas de impacto, explosões e partículas de ácido.
- `src/render/mission.js`: Ninhos cristalinos com feixe laranja e zona de extração ciano com feixe vertical.
- `src/render/hud.js`: Canvas 2D com rifle animado, mira, objetivos, alerta, sala/esquadrão, extração e telas de fim.
