import * as THREE from 'three';

const vertexShader = /* glsl */ `
  attribute float aGraine;
  attribute float aVitesse;
  uniform float uTime;
  uniform float uHauteur;
  uniform float uTaille;    // taille en unités de scène
  uniform float uEchelle;   // pixels par unité à distance 1 (dépend de la fenêtre)
  varying float vH;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float h = mod(p.y + uTime * aVitesse, uHauteur);
    p.y = h;
    p.x += sin(uTime * 0.3 + aGraine * 6.28) * 0.4;
    p.z += cos(uTime * 0.25 + aGraine * 4.0) * 0.4;
    vH = h / uHauteur;
    vAlpha = smoothstep(0.0, 0.08, vH) * (1.0 - smoothstep(0.55, 1.0, vH)); // fade-out en haut
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float pulse = 0.7 + 0.3 * sin(uTime * 2.0 + aGraine * 20.0);
    gl_PointSize = uTaille * pulse * uEchelle / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uOr;
  uniform vec3 uCyan;
  varying float vH;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 couleur = mix(uOr, uCyan, smoothstep(0.15, 0.85, vH));
    gl_FragColor = vec4(couleur * 1.3, a * a * vAlpha * 0.8);
  }
`;

/** Particules qui montent lentement du sol : dorées en bas, cyan en haut. */
export function creerParticules({ nombre, rayon, hauteur, taille = 0.18 }) {
  const positions = new Float32Array(nombre * 3);
  const graines = new Float32Array(nombre);
  const vitesses = new Float32Array(nombre);
  for (let i = 0; i < nombre; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = rayon * Math.sqrt(Math.random());
    positions.set([Math.cos(a) * r, Math.random() * hauteur, Math.sin(a) * r], i * 3);
    graines[i] = Math.random();
    vitesses[i] = hauteur / (25 + Math.random() * 30); // 25 à 55 s pour monter
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aGraine', new THREE.BufferAttribute(graines, 1));
  geo.setAttribute('aVitesse', new THREE.BufferAttribute(vitesses, 1));

  const uniforms = {
    uTime: { value: 0 },
    uHauteur: { value: hauteur },
    uTaille: { value: taille },
    uEchelle: { value: 1 },
    uOr: { value: new THREE.Color('#ffc861') },
    uCyan: { value: new THREE.Color('#5fe8ff') },
  };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;

  return {
    points,
    update(temps) {
      uniforms.uTime.value = temps;
    },
    /** À appeler au redimensionnement : la taille à l'écran dépend de la hauteur de fenêtre et du FOV. */
    adapter(camera, hauteurPixels) {
      uniforms.uEchelle.value = hauteurPixels / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    },
  };
}
