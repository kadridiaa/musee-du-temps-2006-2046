import * as THREE from 'three';

export const COULEUR_NUAGES = new THREE.Color('#3a4262');
const COULEUR_CLAIRE = new THREE.Color('#5a6382');
const REFLET_CHAUD = new THREE.Color('#8a6a5a');

const BRUIT_GLSL = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * bruit(p); p = p * 2.02 + 11.0; a *= 0.5; }
    return v;
  }
`;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Couche de la mer de nuages : plan horizontal, fbm qui dérive, bord circulaire fondu.
const fragmentMer = /* glsl */ `
  uniform float uTime;
  uniform float uGraine;
  uniform float uDensite;   // 0 = clairsemé, 1 = couche pleine
  uniform float uDessus;    // 1 = couche du dessus (reflet chaud)
  uniform float uEchelle;
  uniform vec3 uCouleur, uClaire, uReflet;
  varying vec2 vUv;
  ${BRUIT_GLSL}
  void main() {
    vec2 p = (vUv - 0.5) * uEchelle;
    vec2 derive = vec2(uTime * 0.012, uTime * 0.007);
    float n = fbm(p + derive + uGraine);
    float n2 = fbm(p * 2.3 - derive * 1.6 + uGraine * 2.0);
    float forme = n * 0.7 + n2 * 0.3;
    float alpha = smoothstep(0.62 - uDensite * 0.5, 0.82 - uDensite * 0.3, forme);
    // Bord circulaire très doux : la mer se perd dans le brouillard.
    float r = length(vUv - 0.5) * 2.0;
    alpha *= 1.0 - smoothstep(0.55, 1.0, r);
    vec3 c = mix(uCouleur, uClaire, smoothstep(0.4, 0.9, forme));
    // Léger reflet chaud sur le dessus, comme une lumière qui vient d'en dessous.
    c = mix(c, uReflet, uDessus * 0.18 * smoothstep(0.55, 0.95, n2));
    gl_FragColor = vec4(c, alpha);
  }
`;

// Nuage fin en hauteur : voile étiré, à moitié transparent.
const fragmentVoile = /* glsl */ `
  uniform float uTime;
  uniform float uGraine;
  uniform float uOpacite;
  uniform vec3 uCouleur;
  varying vec2 vUv;
  ${BRUIT_GLSL}
  void main() {
    vec2 p = vUv * vec2(6.0, 1.6) + vec2(uTime * 0.02 + uGraine, uGraine);
    float n = fbm(p);
    float alpha = smoothstep(0.45, 0.8, n);
    alpha *= smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
    alpha *= smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
    gl_FragColor = vec4(uCouleur, alpha * uOpacite);
  }
`;

/**
 * Mer de nuages sous le musée (plusieurs plans superposés) + quelques voiles fins en hauteur.
 * `yHaut` = hauteur du dessus de la mer ; `rayon` = rayon de référence de la scène.
 */
export function creerNuages({ yHaut, rayon, couches, voiles, hauteurVoiles, reculVoiles }) {
  const groupe = new THREE.Group();
  const materiaux = [];

  const geoMer = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < couches; i++) {
    const k = couches === 1 ? 0 : i / (couches - 1); // 0 = dessus, 1 = fond
    const uniforms = {
      uTime: { value: 0 },
      uGraine: { value: i * 13.7 },
      uDensite: { value: THREE.MathUtils.lerp(0.35, 1.0, k) },
      uDessus: { value: i === 0 ? 1 : i === 1 ? 0.5 : 0 },
      uEchelle: { value: 7 + i * 1.5 },
      uCouleur: { value: COULEUR_NUAGES.clone().multiplyScalar(THREE.MathUtils.lerp(1, 0.75, k)) },
      uClaire: { value: COULEUR_CLAIRE.clone().multiplyScalar(THREE.MathUtils.lerp(1, 0.8, k)) },
      uReflet: { value: REFLET_CHAUD },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: fragmentMer, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const plan = new THREE.Mesh(geoMer, mat);
    plan.rotation.x = -Math.PI / 2;
    plan.scale.setScalar(rayon * (9 + i));
    plan.position.y = yHaut - k * rayon * 0.9;
    plan.renderOrder = -2 - i; // du fond vers le dessus
    groupe.add(plan);
    materiaux.push(mat);
  }

  // Voiles fins en hauteur, derrière le musée, qui glissent lentement.
  const geoVoile = new THREE.PlaneGeometry(1, 1);
  const voilesListe = [];
  for (let i = 0; i < voiles; i++) {
    const uniforms = {
      uTime: { value: 0 },
      uGraine: { value: 50 + i * 7.3 },
      uOpacite: { value: 0.32 + (i % 3) * 0.06 },
      uCouleur: { value: COULEUR_CLAIRE.clone().multiplyScalar(0.9) },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: fragmentVoile, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const voile = new THREE.Mesh(geoVoile, mat);
    voile.scale.set(rayon * (3.5 + (i % 2)), rayon * 0.7, 1);
    voile.position.set((i / Math.max(1, voiles - 1) - 0.5) * rayon * 6, hauteurVoiles * (0.85 + (i % 3) * 0.25), -reculVoiles - (i % 2) * rayon * 1.5);
    voile.userData.vitesse = rayon * (0.04 + (i % 3) * 0.015) * (i % 2 ? -1 : 1);
    groupe.add(voile);
    materiaux.push(mat);
    voilesListe.push(voile);
  }

  const portee = rayon * 4;
  return {
    groupe,
    update(dt, temps, camera) {
      for (const m of materiaux) m.uniforms.uTime.value = temps;
      for (const v of voilesListe) {
        v.position.x += v.userData.vitesse * dt;
        if (v.position.x > portee) v.position.x = -portee;
        if (v.position.x < -portee) v.position.x = portee;
        v.quaternion.copy(camera.quaternion); // toujours de face
      }
    },
  };
}
