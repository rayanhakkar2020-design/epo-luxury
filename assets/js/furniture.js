// Mobilier simplifié de chaque pièce, pour donner l'échelle et l'ambiance autour du sol.
// Les coordonnées sont en mètres ; l'origine est au centre du sol.

import * as THREE from 'three';

const MATERIALS = {
  fabric: new THREE.MeshStandardMaterial({ color: 0xb4a693, roughness: 0.9 }),
  fabricDark: new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 0.85 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x8b6a4a, roughness: 0.55 }),
  woodLight: new THREE.MeshStandardMaterial({ color: 0xc9b08c, roughness: 0.6 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.35 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x2b2b2d, roughness: 0.3 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc8a96a, roughness: 0.3, metalness: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.9 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdfe8ea, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.6 }),
  carPaint: new THREE.MeshPhysicalMaterial({ color: 0x1d2a3a, roughness: 0.3, clearcoat: 1, metalness: 0.4 }),
  tyre: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }),
  plant: new THREE.MeshStandardMaterial({ color: 0x3f5f3a, roughness: 0.8 }),
  pot: new THREE.MeshStandardMaterial({ color: 0xb8a48a, roughness: 0.7 }),
};

function box(group, [w, h, d], material, [x, y, z], rotationY = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y + h / 2, z);
  mesh.rotation.y = rotationY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function cylinder(group, [radius, h], material, [x, y, z], segments = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, h, segments), material);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function plant(group, [x, z], scale = 1) {
  cylinder(group, [0.22 * scale, 0.45 * scale], MATERIALS.pot, [x, 0, z]);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * scale, 1), MATERIALS.plant);
  leaves.position.set(x, 0.95 * scale, z);
  leaves.castShadow = true;
  group.add(leaves);
}

function salon(group, { width, depth }) {
  const backZ = -depth / 2 + 0.55;
  box(group, [2.6, 0.42, 0.95], MATERIALS.fabric, [0, 0.08, backZ]);
  box(group, [2.6, 0.5, 0.22], MATERIALS.fabric, [0, 0.42, backZ - 0.37]);
  box(group, [0.22, 0.32, 0.95], MATERIALS.fabric, [-1.3, 0.42, backZ]);
  box(group, [0.22, 0.32, 0.95], MATERIALS.fabric, [1.3, 0.42, backZ]);
  box(group, [1.2, 0.06, 0.65], MATERIALS.stone, [0, 0.36, backZ + 1.35]);
  cylinder(group, [0.05, 0.36], MATERIALS.brass, [0, 0, backZ + 1.35]);
  cylinder(group, [0.28, 0.02], MATERIALS.brass, [0, 0, backZ + 1.35]);
  box(group, [0.8, 0.75, 0.8], MATERIALS.fabricDark, [-width / 2 + 1.1, 0.06, 0.6], 0.5);
  cylinder(group, [0.015, 1.6], MATERIALS.brass, [width / 2 - 0.7, 0, backZ]);
  cylinder(group, [0.2, 0.25], MATERIALS.white, [width / 2 - 0.7, 1.5, backZ]);
  plant(group, [width / 2 - 0.6, depth / 2 - 1.4]);
}

function cuisine(group, { width, depth }) {
  const backZ = -depth / 2 + 0.32;
  box(group, [width - 1.2, 0.86, 0.62], MATERIALS.white, [0, 0.04, backZ]);
  box(group, [width - 1.2, 0.04, 0.64], MATERIALS.stone, [0, 0.9, backZ]);
  box(group, [width - 1.2, 0.7, 0.36], MATERIALS.white, [0, 1.55, -depth / 2 + 0.18]);
  box(group, [2.2, 0.88, 0.95], MATERIALS.woodLight, [0, 0.04, 0.35]);
  box(group, [2.4, 0.04, 1.05], MATERIALS.stone, [0, 0.92, 0.35]);
  for (const x of [-0.7, 0, 0.7]) {
    cylinder(group, [0.18, 0.04], MATERIALS.wood, [x, 0.68, 1.15]);
    cylinder(group, [0.02, 0.68], MATERIALS.brass, [x, 0, 1.15], 12);
  }
  plant(group, [width / 2 - 0.5, depth / 2 - 0.8], 0.8);
}

