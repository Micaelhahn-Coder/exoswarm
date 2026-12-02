import * as THREE from 'three';

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setSize(640, 360, false); // Resolução interna retrô 640x360

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14181e);
  scene.fog = new THREE.Fog(0x14181e, 14, 46);

  const camera = new THREE.PerspectiveCamera(75, 640 / 360, 0.1, 100);
  camera.rotation.order = 'YXZ';

  scene.add(new THREE.HemisphereLight(0x88aacc, 0x22262e, 0.9));
  const sun = new THREE.DirectionalLight(0xffaa66, 1.1);
  sun.position.set(18, 30, 12);
  scene.add(sun);

  return { renderer, scene, camera };
}