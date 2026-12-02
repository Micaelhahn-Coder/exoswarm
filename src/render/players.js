import * as THREE from 'three';

function createMarineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  // Capacete cinza-azulado
  ctx.fillStyle = '#475569';
  ctx.fillRect(11, 2, 10, 8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(12, 3, 8, 3);
  // Visor ciano brilhante
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(12, 5, 8, 3);
  ctx.fillStyle = '#cffafe';
  ctx.fillRect(13, 5, 3, 1);

  // Ombros e armadura peitoral
  ctx.fillStyle = '#334155';
  ctx.fillRect(7, 10, 18, 10);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(9, 11, 14, 7);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(14, 13, 4, 2);

  // Braços e rifle
  ctx.fillStyle = '#475569';
  ctx.fillRect(6, 12, 3, 8);
  ctx.fillRect(23, 12, 3, 8);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(18, 15, 11, 3);

  // Pernas e botas
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 20, 5, 9);
  ctx.fillRect(17, 20, 5, 9);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(9, 27, 6, 4);
  ctx.fillRect(17, 27, 6, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class PlayersRenderer {
  constructor(scene, maxRemote = 6) {
    const tex = createMarineTexture();
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.1,
    });

    this.sprites = Array.from({ length: maxRemote }, () => {
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      return sprite;
    });
  }

  update(state, alpha) {
    let idx = 0;
    for (const id in state.players) {
      if (id === state.localId) continue;
      const p = state.players[id];
      if (!p || p.dead || idx >= this.sprites.length) continue;

      const sprite = this.sprites[idx++];
      const height = p.crouching ? 1.25 : 1.75;
      sprite.visible = true;
      sprite.scale.set(1.2, height, 1);
      sprite.position.set(
        p.prevX + (p.x - p.prevX) * alpha,
        p.prevY + (p.y - p.prevY) * alpha + height * 0.5,
        p.prevZ + (p.z - p.prevZ) * alpha
      );
    }

    while (idx < this.sprites.length) {
      this.sprites[idx++].visible = false;
    }
  }
}
