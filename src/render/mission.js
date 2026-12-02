import * as THREE from 'three';

export class MissionRenderer {
  constructor(scene, state) {
    this.time = 0;

    const coreGeo = new THREE.OctahedronGeometry(0.95, 0);
    const baseGeo = new THREE.CylinderGeometry(1.0, 1.2, 0.35, 8);
    const baseMat = new THREE.MeshLambertMaterial({ color: 0x3b0764 });
    const beamGeo = new THREE.CylinderGeometry(0.26, 0.45, 22, 8, 1, true);

    this.nestVisuals = state.nests.map((n) => {
      const group = new THREE.Group();
      group.position.set(n.x, n.y, n.z);

      const coreMat = new THREE.MeshLambertMaterial({
        color: 0x9333ea,
        emissive: 0xea580c,
        emissiveIntensity: 0.55,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.15;
      group.add(core);

      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.175;
      group.add(base);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 11;
      group.add(beam);

      scene.add(group);
      return { group, core, coreMat, beamMat };
    });

    const m = state.mission;
    this.extractGroup = new THREE.Group();
    this.extractGroup.position.set(m.extractX, 0, m.extractZ);
    this.extractGroup.visible = false;

    const ringGeo = new THREE.RingGeometry(m.extractRadius - 0.35, m.extractRadius, 28);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, this.ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    this.extractGroup.add(ring);

    const wallGeo = new THREE.CylinderGeometry(m.extractRadius, m.extractRadius, 1.4, 24, 1, true);
    this.zoneWallMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wall = new THREE.Mesh(wallGeo, this.zoneWallMat);
    wall.position.y = 0.7;
    this.extractGroup.add(wall);

    const exBeamGeo = new THREE.CylinderGeometry(0.55, 0.9, 26, 12, 1, true);
    this.exBeamMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const exBeam = new THREE.Mesh(exBeamGeo, this.exBeamMat);
    exBeam.position.y = 13;
    this.extractGroup.add(exBeam);

    scene.add(this.extractGroup);
  }

  update(state, dt) {
    this.time += dt;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);

    for (let i = 0; i < this.nestVisuals.length; i++) {
      const n = state.nests[i];
      const vis = this.nestVisuals[i];
      vis.group.visible = n.active;
      if (!n.active) continue;

      vis.core.rotation.y += dt * 1.4;
      vis.core.position.y = 1.1 + Math.sin(this.time * 3 + i) * 0.12;
      vis.beamMat.opacity = 0.2 + pulse * 0.14;

      if (n.hitFlash > 0) {
        vis.coreMat.color.setHex(0xffffff);
        vis.coreMat.emissive.setHex(0xffffff);
      } else {
        vis.coreMat.color.setHex(0x9333ea);
        vis.coreMat.emissive.setHex(0xea580c);
      }
    }

    const m = state.mission;
    this.extractGroup.visible = m.phase === 'extract';
    if (this.extractGroup.visible) {
      this.ringMat.opacity = m.inZone ? 0.95 : 0.55 + pulse * 0.25;
      this.zoneWallMat.opacity = m.inZone ? 0.28 : 0.14;
      this.exBeamMat.opacity = m.inZone ? 0.45 : 0.24 + pulse * 0.12;
    }
  }
}
