import * as THREE from 'three';
import disponibles from 'virtual:souvenirs-disponibles';
import { SOUVENIRS, selectionMobile } from '../../data/souvenirs.js';

const IMAGES = new Set(disponibles);
const L = 400; // texture de carte : 400 × 480 (≤ 512 px)
const H = 480;
const TOUR = Math.PI * 2;

// ───────────────────────── Textures des cartes (canvas) ─────────────────────────

function ecrireTexte(ctx, texte, x, y, largeurMax, hauteurLigne, lignesMax) {
  const mots = texte.split(' ');
  const lignes = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeurMax && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  lignes.push(ligne);
  if (lignes.length > lignesMax) {
    lignes.length = lignesMax;
    lignes[lignesMax - 1] += '…';
  }
  lignes.forEach((l, i) => ctx.fillText(l, x, y + i * hauteurLigne, largeurMax));
}

/** Pictogramme monochrome (emoji recoloré) pour les cartes générées. */
function dessinerIcone(ctx, icone, x, y, taille, couleur) {
  const c = document.createElement('canvas');
  c.width = c.height = taille * 1.4;
  const g = c.getContext('2d');
  g.font = `${taille}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(icone, c.width / 2, c.height / 2);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = couleur;
  g.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(c, x - c.width / 2, y - c.height / 2);
}

const ZONE_PHOTO = { x: 24, y: 24, l: L - 48, h: 318 };

/** Polaroid papier crème, photo légèrement sépia (ou pictogramme si l'image manque). */
function carteReelle(s, image) {
  const c = document.createElement('canvas');
  c.width = L;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3ead6';
  ctx.fillRect(0, 0, L, H);
  const { x, y, l, h } = ZONE_PHOTO;
  if (image) {
    // recadrage « cover » dans la zone photo
    const k = Math.max(l / image.width, h / image.height);
    const sl = l / k;
    const sh = h / k;
    ctx.filter = 'sepia(0.35) contrast(1.05) saturate(0.9)';
    ctx.drawImage(image, (image.width - sl) / 2, (image.height - sh) / 2, sl, sh, x, y, l, h);
    ctx.filter = 'none';
  } else {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#d9c7a3');
    g.addColorStop(1, '#b89c72');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, l, h);
    dessinerIcone(ctx, s.icone, L / 2, y + h / 2, 120, '#6b4f2e');
  }
  ctx.strokeStyle = 'rgba(60,40,20,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, l, h);
  ctx.fillStyle = '#3b2a1a';
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 46px Georgia, serif';
  ctx.fillText(String(s.annee), L / 2, 398);
  ctx.font = '19px Georgia, serif';
  ecrireTexte(ctx, s.titre, L / 2, 430, L - 50, 22, 2);
  return c;
}

/** Carte holographique cyan : fond sombre translucide, grille, pictogramme, année. */
function carteImaginee(s) {
  const c = document.createElement('canvas');
  c.width = L;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(8, 28, 48, 0.72)';
  ctx.fillRect(0, 0, L, H);
  const { x, y, l, h } = ZONE_PHOTO;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(40, 200, 255, 0.28)');
  g.addColorStop(1, 'rgba(120, 80, 255, 0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, l, h);
  ctx.strokeStyle = 'rgba(120, 230, 255, 0.18)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (l * i) / 8, y);
    ctx.lineTo(x + (l * i) / 8, y + h);
    ctx.moveTo(x, y + (h * i) / 8);
    ctx.lineTo(x + l, y + (h * i) / 8);
    ctx.stroke();
  }
  dessinerIcone(ctx, s.icone, L / 2, y + h / 2, 130, '#8ff1ff');
  ctx.strokeStyle = '#5fe8ff';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, L - 10, H - 10);
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, l, h);
  ctx.fillStyle = '#bff6ff';
  ctx.textAlign = 'center';
  ctx.font = '600 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(s.annee), L / 2, 398);
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ecrireTexte(ctx, s.titre, L / 2, 430, L - 50, 22, 2);
  return c;
}

function versTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ───────────────────────── Shader des cartes ─────────────────────────

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uHolo;       // 1 = carte imaginée (hologramme)
  uniform float uGlitch;     // décalage RVB local
  uniform float uDissolution; // 0 = entière, > 1 = disparue
  uniform float uOpacite;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (uGlitch > 0.0) {
      c.r = texture2D(uMap, vUv + vec2(uGlitch, 0.0)).r;
      c.b = texture2D(uMap, vUv - vec2(uGlitch, 0.0)).b;
    }
    if (uHolo > 0.5) {
      float lignes = 0.82 + 0.18 * sin(vUv.y * 260.0 - uTime * 4.0);      // lignes de balayage
      float bande = smoothstep(0.06, 0.0, abs(fract(vUv.y - uTime * 0.12) - 0.5)); // bande qui défile
      c.rgb = c.rgb * lignes + vec3(0.25, 0.85, 1.0) * bande * 0.35;
      c.a *= 0.85;
    }
    // Dissolution : bruit + bord orange incandescent.
    float n = bruit(vUv * 9.0) * 0.7 + bruit(vUv * 23.0) * 0.3;
    if (n < uDissolution - 0.02) discard;
    float bord = (1.0 - smoothstep(uDissolution - 0.02, uDissolution + 0.06, n)) * step(0.001, uDissolution);
    c.rgb = mix(c.rgb, vec3(1.0, 0.45, 0.1) * 1.6, bord);
    c.a = max(c.a, bord) * uOpacite;
    gl_FragColor = c;
  }
`;

// ───────────────────────── Orbites ─────────────────────────

// rayon et hauteur relatifs au rayon englobant / à la hauteur du musée ; période en secondes.
const ORBITES = [
  { rayon: 1.2, hauteur: 0.9, inclinaison: new THREE.Euler(0.2, 0, 0.12), periode: 80, sens: 1 },
  { rayon: 1.55, hauteur: 1.6, inclinaison: new THREE.Euler(-0.16, 0, -0.2), periode: 105, sens: -1 },
  { rayon: 1.95, hauteur: 2.4, inclinaison: new THREE.Euler(0.28, 0, -0.08), periode: 130, sens: 1 },
];

const alea = (min, max) => min + Math.random() * (max - min);

/**
 * Souvenirs flottants : cartes polaroid (réel) ou hologrammes (imaginé) qui tournent
 * sur 3 orbites inclinées autour et derrière le musée, sans jamais passer devant la façade.
 */
export class Souvenirs {
  constructor({ rayon, taille, mobile, vitesse, effetsActifs }) {
    this.groupe = new THREE.Group();
    this.cartesGroupe = new THREE.Group();
    this.groupe.add(this.cartesGroupe);
    this.vitesse = vitesse;
    this.effetsActifs = effetsActifs;
    this.taille = taille;
    // Les cartes s'effacent quand elles passent devant la façade (z > 0, côté caméra).
    this.zFadeDebut = -taille.z * 0.08;
    this.zFadeFin = taille.z * 0.28;
    this.survolee = null;
    /** Zones à ne jamais masquer à l'écran (ex. l'horloge) : { centre: Vector3, rayon }. */
    this.zonesExclues = [];

    const geometrie = new THREE.PlaneGeometry(1, H / L); // partagée par toutes les cartes
    const liste = mobile ? selectionMobile(SOUVENIRS) : SOUVENIRS;
    const parOrbite = ORBITES.map(() => []);
    liste.forEach((s, i) => parOrbite[i % ORBITES.length].push(s));

    this.cartes = [];
    parOrbite.forEach((souvenirs, o) => {
      const orbite = ORBITES[o];
      const q = new THREE.Quaternion().setFromEuler(orbite.inclinaison);
      souvenirs.forEach((s, k) => {
        const uniforms = {
          uMap: { value: null },
          uTime: { value: 0 },
          uHolo: { value: s.reel ? 0 : 1 },
          uGlitch: { value: 0 },
          uDissolution: { value: 0 },
          uOpacite: { value: 1 },
        };
        const mesh = new THREE.Mesh(
          geometrie,
          new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
        );
        const echelle = rayon * 0.13;
        mesh.scale.setScalar(echelle);
        mesh.userData.carte = true;
        this.cartesGroupe.add(mesh);
        const carte = {
          s, mesh, uniforms, q,
          rayon: orbite.rayon * rayon,
          hauteur: orbite.hauteur * taille.y,
          omega: (orbite.sens * TOUR) / orbite.periode,
          phase: (k / souvenirs.length) * TOUR + o * 0.9,
          echelle,
          zoom: 1,
          visibilite: 1,
        };
        this.#chargerTexture(carte);
        this.cartes.push(carte);
      });
    });

    this.#preparerFil();
    this.#creerEtiquette();
    this.prochainGlitch = alea(6, 12);
    this.prochainFil = alea(3, 6);
    this.glitch = null;
    this.fil = null;
  }

  #chargerTexture(carte) {
    const { s, uniforms } = carte;
    if (!s.reel) {
      uniforms.uMap.value = versTexture(carteImaginee(s));
      return;
    }
    uniforms.uMap.value = versTexture(carteReelle(s, null));
    if (!IMAGES.has(s.fichier)) return; // image à fournir : carte générée
    const img = new Image();
    img.onload = () => {
      uniforms.uMap.value.dispose();
      uniforms.uMap.value = versTexture(carteReelle(s, img));
    };
    img.src = `/assets/souvenirs/${s.fichier}`;
  }

  // Fil lumineux cyan entre deux souvenirs (réseau de neurones).
  #preparerFil() {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.filMateriau = new THREE.LineBasicMaterial({
      color: new THREE.Color(0.4, 1.8, 2.4),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.filLigne = new THREE.Line(geo, this.filMateriau);
    this.filLigne.frustumCulled = false;
    this.filLigne.visible = false;
    this.groupe.add(this.filLigne);
  }

  #creerEtiquette() {
    const e = document.createElement('div');
    e.className = 'etiquette-souvenir';
    e.setAttribute('aria-hidden', 'true');
    e.hidden = true;
    document.body.append(e);
    this.etiquette = e;
  }

  /** Éléments qui brillent (bloom). */
  get lumineux() {
    return [this.filLigne];
  }

  #position(carte, temps, cible) {
    const a = carte.phase + carte.omega * temps;
    cible.set(Math.cos(a) * carte.rayon, 0, Math.sin(a) * carte.rayon).applyQuaternion(carte.q);
    cible.y += carte.hauteur + Math.sin(temps * 0.7 + carte.phase * 3) * 0.35;
    cible.z -= this.taille.z * 0.15; // orbites décalées vers l'arrière
    return cible;
  }

  update(dt, temps, camera) {
    const lissage = 1 - Math.exp(-dt * 4);
    const zones = this.#projeterZones(camera);
    const ndc = new THREE.Vector3();
    const cible = new THREE.Quaternion();
    const balancement = new THREE.Quaternion();
    const euler = new THREE.Euler();

    for (const c of this.cartes) {
      this.#position(c, temps, c.mesh.position);
      // Jamais devant la façade : fondu quand la carte passe côté caméra.
      c.visibilite = 1 - THREE.MathUtils.smoothstep(c.mesh.position.z, this.zFadeDebut, this.zFadeFin);
      // … ni devant l'horloge : fondu quand la carte la recouvre à l'écran.
      ndc.copy(c.mesh.position).project(camera);
      for (const z of zones) {
        const d = Math.hypot((ndc.x - z.x) * camera.aspect, ndc.y - z.y);
        c.visibilite *= THREE.MathUtils.smoothstep(d, z.r, z.r * 1.3);
      }
      c.mesh.visible = c.visibilite > 0.01;
      c.uniforms.uOpacite.value = c.visibilite;
      c.uniforms.uTime.value = temps;

      // Billboard doux : face à la caméra, avec un léger balancement (sauf au survol).
      const survol = c === this.survolee;
      euler.set(0, survol ? 0 : Math.sin(temps * 0.5 + c.phase) * 0.3, survol ? 0 : Math.sin(temps * 0.4 + c.phase * 2) * 0.06);
      cible.copy(camera.quaternion).multiply(balancement.setFromEuler(euler));
      c.mesh.quaternion.slerp(cible, survol ? 1 - Math.exp(-dt * 10) : lissage);
      c.zoom = THREE.MathUtils.damp(c.zoom, survol ? 1.4 : 1, 10, dt);
      c.mesh.scale.setScalar(c.echelle * c.zoom);
    }

    if (this.effetsActifs) this.#animerGlitch(dt);
    this.#animerFil(dt, camera);
    this.#placerEtiquette(camera);
  }

  /** Centre et rayon des zones exclues, en coordonnées écran (x corrigé du format). */
  #projeterZones(camera) {
    const droite = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    return this.zonesExclues.map(({ centre, rayon }) => {
      const c = centre.clone().project(camera);
      const bord = centre.clone().addScaledVector(droite, rayon).project(camera);
      return { x: c.x, y: c.y, r: Math.hypot((bord.x - c.x) * camera.aspect, bord.y - c.y) };
    });
  }

  // Glitch → dissolution → absence (3 s) → réapparition, sur un souvenir imaginé.
  #animerGlitch(dt) {
    const g = this.glitch;
    if (!g) {
      this.prochainGlitch -= dt;
      if (this.prochainGlitch > 0) return;
      const candidates = this.cartes.filter((c) => !c.s.reel && c.visibilite > 0.6 && c !== this.survolee);
      if (!candidates.length) return;
      this.glitch = { carte: candidates[Math.floor(Math.random() * candidates.length)], phase: 'glitch', t: 0 };
      return;
    }
    const u = g.carte.uniforms;
    g.t += dt;
    if (g.phase === 'glitch') {
      u.uGlitch.value = Math.random() < 0.5 ? 0.015 : -0.01;
      if (g.t > 0.4) {
        u.uGlitch.value = 0;
        Object.assign(g, { phase: 'dissolution', t: 0 });
      }
    } else if (g.phase === 'dissolution') {
      u.uDissolution.value = Math.min(1.1, (g.t / 1.2) * 1.1);
      if (g.t > 1.2) Object.assign(g, { phase: 'absent', t: 0 });
    } else if (g.phase === 'absent') {
      if (g.t > 3) Object.assign(g, { phase: 'retour', t: 0 });
    } else {
      u.uDissolution.value = Math.max(0, 1.1 - g.t * 1.1);
      if (g.t > 1) {
        u.uDissolution.value = 0;
        this.glitch = null;
        this.prochainGlitch = alea(6, 12);
      }
    }
  }

  #animerFil(dt, camera) {
    if (!this.fil) {
      this.prochainFil -= dt;
      if (this.prochainFil > 0) return;
      // Seulement entre cartes visibles à l'écran (sinon on ne voit qu'un trait qui sort du cadre).
      const q = new THREE.Vector3();
      const visibles = this.cartes.filter((c) => {
        if (c.visibilite < 0.8 || c.uniforms.uDissolution.value !== 0) return false;
        q.copy(c.mesh.position).project(camera);
        return Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.85;
      });
      if (visibles.length < 2) return;
      const a = visibles[Math.floor(Math.random() * visibles.length)];
      const b = visibles
        .filter((c) => c !== a)
        .sort((x, y) => x.mesh.position.distanceTo(a.mesh.position) - y.mesh.position.distanceTo(a.mesh.position))[0];
      this.fil = { a, b, t: 0 };
      this.filLigne.visible = true;
    }
    const f = this.fil;
    f.t += dt;
    const p = this.filLigne.geometry.attributes.position;
    p.setXYZ(0, ...f.a.mesh.position);
    p.setXYZ(1, ...f.b.mesh.position);
    p.needsUpdate = true;
    this.filMateriau.opacity = Math.sin(Math.PI * Math.min(1, f.t / 2)) * Math.min(f.a.visibilite, f.b.visibilite);
    if (f.t >= 2) {
      this.fil = null;
      this.filLigne.visible = false;
      this.prochainFil = alea(4, 8);
    }
  }

  #placerEtiquette(camera) {
    const c = this.survolee;
    if (!c) {
      this.etiquette.hidden = true;
      return;
    }
    const p = c.mesh.position.clone();
    p.y += (c.echelle * c.zoom * H) / L / 2;
    p.project(camera);
    this.etiquette.hidden = false;
    this.etiquette.style.left = `${((p.x + 1) / 2) * innerWidth}px`;
    this.etiquette.style.top = `${((1 - p.y) / 2) * innerHeight}px`;
  }

  /** Survol au raycaster : renvoie true si une carte est sous le pointeur. */
  survol(raycaster) {
    const touchables = this.cartes.filter((c) => c.visibilite > 0.4 && c.uniforms.uDissolution.value < 0.3).map((c) => c.mesh);
    const mesh = raycaster.intersectObjects(touchables, false)[0]?.object;
    const carte = this.cartes.find((c) => c.mesh === mesh) ?? null;
    if (carte !== this.survolee) {
      this.survolee = carte;
      if (carte) this.etiquette.textContent = `${carte.s.annee} · ${carte.s.titre}`;
    }
    return carte !== null;
  }

  masquerEtiquette() {
    this.survolee = null;
    this.etiquette.hidden = true;
  }
}
