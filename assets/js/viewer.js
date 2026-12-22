// Visionneuse 3D : la pièce, son sol en résine, l'éclairage et la caméra orbitale.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { createFloorReflection } from './floor-reflection.js';
import { createFurniture } from './furniture.js';
import { createFloorCanvas, TILE_METERS } from './textures.js';

const WALL_HEIGHT = 2.8;
const WALL_THICKNESS = 0.12;
const SKIRTING_HEIGHT = 0.08;
// Les finitions métallisées contiennent de vrais pigments nacrés.
const METALNESS = Object.freeze({ metallise: 0.55, paillettes: 0.05, quartz: 0, marbre: 0, uni: 0 });
// Luminosité des bandeaux du plafond, visibles seulement dans le reflet du sol.
const CEILING_LIGHT_POWER = 4;

function createWalls(room, material) {
  const group = new THREE.Group();
  const { width, depth } = room;
  const back = new THREE.Mesh(new THREE.BoxGeometry(width + WALL_THICKNESS * 2, WALL_HEIGHT, WALL_THICKNESS), material);
  back.position.set(0, WALL_HEIGHT / 2, -depth / 2 - WALL_THICKNESS / 2);
  const left = new THREE.Mesh(new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, depth), material);
  left.position.set(-width / 2 - WALL_THICKNESS / 2, WALL_HEIGHT / 2, 0);
  const right = left.clone();
  right.position.x = width / 2 + WALL_THICKNESS / 2;
  // Plinthe (remontée en résine) au pied des murs
  const skirtingMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e4dc, roughness: 0.4 });
  const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(width, SKIRTING_HEIGHT, 0.015), skirtingMaterial);
  skirtBack.position.set(0, SKIRTING_HEIGHT / 2, -depth / 2 + 0.008);
  for (const mesh of [back, left, right, skirtBack]) {
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  // Plafond avec bandeaux lumineux et mur avant : ils n'apparaissent que dans le reflet du sol.
  const hidden = [];
  // Plafond sombre : dans le reflet, seuls les bandeaux lumineux ressortent et le sol garde sa teinte.
  const ceilingMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 1 });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_HEIGHT;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, WALL_HEIGHT), material);
  front.rotation.y = Math.PI;
  front.position.set(0, WALL_HEIGHT / 2, depth / 2);
  hidden.push(ceiling, front);
  const lightMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff4e0).multiplyScalar(CEILING_LIGHT_POWER),
    toneMapped: false,
  });
  for (const x of [-width / 4, width / 4]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, depth * 0.7), lightMaterial);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(x, WALL_HEIGHT - 0.01, 0);
    hidden.push(strip);
  }
  for (const mesh of hidden) {
    mesh.visible = false;
    group.add(mesh);
  }
  return { group, left, right, hidden };
}

/**
 * Monte la visionneuse dans un <canvas>.
 * @param {HTMLCanvasElement} canvas
 */
