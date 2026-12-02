import * as THREE from 'three';

function makePixelTexture(drawFn, flash = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  drawFn(ctx);

  if (flash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 32, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawDrone(ctx) {
  // Pernas e carapaça verde-escuro
  ctx.fillStyle = '#14532d';
  ctx.fillRect(4, 14, 4, 14);
  ctx.fillRect(24, 14, 4, 14);
  ctx.fillRect(7, 10, 18, 12);
  ctx.fillStyle = '#166534';
  ctx.fillRect(10, 6, 12, 16);
  ctx.fillRect(6, 22, 5, 8);
  ctx.fillRect(21, 22, 5, 8);
  // Antenas
  ctx.fillStyle = '#15803d';
  ctx.fillRect(10, 2, 2, 5);
  ctx.fillRect(20, 2, 2, 5);
  // Olhos e mandíbulas verde-limão brilhante
  ctx.fillStyle = '#a3e635';
  ctx.fillRect(11, 10, 4, 3);
  ctx.fillRect(17, 10, 4, 3);
  ctx.fillRect(11, 17, 3, 5);
  ctx.fillRect(18, 17, 3, 5);
  ctx.fillStyle = '#ecfccb';
  ctx.fillRect(12, 11, 2, 1);
  ctx.fillRect(18, 11, 2, 1);
}

function drawSpitter(ctx) {
  // Pernas largas e carapaça roxa escura
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(2, 18, 4, 12);
  ctx.fillRect(26, 18, 4, 12);
  ctx.fillRect(5, 13, 22, 12);
  ctx.fillStyle = '#581c87';
  ctx.fillRect(7, 8, 18, 14);
  // Abdômen ácido amarelo/roxo brilhante
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(9, 6, 14, 8);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(10, 9, 12, 6);
  ctx.fillStyle = '#bef264';
  ctx.fillRect(12, 10, 8, 4);
  // Olhos e boca ácida
  ctx.fillStyle = '#fde047';
  ctx.fillRect(10, 17, 3, 3);
  ctx.fillRect(19, 17, 3, 3);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(13, 20, 6, 4);
}

export class EnemiesRenderer {
  constructor(scene, enemyCount = 24, acidCount = 20) {
    this.textures = {
      drone: makePixelTexture(drawDrone, false),
      droneFlash: makePixelTexture(drawDrone, true),
      spitter: makePixelTexture(drawSpitter, false),
      spitterFlash: makePixelTexture(drawSpitter, true),
    };

    this.enemySprites = Array.from({ length: enemyCount }, () => {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.drone,
        transparent: true,
        alphaTest: 0.1,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      return sprite;
    });

    const acidGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const acidMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
    this.acidMeshes = Array.from({ length: acidCount }, () => {
      const mesh = new THREE.Mesh(acidGeo, acidMat);
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
  }

  update(state, alpha) {
    for (let i = 0; i < this.enemySprites.length; i++) {
      const e = state.enemies[i];
      const sprite = this.enemySprites[i];
      if (!e || !e.active) {
        sprite.visible = false;
        continue;
      }

      sprite.visible = true;
      const isSpitter = e.type === 'spitter';
      const texKey = isSpitter
        ? (e.hitFlash > 0 ? 'spitterFlash' : 'spitter')
        : (e.hitFlash > 0 ? 'droneFlash' : 'drone');
      if (sprite.material.map !== this.textures[texKey]) {
        sprite.material.map = this.textures[texKey];
      }

      sprite.scale.set(isSpitter ? 1.7 : 1.4, 1.5, 1);
      sprite.position.set(
        e.prevX + (e.x - e.prevX) * alpha,
        e.prevY + (e.y - e.prevY) * alpha + 0.8,
        e.prevZ + (e.z - e.prevZ) * alpha
      );
    }

    for (let i = 0; i < this.acidMeshes.length; i++) {
      const a = state.acid[i];
      const mesh = this.acidMeshes[i];
      if (!a || !a.active) {
        mesh.visible = false;
        continue;
      }

      mesh.visible = true;
      mesh.position.set(
        a.prevX + (a.x - a.prevX) * alpha,
        a.prevY + (a.y - a.prevY) * alpha,
        a.prevZ + (a.z - a.prevZ) * alpha
      );
    }
  }
}
