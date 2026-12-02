import * as THREE from 'three';

const MAX_IMPACTS = 24;
const EXPLOSION_DURATION = 0.35;
const TRACER_DURATION = 0.06;

export class EffectsRenderer {
  constructor(scene, grenadeCount = 12) {
    this.scene = scene;
    this.tracers = [];
    this.impacts = [];
    this.explosions = [];
    this.particles = [];

    this.impactGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.impactMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    this.particleGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    this.particleMat = new THREE.MeshBasicMaterial({ color: 0x84cc16 });
    this.explosionGeo = new THREE.SphereGeometry(1, 12, 10);

    const grenadeGeo = new THREE.SphereGeometry(0.16, 8, 6);
    const grenadeMat = new THREE.MeshLambertMaterial({ color: 0x22c55e, emissive: 0x7f1d1d });
    this.grenadeMeshes = Array.from({ length: grenadeCount }, () => {
      const mesh = new THREE.Mesh(grenadeGeo, grenadeMat);
      mesh.visible = false;
      this.scene.add(mesh);
      return mesh;
    });
  }

  processEvents(events) {
    for (const ev of events) {
      if (ev.type === 'shoot') {
        this.spawnTracer(ev);
        if (ev.hit) this.spawnImpact(ev.hitX, ev.hitY, ev.hitZ);
      } else if (ev.type === 'explosion') {
        this.spawnExplosion(ev.x, ev.y, ev.z, ev.radius);
      } else if (ev.type === 'enemyHit') {
        this.spawnAcidBurst(ev.x, ev.y, ev.z, 4, 0.35);
      } else if (ev.type === 'enemyDeath') {
        this.spawnAcidBurst(ev.x, ev.y, ev.z, 12, 0.55);
      }
    }
  }

  spawnTracer(ev) {
    const pts = [
      new THREE.Vector3(ev.fromX, ev.fromY - 0.14, ev.fromZ),
      new THREE.Vector3(ev.hitX, ev.hitY, ev.hitZ),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, geo, mat, age: 0 });
  }

  spawnImpact(x, y, z) {
    const mesh = new THREE.Mesh(this.impactGeo, this.impactMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.impacts.push({ mesh, age: 0 });

    if (this.impacts.length > MAX_IMPACTS) {
      this.scene.remove(this.impacts.shift().mesh);
    }
  }

  spawnExplosion(x, y, z, radius) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(this.explosionGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.35);
    this.scene.add(mesh);
    this.explosions.push({ mesh, mat, radius, age: 0 });
  }

  spawnAcidBurst(x, y, z, count, maxAge) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, this.particleMat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 6,
        vy: 1.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6,
        age: 0,
        maxAge,
      });
    }
  }

  update(state, alpha, dt) {
    const grenades = state.grenades;
    for (let i = 0; i < this.grenadeMeshes.length; i++) {
      const g = grenades[i];
      const mesh = this.grenadeMeshes[i];
      if (!g || !g.active) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(
        g.prevX + (g.x - g.prevX) * alpha,
        g.prevY + (g.y - g.prevY) * alpha,
        g.prevZ + (g.z - g.prevZ) * alpha
      );
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= TRACER_DURATION) {
        this.scene.remove(t.line);
        t.geo.dispose();
        t.mat.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.mat.opacity = 0.9 * (1 - t.age / TRACER_DURATION);
      }
    }

    for (let i = this.impacts.length - 1; i >= 0; i--) {
      this.impacts[i].age += dt;
      if (this.impacts[i].age >= 3.5) {
        this.scene.remove(this.impacts[i].mesh);
        this.impacts.splice(i, 1);
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += dt;
      const p = ex.age / EXPLOSION_DURATION;
      if (p >= 1) {
        this.scene.remove(ex.mesh);
        ex.mat.dispose();
        this.explosions.splice(i, 1);
      } else {
        ex.mesh.scale.setScalar(0.35 + p * ex.radius);
        ex.mat.opacity = 0.85 * (1 - p);
        ex.mat.color.setHex(p < 0.35 ? 0xfef08a : 0xf97316);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.maxAge) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vy -= 14 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y = Math.max(0.06, pt.mesh.position.y + pt.vy * dt);
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(1 - pt.age / pt.maxAge);
      }
    }
  }
}
