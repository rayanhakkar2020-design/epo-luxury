// Reflet plan du sol (effet miroir du vernis).
// À chaque image, la pièce est rendue une seconde fois retournée sous le sol, dans une texture.
// Le sol lit ensuite cette texture à sa position à l'écran et l'ajoute à sa couleur,
// plus ou moins flou et intense selon l'aspect (mat, satiné, brillant).

import * as THREE from 'three';

const RESOLUTION_SCALE = 0.5;

const FRAGMENT_HEADER = /* glsl */ `
uniform sampler2D tReflection;
uniform vec2 uResolution;
uniform float uReflectivity;
uniform float uBlur;
`;

const FRAGMENT_REFLECTION = /* glsl */ `
if (uReflectivity > 0.0) {
  vec2 reflectionUv = gl_FragCoord.xy / uResolution;
  vec3 reflected = vec3(0.0);
  float weights = 0.0;
  for (int i = -2; i <= 2; i++) {
    for (int j = -2; j <= 2; j++) {
      vec2 offset = vec2(float(i), float(j)) * uBlur / uResolution;
      float weight = 1.0 / (1.0 + float(i * i + j * j));
      reflected += texture2D(tReflection, reflectionUv + offset).rgb * weight;
      weights += weight;
    }
  }
  reflected /= weights;
  // Effet Fresnel : le reflet se renforce quand on regarde le sol en rasant.
  float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  float fresnel = 0.35 + 0.65 * pow(1.0 - facing, 3.0);
  gl_FragColor.rgb += reflected * uReflectivity * fresnel;
}
`;

/**
 * @param {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera,
 *           floor: THREE.Mesh, lights: THREE.Light[] }} options
 */
export function createFloorReflection({ renderer, scene, camera, floor, lights }) {
  const target = new THREE.WebGLRenderTarget(1, 1);
  const uniforms = {
    tReflection: { value: target.texture },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uReflectivity: { value: 0 },
    uBlur: { value: 1 },
  };

  floor.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = FRAGMENT_HEADER + shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      `${FRAGMENT_REFLECTION}\n#include <tonemapping_fragment>`,
    );
  };
  floor.material.customProgramCacheKey = () => 'epo-floor-reflection';

  function setSize(width, height) {
    uniforms.uResolution.value.set(width, height);
    target.setSize(Math.max(1, Math.round(width * RESOLUTION_SCALE)), Math.max(1, Math.round(height * RESOLUTION_SCALE)));
  }

  function setStrength(reflectivity, blur) {
    uniforms.uReflectivity.value = reflectivity;
    uniforms.uBlur.value = blur;
  }

  function flipLights() {
    for (const light of lights) light.position.y *= -1;
  }

  /**
   * Rend la pièce retournée dans la texture de reflet.
   * @param {THREE.Object3D} room groupe de la pièce (murs et mobilier)
   * @param {THREE.Object3D[]} reflectionOnly objets visibles seulement dans le reflet (plafond…)
   */
  function render(room, reflectionOnly) {
    if (uniforms.uReflectivity.value <= 0 || !room) return;
    floor.visible = false;
    room.scale.y = -1;
    for (const object of reflectionOnly) object.visible = true;
    flipLights();

    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    flipLights();
    for (const object of reflectionOnly) object.visible = false;
    room.scale.y = 1;
    floor.visible = true;
  }

  return { setSize, setStrength, render };
}