export function createViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1917);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = Math.PI * 0.12;

  const sky = new THREE.HemisphereLight(0xfff4e6, 0x3a332b, 0.45);
  scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.9);
  sun.position.set(4, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const floorMaterial = new THREE.MeshPhysicalMaterial({ color: 0xffffff });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const reflection = createFloorReflection({ renderer, scene, camera, floor, lights: [sun, sky] });

  // Murs blancs cassés, comme sur la plupart de nos chantiers.
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xe2ddd5, roughness: 0.92 });
  let roomGroup = null;
  let walls = null;
  let currentRoom = null;
  let floorTexture = null;
  let lastFloorKey = '';

  function fitCamera(room) {
    const span = Math.max(room.width, room.depth);
    // Recule la caméra quand la vue est plus étroite que haute (téléphone).
    const distance = span * 1.25 * Math.max(1, 1.5 / camera.aspect) ** 0.75;
    const polar = 0.95; // angle depuis la verticale : vue plongeante sur le sol
    const azimuth = 0.5;
    camera.position.set(
      distance * Math.sin(polar) * Math.sin(azimuth),
      distance * Math.cos(polar),
      distance * Math.sin(polar) * Math.cos(azimuth),
    );
    controls.target.set(0, 0.2, -0.1);
    controls.minDistance = span * 0.45;
    controls.maxDistance = span * 2.6;
    const shadowCam = sun.shadow.camera;
    shadowCam.left = -span;
    shadowCam.right = span;
    shadowCam.top = span;
    shadowCam.bottom = -span;
    shadowCam.updateProjectionMatrix();
    controls.update();
  }

  let tileMeters = 2;
  const textureLoader = new THREE.TextureLoader();

  function applyTextureRepeat() {
    if (!floorTexture || !currentRoom) return;
    floorTexture.repeat.set(currentRoom.width / tileMeters, currentRoom.depth / tileMeters);
  }

  function useFloorTexture(texture, wrapping, tile) {
    floorTexture?.dispose();
    floorTexture = texture;
    floorTexture.colorSpace = THREE.SRGBColorSpace;
    floorTexture.wrapS = wrapping;
    floorTexture.wrapT = wrapping;
    floorTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tileMeters = tile;
    floorMaterial.map = floorTexture;
    floorMaterial.needsUpdate = true;
    applyTextureRepeat();
  }

  // Texture photo d'un chantier : le motif miroir masque les raccords entre deux répétitions.
  function loadPhotoTexture(key, look) {
    textureLoader.load(
      `assets/textures/${look.texture}.jpg`,
      (texture) => {
        if (key !== lastFloorKey) return texture.dispose(); // un autre sol a été choisi entre-temps
        useFloorTexture(texture, THREE.MirroredRepeatWrapping, look.tileMeters);
      },
      undefined,
      (error) => console.error('Texture de sol introuvable :', look.texture, error),
    );
  }

  function setRoom(room) {
    if (roomGroup) {
      scene.remove(roomGroup);
      roomGroup.traverse((child) => child.geometry?.dispose());
    }
    currentRoom = room;
    roomGroup = new THREE.Group();
    walls = createWalls(room, wallMaterial);
    roomGroup.add(walls.group, createFurniture(room));
    scene.add(roomGroup);
    floor.scale.set(room.width, room.depth, 1);
    applyTextureRepeat();
    fitCamera(room);
  }

  /**
   * @param {{finish: string, base: string, accent: string}} config
   * @param {object} gloss niveau de brillance (options.js)
   * @param {object|null} look réglages d'un rendu signature (styles.js), ou null
   */
  function setFloor({ finish, base, accent }, gloss, look = null) {
    reflection.setStrength(gloss.reflectivity, gloss.blur);
    const key = look?.texture ? `photo|${look.texture}` : `${finish}|${base}|${accent}`;
    if (key !== lastFloorKey) {
      lastFloorKey = key;
      if (look?.texture) loadPhotoTexture(key, look);
      else useFloorTexture(new THREE.CanvasTexture(createFloorCanvas({ finish, base, accent })), THREE.RepeatWrapping, TILE_METERS[finish] ?? 2);
    }
    floorMaterial.metalness = look?.metalness ?? METALNESS[finish] ?? 0;
    floorMaterial.roughness = gloss.roughness;
    floorMaterial.clearcoat = gloss.clearcoat;
    floorMaterial.clearcoatRoughness = gloss.clearcoatRoughness;
    floorMaterial.needsUpdate = true;
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    reflection.setSize(size.x, size.y);
  }

  // Masque le mur latéral qui se trouve entre la caméra et la pièce.
  function updateWallVisibility() {
    if (!walls || !currentRoom) return;
    walls.left.visible = camera.position.x > -currentRoom.width / 2;
    walls.right.visible = camera.position.x < currentRoom.width / 2;
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  renderer.setAnimationLoop(() => {
    controls.update();
    updateWallVisibility();
    reflection.render(roomGroup, walls?.hidden ?? []);
    renderer.render(scene, camera);
  });

  return {
    setRoom,
    setFloor,
    resetView: () => currentRoom && fitCamera(currentRoom),
    /** Image PNG de la vue actuelle. */
    capture: () => canvas.toDataURL('image/png'),
  };
}
