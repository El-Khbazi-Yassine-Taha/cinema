import { createEffects, showFilm } from './effects.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const LABELS = {
  en: { view: 'View from my seat', overview: 'Whole room', back: 'Back', full: 'Full screen' },
  fr: { view: 'Vue depuis ma place', overview: 'Toute la salle', back: 'Retour', full: 'Plein écran' },
  ar: { view: 'المشهد من مقعدي', overview: 'كل القاعة', back: 'رجوع', full: 'ملء الشاشة' },
};

export function createCinemaViewer(container, { layout, canPick, onToggle, title }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement); const effects = createEffects(renderer, scene, camera);

  // Lights and soft reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.3;
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x202038, 0.7));
  const projector = new THREE.DirectionalLight(0x9fc4ff, 0.8);
  projector.position.set(0, 8, 5);
  scene.add(projector);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 0.5;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.55;

  const seatMeshes = [];
  const seats = new Map(); // instance number -> app seat
  const positions = new Map(); // app seat id -> 3D position
  const markers = new THREE.Group();
  const ball = new THREE.SphereGeometry(0.14);
  const green = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  scene.add(markers);
  let selected = [];

  const drawSelection = () => {
    markers.clear();
    selected.forEach((id) => {
      if (!positions.has(id)) return;
      const marker = new THREE.Mesh(ball, green);
      marker.position.copy(positions.get(id)).y += 1.2;
      markers.add(marker);
    });
  };

  const mapSeats = () => {
    const rows = new Map();
    const matrix = new THREE.Matrix4();
    const first = seatMeshes[0];
    for (let i = 0; i < first.count; i++) {
      first.getMatrixAt(i, matrix);
      const pos = new THREE.Vector3().setFromMatrixPosition(matrix.premultiply(first.matrixWorld));
      const key = pos.z.toFixed(1);
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push({ i, pos });
    }
    const ordered = [...rows.values()].sort((a, b) => b[0].pos.z - a[0].pos.z);
    layout.forEach((row, r) => {
      const line = ordered[r].sort((a, b) => b.pos.x - a.pos.x);
      const start = Math.floor((line.length - row.seats.length) / 2);
      row.seats.forEach((seat, c) => {
        const { i, pos } = line[start + c];
        seats.set(i, seat);
        positions.set(seat.id, pos);
      });
    });
  };

  // Bright = free, medium = outside this room, black = reserved
  const paintSeats = () => {
    const color = new THREE.Color();
    seatMeshes.forEach((mesh) => {
      for (let i = 0; i < mesh.count; i++) {
        const seat = seats.get(i);
        const free = seat && (!seat.occupied || selected.includes(seat.id));
        mesh.setColorAt(i, color.set(free ? 0xffffff : seat ? 0x1a1a1a : 0x8a8a8a));
      }
      mesh.instanceColor.needsUpdate = true;
    });
  };

  const overview = () => {
    if (!positions.size) return;
    const front = positions.get(layout[0].seats[0].id);
    const back = positions.get(layout[layout.length - 1].seats[0].id);
    camera.fov = 60;
    camera.updateProjectionMatrix();
    camera.position.set(0, back.y + 4, back.z - 2);
    controls.target.set(0, back.y, (front.z + back.z) / 2);
    controls.update();
  };

  const viewFromSeat = (id) => {
    const seat = positions.get(id);
    if (!seat) return;
    camera.fov = 75;
    camera.updateProjectionMatrix();
    camera.position.set(seat.x, seat.y + 1.5, seat.z);
    controls.target.set(seat.x * 0.7, seat.y + 1.7, seat.z + 1);
    controls.update();
  };

  new GLTFLoader().load('/models/cinema.glb', (gltf) => {
    scene.add(gltf.scene); showFilm(gltf.scene, title);
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o.isInstancedMesh && /seat/i.test(`${o.name} ${o.parent?.name}`)) seatMeshes.push(o);
    });
    mapSeats();
    paintSeats();
    drawSelection();
    overview();
  }, undefined, (error) => console.error('Could not load cinema.glb', error));

  const raycaster = new THREE.Raycaster();
  let down = { x: 0, y: 0 };
  renderer.domElement.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!canPick || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    ), camera);
    const hit = raycaster.intersectObjects(seatMeshes)[0];
    const seat = hit && seats.get(hit.instanceId);
    if (seat && (!seat.occupied || selected.includes(seat.id))) onToggle(seat.id);
  });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h); effects.setSize(w, h);
    camera.aspect = w / (h || 1);
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  renderer.setAnimationLoop(() => {
    controls.update();
    effects.render();
  });

  return {
    overview,
    viewFromSeat,
    update(next) {
      selected = next;
      paintSeats();
      drawSelection();
    },
    destroy() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      environment.dispose();
      pmrem.dispose();
      effects.dispose(); renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
