/* global document, window */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1200, 900);
renderer.setClearColor(0xf4eee0, 1);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.2));
const key = new THREE.DirectionalLight(0xffffff, 1.4);
key.position.set(3, 5, 6);
scene.add(key);
const camera = new THREE.PerspectiveCamera(35, 1200 / 900, 0.1, 200);

new GLTFLoader().load('/models/head.glb', (gltf) => {
  const head = gltf.scene;
  const box = new THREE.Box3().setFromObject(head);
  const size = new THREE.Vector3();
  box.getSize(size);
  const centre = new THREE.Vector3();
  box.getCenter(centre);
  head.position.sub(centre);
  scene.add(head);
  const radius = Math.max(size.x, size.y, size.z);
  const views = [
    ['front +z', [0, 0, radius * 2.2]],
    ['side +x', [radius * 2.2, 0, 0]],
    ['side -x', [-radius * 2.2, 0, 0]],
    ['top', [0, radius * 2.2, 0.001]],
  ];
  window.__views = [];
  views.forEach(([name, pos], index) => {
    camera.position.set(...pos);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    window.__views.push(name);
    const url = renderer.domElement.toDataURL('image/png');
    const img = document.createElement('img');
    img.src = url;
    img.id = `view-${index}`;
    img.style.width = '600px';
    img.style.border = '1px solid #ccc';
    document.body.appendChild(img);
  });
  window.__size = { x: size.x, y: size.y, z: size.z };
  window.__ready = true;
});