function sdb(group, { width, depth }) {
  const tubX = -width / 2 + 0.95;
  box(group, [1.7, 0.08, 0.8], MATERIALS.white, [tubX + 0.1, 0, -depth / 2 + 0.6]);
  box(group, [1.7, 0.5, 0.08], MATERIALS.white, [tubX + 0.1, 0.08, -depth / 2 + 0.24]);
  box(group, [1.7, 0.5, 0.08], MATERIALS.white, [tubX + 0.1, 0.08, -depth / 2 + 0.96]);
  box(group, [0.08, 0.5, 0.8], MATERIALS.white, [tubX - 0.71, 0.08, -depth / 2 + 0.6]);
  box(group, [0.08, 0.5, 0.8], MATERIALS.white, [tubX + 0.91, 0.08, -depth / 2 + 0.6]);
  box(group, [1.1, 0.5, 0.5], MATERIALS.wood, [width / 2 - 0.9, 0.35, -depth / 2 + 0.25]);
  box(group, [0.5, 0.12, 0.38], MATERIALS.white, [width / 2 - 0.9, 0.85, -depth / 2 + 0.25]);
  box(group, [0.8, 0.9, 0.03], MATERIALS.glass, [width / 2 - 0.9, 1.2, -depth / 2 + 0.02]);
  plant(group, [width / 2 - 0.5, depth / 2 - 0.6], 0.6);
}

function garage(group, { width, depth }) {
  const car = new THREE.Group();
  box(car, [1.85, 0.55, 4.3], MATERIALS.carPaint, [0, 0.3, 0]);
  box(car, [1.6, 0.48, 2.1], MATERIALS.carPaint, [0, 0.85, -0.25]);
  box(car, [1.62, 0.36, 2.0], MATERIALS.glass, [0, 0.9, -0.25]);
  for (const [x, z] of [[-0.88, 1.35], [0.88, 1.35], [-0.88, -1.35], [0.88, -1.35]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 32), MATERIALS.tyre);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.34, z);
    wheel.castShadow = true;
    car.add(wheel);
  }
  car.position.set(-0.6, 0, 0.3);
  car.rotation.y = -0.18;
  group.add(car);
  const shelfX = width / 2 - 0.35;
  for (const y of [0, 0.7, 1.4]) box(group, [0.5, 0.04, 2.4], MATERIALS.steel, [shelfX, y + 0.3, -depth / 2 + 1.6]);
  for (const z of [-depth / 2 + 0.42, -depth / 2 + 2.78]) box(group, [0.5, 1.8, 0.04], MATERIALS.steel, [shelfX, 0, z]);
  box(group, [0.4, 0.35, 0.5], MATERIALS.fabricDark, [shelfX, 0.34, -depth / 2 + 1.2]);
}

function commerce(group, { width, depth }) {
  box(group, [2.8, 1.0, 0.7], MATERIALS.stone, [width / 2 - 2, 0, -depth / 2 + 1.2]);
  box(group, [2.9, 0.04, 0.8], MATERIALS.brass, [width / 2 - 2, 1.0, -depth / 2 + 1.2]);
  for (const [x, z] of [[-2.2, -0.6], [0, 0.9], [-2.6, 1.6]]) {
    box(group, [1.4, 0.06, 0.8], MATERIALS.woodLight, [x, 0.78, z]);
    for (const [dx, dz] of [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]]) {
      cylinder(group, [0.025, 0.78], MATERIALS.brass, [x + dx, 0, z + dz], 12);
    }
    box(group, [0.3, 0.3, 0.3], MATERIALS.white, [x - 0.3, 0.84, z]);
    box(group, [0.22, 0.45, 0.22], MATERIALS.fabricDark, [x + 0.3, 0.84, z]);
  }
  plant(group, [-width / 2 + 0.6, -depth / 2 + 0.6], 1.2);
  plant(group, [width / 2 - 0.6, depth / 2 - 0.8], 1);
}

const BUILDERS = Object.freeze({ salon, cuisine, sdb, garage, commerce });

/**
 * Crée le groupe de mobilier d'une pièce.
 * @param {{ id: string, width: number, depth: number }} room
 * @returns {THREE.Group}
 */
export function createFurniture(room) {
  const group = new THREE.Group();
  const build = BUILDERS[room.id];
  if (build) build(group, room);
  return group;
}
