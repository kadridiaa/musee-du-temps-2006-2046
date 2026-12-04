import * as THREE from 'three';

// Ciel sombre et calme : bleu nuit en haut, violet foncé au milieu,
// un simple lisere ambre sombre derrière le parvis.
export const COULEURS_CIEL = {
  bas: new THREE.Color('#1a1428'),
  horizon: new THREE.Color('#7a4a3a'),
  milieu: new THREE.Color('#2a1f4a'),
  haut: new THREE.Color('#070a1f'),
};
/** Couleur du ciel derrière le bord du parvis : sert aussi au brouillard. */
export const COULEUR_BROUILLARD = COULEURS_CIEL.bas.clone().lerp(COULEURS_CIEL.horizon, 0.35);

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w; // toujours au fond
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uSaut;      // petit saut des étoiles pendant un glitch
  uniform float uBloom;    // 1 = passe de bloom : seules les étoiles s'affichent
  uniform vec3 uBas, uHorizon, uMilieu, uHaut;
  uniform float uVueY;      // composante verticale de la direction de visée
  uniform float uDemiFov;   // sin(demi-champ vertical)
  varying vec3 vDir;

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float bruit(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * bruit(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  // y = -1 en bas de l'écran, +1 en haut : passé (ambre) en bas, futur (nuit) en haut.
  // y = -1 en bas de l'écran, +1 en haut. Nuit calme, avec un simple lisere ambre
  // sombre derrière le parvis (vers y = -0.35).
  vec3 degrade(float y) {
    vec3 c = mix(uBas, uMilieu, smoothstep(-1.0, 0.1, y));
    c = mix(c, uHaut, smoothstep(0.05, 0.85, y));
    float lisere = exp(-pow((y + 0.35) / 0.13, 2.0));
    return mix(c, uHorizon, lisere * 0.75);
  }

  float etoiles(vec3 d) {
    vec3 p = d * 180.0 + vec3(uSaut, 0.0);
    vec3 cellule = floor(p);
    float h = hash13(cellule);
    if (h < 0.988) return 0.0; // 3 fois moins d'étoiles
    vec3 decalage = vec3(hash13(cellule + 1.7), hash13(cellule + 3.1), hash13(cellule + 5.3)) - 0.5;
    float dist = length(fract(p) - 0.5 - decalage * 0.6);
    float eclat = smoothstep(0.12, 0.0, dist); // plus petites
    float scintille = 0.8 + 0.2 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
    return eclat * scintille * (0.5 + (h - 0.988) / 0.012);
  }

  void main() {
    vec3 d = normalize(vDir);
    // Hauteur relative à la vue : le dégradé reste cadré quelle que soit l'inclinaison de la caméra.
    float y = clamp((d.y - uVueY) / uDemiFov, -1.5, 1.5);
    float masque = smoothstep(0.0, 0.4, y); // étoiles seulement dans la moitié haute
    vec3 lumiereEtoiles = vec3(1.0, 0.95, 0.85) * etoiles(d) * masque * 1.6;
    if (uBloom > 0.5) {
      gl_FragColor = vec4(lumiereEtoiles, 1.0);
      return;
    }
    vec3 c = degrade(y);
    // Nuages très légers qui dérivent dans la partie basse.
    float n = fbm(d * 3.0 + vec3(uTime * 0.004, 0.0, uTime * 0.002));
    float bande = smoothstep(-0.9, -0.5, y) * (1.0 - smoothstep(-0.2, 0.15, y));
    c = mix(c, vec3(0.45, 0.36, 0.5), smoothstep(0.5, 0.8, n) * bande * 0.25);
    gl_FragColor = vec4(c + lumiereEtoiles, 1.0);
  }
`;

/** Grande sphère de ciel animée (dégradé, étoiles qui scintillent, nuages). */
export function creerCiel({ rayon = 300 } = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uSaut: { value: new THREE.Vector2() },
    uBloom: { value: 0 },
    uBas: { value: COULEURS_CIEL.bas },
    uHorizon: { value: COULEURS_CIEL.horizon },
    uMilieu: { value: COULEURS_CIEL.milieu },
    uHaut: { value: COULEURS_CIEL.haut },
    uVueY: { value: 0 },
    uDemiFov: { value: 0.35 },
  };
  const visee = new THREE.Vector3();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(rayon, 48, 32),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false }),
  );
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  return {
    mesh,
    update(temps, camera) {
      uniforms.uTime.value = temps;
      uniforms.uVueY.value = camera.getWorldDirection(visee).y;
      uniforms.uDemiFov.value = Math.sin(THREE.MathUtils.degToRad(camera.fov / 2));
    },
    /** Saut des étoiles pendant un glitch (null = retour à la normale). */
    sauter(actif) {
      if (actif) uniforms.uSaut.value.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      else uniforms.uSaut.value.set(0, 0);
    },
    passeBloom(actif) {
      uniforms.uBloom.value = actif ? 1 : 0;
    },
  };
}
