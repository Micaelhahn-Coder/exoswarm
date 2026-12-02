import * as THREE from 'three';
import { MAP_GRID, TILE_SIZE } from '../sim/map.js';

export function buildWorldMeshes(scene) {
  const size = MAP_GRID.length * TILE_SIZE;
  const floorGeo = new THREE.PlaneGeometry(size, size);
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x2b3038 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(size / 2, 0, size / 2);
  scene.add(floor);

  const styles = {
    '1': { h: 1.4, color: 0x4b5563 },  // Cobertura industrial
    '2': { h: 4.0, color: 0x374151 },  // Muro alto
    '3': { h: 1.5, color: 0x6b7280 },  // Passarela elevada
    '4': { h: 0.75, color: 0xd97706 }, // Degrau/acesso laranja
  };

  for (let z = 0; z < MAP_GRID.length; z++) {
    for (let x = 0; x < MAP_GRID[z].length; x++) {
      const style = styles[MAP_GRID[z][x]];
      if (!style) continue;
      const geo = new THREE.BoxGeometry(TILE_SIZE, style.h, TILE_SIZE);
      const mat = new THREE.MeshLambertMaterial({ color: style.color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        x * TILE_SIZE + TILE_SIZE / 2,
        style.h / 2,
        z * TILE_SIZE + TILE_SIZE / 2
      );
      scene.add(mesh);
    }
  }
}