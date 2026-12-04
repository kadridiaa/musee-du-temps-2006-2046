import * as THREE from 'three';
import disponibles from 'virtual:souvenirs-disponibles';
import { SOUVENIRS_CIEL } from '../../data/souvenirs.js';
import { facteurAutorise } from './zones.js';

const IMAGES = new Set(disponibles);
// Un souvenir réel ne s'affiche qu'avec sa vraie photo : jamais d'icône pour le réel.
const LISTE = SOUVENIRS_CIEL.filter((s) => !s.reel || IMAGES.has(s.fichier));
const TOUR = Math.PI * 2;
const alea = (min, max) => min + Math.random() * (max - min);
const OPACITE_BASE = 0.85;

// ───────────────────────── Images générées (souvenirs sans photo) ─────────────────────────

/** Pictogramme monochrome (emoji recoloré). */
function dessinerIcone(ctx, icone, x, y, taille, couleur) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(taille * 1.4);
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

/** Image de rêve générée : halo de couleur + pictogramme, sans texte (le masque flou fait le reste). */
function imageGeneree(s) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  const [centre, bord, icone] = s.reel ? ['#d9b98a', '#5a3d26', '#4a321c'] : ['#3fb6e0', '#0a1a3a', '#d8fbff'];
  const g = ctx.createRadialGradient(256, 192, 10, 256, 192, 300);
  g.addColorStop(0, centre);
  g.addColorStop(1, bord);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);
  // quelques rayons lumineux
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = s.reel ? '#fff3dc' : '#bff6ff';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(256, 192);
    const a = (i / 7) * TOUR + s.annee;
    ctx.arc(256, 192, 320, a, a + 0.18);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  dessinerIcone(ctx, s.icone, 256, 192, 170, icone);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ───────────────────────── Shader « souvenir de rêve » ─────────────────────────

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
  uniform float uGraine;
  uniform float uHolo;        // 1 = souvenir imaginé
  uniform float uGlitch;      // décalage RVB local
  uniform float uDissolution; // 0 = entier, > 1 = disparu
  uniform float uOpacite;
  uniform float uFlou;        // largeur du bord flou (grandit avec la distance)
  uniform float uNettete;     // 1 au survol : net et opaque
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * bruit(p); p = p * 2.03 + 17.0; a *= 0.5; }
    return v;
  }

  void main() {
    // Masque ovale au contour irrégulier qui ondule comme de la fumée.
    vec2 p = vUv * 2.0 - 1.0;
    float fumee = fbm(p * 2.2 + vec2(uTime * 0.05, uTime * 0.035) + uGraine) - 0.5;
    float d = length(p) + fumee * mix(0.35, 0.12, uNettete);
    float flou = mix(uFlou, 0.18, uNettete);
    float masque = 1.0 - smoothstep(1.0 - flou, 1.0, d);
    if (masque <= 0.001) discard;

    vec4 c = texture2D(uMap, vUv);
    if (uGlitch != 0.0) {
      c.r = texture2D(uMap, vUv + vec2(uGlitch, 0.0)).r;
      c.b = texture2D(uMap, vUv - vec2(uGlitch, 0.0)).b;
    }
    float gris = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    float teinte = 1.0 - uNettete * 0.5;
    float alpha = masque;
    if (uHolo > 0.5) {
      // Imaginé : bleu-cyan, lignes de balayage très légères, petit scintillement, plus transparent.
      c.rgb = mix(c.rgb, gris * vec3(0.55, 0.92, 1.2), 0.6 * teinte);
      c.rgb *= 0.94 + 0.06 * sin(vUv.y * 320.0 - uTime * 3.0);
      c.rgb *= 0.95 + 0.05 * sin(uTime * 11.0 + uGraine * 7.0);
      alpha *= mix(0.78, 1.0, uNettete);
    } else {
      // Réel : sépia chaud + grain de film.
      c.rgb = mix(c.rgb, gris * vec3(1.08, 0.93, 0.74), 0.45 * teinte);
      c.rgb += (hash(vUv * 900.0 + fract(uTime * 7.0)) - 0.5) * 0.07 * teinte;
    }
    // Vignettage doux vers l'intérieur.
    c.rgb *= mix(0.72, 1.0, 1.0 - smoothstep(0.25, 1.0, d));

    // Dissolution (souvenirs imaginés), à l'intérieur du masque flou.
    float n = bruit(vUv * 9.0) * 0.7 + bruit(vUv * 23.0) * 0.3;
    if (n < uDissolution - 0.02) discard;
    float bord = (1.0 - smoothstep(uDissolution - 0.02, uDissolution + 0.06, n)) * step(0.001, uDissolution);
    c.rgb = mix(c.rgb, vec3(1.0, 0.45, 0.1) * 1.6, bord);

    gl_FragColor = vec4(c.rgb, max(alpha, bord * masque) * uOpacite);
  }
`;

// ───────────────────────── Orbites et emplacements ─────────────────────────

// Quatre couches de profondeur, larges et lentes, centrées sur ou derrière le musée.
// rayon × rayon englobant, hauteur × hauteur du musée, recul × profondeur du musée,
// taille = facteur de taille des images de la couche (les proches sont plus grandes et plus nettes).
const ORBITES = [
  { rayon: 1.5, hauteur: 1.2, recul: 0.0, taille: 1.25, nettete: 0.5, inclinaison: new THREE.Euler(0.06, 0, 0.04), periode: 260, sens: 1 },
  { rayon: 2.0, hauteur: 1.9, recul: 0.8, taille: 1.0, nettete: 0.25, inclinaison: new THREE.Euler(-0.05, 0, -0.06), periode: 320, sens: -1 },
  { rayon: 2.6, hauteur: 2.6, recul: 1.6, taille: 0.85, nettete: 0.1, inclinaison: new THREE.Euler(0.08, 0, -0.03), periode: 400, sens: 1 },
  { rayon: 3.2, hauteur: 1.2, recul: 2.4, taille: 0.7, nettete: 0, inclinaison: new THREE.Euler(-0.04, 0, 0.05), periode: 480, sens: -1 },
];
// Écran étroit (téléphone) : orbites plus serrées pour rester dans le cadre.
const ORBITES_MOBILE = ORBITES.map((o) => ({ ...o, rayon: o.rayon * 0.6 }));
const DUREE_FONDU = 2.5;

/**
 * Souvenirs flottants « comme dans un rêve » : grandes images aux bords flous qui se fondent
 * dans le ciel. 9 emplacements (5 sur mobile) se partagent les 20 souvenirs à tour de rôle.
 * Ils ne passent jamais devant la façade, le titre, le bouton ni l'horloge (fondu à l'écran).
 */
export class Souvenirs {
  constructor({ rayon, taille, mobile, vitesse, effetsActifs }) {
    this.groupe = new THREE.Group();
    this.cartesGroupe = new THREE.Group();
    this.groupe.add(this.cartesGroupe);
    this.vitesse = vitesse;
    this.effetsActifs = effetsActifs;
    this.taille = taille;
    this.rayonMusee = rayon;
    this.largeur = rayon * 0.42; // plus grande dimension d'une image : ≈ 1/4 de l'écran au premier plan
    this.maxVisibles = mobile ? 8 : 16;
    this.survolee = null;
    /** Zones interdites : fonctions (camera) → rectangle écran {x0, y0, x1, y1} en NDC. */
    this.zonesInterdites = [];

    this.textures = LISTE.map((s) => this.#texture(s));
    this.file = LISTE.map((_, i) => i).sort(() => Math.random() - 0.5);

    const geometrie = new THREE.PlaneGeometry(1, 1); // partagée ; l'échelle donne le ratio
    // Plus d'emplacements que d'images visibles : chacun ne passe qu'une partie de son tour dans le ciel libre.
    const orbites = mobile ? ORBITES_MOBILE : ORBITES;
    const nbEmplacements = mobile ? 12 : 32;
    const parOrbite = Math.ceil(nbEmplacements / orbites.length);
    this.emplacements = [];
    for (let i = 0; i < nbEmplacements; i++) {
      const o = orbites[i % orbites.length];
      const uniforms = {
        uMap: { value: null },
        uTime: { value: 0 },
        uGraine: { value: Math.random() * 50 },
        uHolo: { value: 0 },
        uGlitch: { value: 0 },
        uDissolution: { value: 0 },
        uOpacite: { value: 0 },
        uFlou: { value: 0.5 },
        uNettete: { value: 0 },
      };
      const mesh = new THREE.Mesh(
        geometrie,
        new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      );
      mesh.visible = false;
      this.cartesGroupe.add(mesh);
      this.emplacements.push({
        mesh,
        uniforms,
        q: new THREE.Quaternion().setFromEuler(o.inclinaison),
        rayon: o.rayon * rayon,
        hauteur: o.hauteur * taille.y,
        recul: o.recul * taille.z,
        facteur: o.taille,
        netteteCouche: o.nettete,
        omega: (o.sens * TOUR) / o.periode,
        phase: (Math.floor(i / orbites.length) / parOrbite) * TOUR + (i % orbites.length) * 1.3,
        souvenir: null,
        presence: 0, // fondu d'apparition (rotation de la liste)
        autorise: 0, // fondu des zones interdites
        visibilite: 0,
        restant: alea(4, 26), // décalage initial pour que les relèves ne soient pas simultanées
        sortie: false,
        survol: 0,
      });
    }
    for (const e of this.emplacements) this.#prendreSuivant(e);

    this.#preparerFil();
    this.#creerEtiquette();
    this.prochainGlitch = alea(6, 12);
    this.prochainFil = alea(4, 8);
    this.glitch = null;
    this.fil = null;
  }

  /** Photo si elle existe dans public/assets/souvenirs/, sinon image générée. */
  #texture(s) {
    const entree = { texture: imageGeneree(s), ratio: 4 / 3 };
    if (s.reel && IMAGES.has(s.fichier)) {
      new THREE.TextureLoader().load(`/assets/souvenirs/${s.fichier}`, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        entree.texture.dispose();
        entree.texture = t;
        entree.ratio = t.image.width / t.image.height;
        for (const e of this.emplacements ?? []) if (e.souvenir === s) this.#appliquer(e);
      });
    }
    return entree;
  }

  #appliquer(e) {
    const { texture, ratio } = this.textures[LISTE.indexOf(e.souvenir)];
    e.uniforms.uMap.value = texture;
    e.uniforms.uHolo.value = e.souvenir.reel ? 0 : 1;
    // Garde le ratio de la photo ; la plus grande dimension vaut this.largeur.
    const largeur = this.largeur * e.facteur;
    e.l = ratio >= 1 ? largeur : largeur * ratio;
    e.h = ratio >= 1 ? largeur / ratio : largeur;
  }

  /** Rotation de la liste : l'emplacement prend le prochain souvenir et rend l'ancien. */
  #prendreSuivant(e) {
    if (e.souvenir) this.file.push(LISTE.indexOf(e.souvenir));
    e.souvenir = LISTE[this.file.shift()];
    e.uniforms.uDissolution.value = 0;
    e.uniforms.uGlitch.value = 0;
    e.sortie = false;
    if (e.restant <= 0) e.restant = alea(18, 30);
    this.#appliquer(e);
  }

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

  #positionOrbite(e, temps, cible) {
    const a = e.phase + e.omega * temps;
    cible.set(Math.cos(a) * e.rayon, 0, Math.sin(a) * e.rayon).applyQuaternion(e.q);
    cible.y += e.hauteur + Math.sin(temps * 0.5 + e.phase * 3) * 0.5;
    cible.z -= e.recul; // orbites centrées derrière le musée
    return cible;
  }

  /** Rectangle écran (NDC) occupé par une image, réduit à sa partie visible (masque ovale). */
  static rectangleEcran(position, l, h, camera, droite, haut) {
    const c = position.clone().project(camera);
    const bx = position.clone().addScaledVector(droite, l * 0.4).project(camera);
    const by = position.clone().addScaledVector(haut, h * 0.4).project(camera);
    const rx = Math.abs(bx.x - c.x);
    const ry = Math.abs(by.y - c.y);
    return { x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry, derriere: c.z > 1 };
  }

  update(dt, temps, camera) {
    const droite = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const haut = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const zones = this.zonesInterdites.map((f) => f(camera));
    const base = new THREE.Vector3();
    const versCamera = new THREE.Vector3();
    const distanceRef = camera.position.length();

    for (const e of this.emplacements) {
      // Rotation de la liste : fondu de sortie, changement de souvenir, fondu d'entrée.
      e.restant -= dt * this.vitesse;
      if (e.restant <= 0 && !e.sortie && e !== this.survolee && this.glitch?.e !== e) e.sortie = true;
      e.presence = THREE.MathUtils.clamp(e.presence + ((e.sortie ? -1 : 1) * dt) / DUREE_FONDU, 0, 1);
      if (e.sortie && e.presence === 0) this.#prendreSuivant(e);

      this.#positionOrbite(e, temps, base);

      // Zones interdites (façade, titre, bouton, horloge) + jamais côté façade dans le monde.
      const rect = Souvenirs.rectangleEcran(base, e.l, e.h, camera, droite, haut);
      const dansCadre = rect.x0 > -1.05 && rect.x1 < 1.05 && rect.y0 > -1.05 && rect.y1 < 1.05;
      // Peut passer devant ou derrière les nuages ; jamais derrière la caméra ni collé à elle.
      const proche = THREE.MathUtils.smoothstep(camera.position.distanceTo(base), this.rayonMusee * 0.8, this.rayonMusee * 1.4);
      let autorise = rect.derriere || !dansCadre ? 0 : proche;
      e.cible = autorise * facteurAutorise(rect, zones);
      e.base = e.base ?? new THREE.Vector3();
      e.base.copy(base);
    }

    // Au plus maxVisibles images à la fois : les moins bien placées attendent leur tour.
    const classement = [...this.emplacements].sort((a, b) => b.cible * b.presence - a.cible * a.presence);
    classement.forEach((e, rang) => {
      if (rang >= this.maxVisibles && e !== this.survolee) e.cible = 0;
    });

    for (const e of this.emplacements) {
      base.copy(e.base);
      // Lissage temporel : pas de clignotement au bord des zones.
      e.autorise = THREE.MathUtils.damp(e.autorise, e.cible, 5, dt);

      // Profondeur : les plus lointains sont plus transparents et plus flous.
      const dist = camera.position.distanceTo(base);
      const loin = THREE.MathUtils.smoothstep(dist, distanceRef * 0.9, distanceRef * 2.2);

      e.survol = THREE.MathUtils.damp(e.survol, e === this.survolee ? 1 : 0, 6, dt);
      e.visibilite = e.presence * e.autorise;

      // Au survol : l'image s'avance doucement vers la caméra, nette et opaque.
      versCamera.subVectors(camera.position, base).normalize();
      e.mesh.position.copy(base).addScaledVector(versCamera, e.survol * Math.min(dist * 0.15, this.rayonMusee * 0.4));
      e.mesh.quaternion.slerp(camera.quaternion, 1 - Math.exp(-dt * 3));
      e.mesh.scale.set(e.l, e.h, 1);
      e.mesh.visible = e.visibilite > 0.005;

      const u = e.uniforms;
      u.uTime.value = temps;
      u.uFlou.value = 0.5 + loin * 0.3 - e.netteteCouche * 0.15;
      u.uNettete.value = Math.max(e.survol, e.netteteCouche * 0.5);
      u.uOpacite.value = e.visibilite * THREE.MathUtils.lerp(OPACITE_BASE * (1 - loin * 0.45), 1, e.survol);
    }

    if (this.effetsActifs) this.#animerGlitch(dt);
    this.#animerFil(dt, camera);
    this.#placerEtiquette(camera);
  }

  // Glitch → dissolution → absence (3 s) → réapparition, sur un souvenir imaginé visible.
  #animerGlitch(dt) {
    const g = this.glitch;
    if (!g) {
      this.prochainGlitch -= dt;
      if (this.prochainGlitch > 0) return;
      const candidats = this.emplacements.filter((e) => !e.souvenir.reel && e.visibilite > 0.6 && e !== this.survolee);
      if (!candidats.length) return;
      this.glitch = { e: candidats[Math.floor(Math.random() * candidats.length)], phase: 'glitch', t: 0 };
      return;
    }
    const u = g.e.uniforms;
    g.t += dt;
    if (g.phase === 'glitch') {
      u.uGlitch.value = Math.random() < 0.5 ? 0.012 : -0.008;
      if (g.t > 0.4) {
        u.uGlitch.value = 0;
        Object.assign(g, { phase: 'dissolution', t: 0 });
      }
    } else if (g.phase === 'dissolution') {
      u.uDissolution.value = Math.min(1.1, (g.t / 1.4) * 1.1);
      if (g.t > 1.4) Object.assign(g, { phase: 'absent', t: 0 });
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

  // Fil lumineux cyan entre deux souvenirs visibles à l'écran (réseau de neurones).
  #animerFil(dt, camera) {
    if (!this.fil) {
      this.prochainFil -= dt;
      if (this.prochainFil > 0) return;
      const q = new THREE.Vector3();
      const visibles = this.emplacements.filter((e) => {
        if (e.visibilite < 0.8 || e.uniforms.uDissolution.value !== 0) return false;
        q.copy(e.mesh.position).project(camera);
        return Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.85;
      });
      if (visibles.length < 2) {
        this.prochainFil = 2;
        return;
      }
      const [a, b] = visibles.sort(() => Math.random() - 0.5);
      this.fil = { a, b, t: 0 };
      this.filLigne.visible = true;
    }
    const f = this.fil;
    f.t += dt;
    const p = this.filLigne.geometry.attributes.position;
    p.setXYZ(0, ...f.a.mesh.position);
    p.setXYZ(1, ...f.b.mesh.position);
    p.needsUpdate = true;
    this.filMateriau.opacity = 0.7 * Math.sin(Math.PI * Math.min(1, f.t / 2)) * Math.min(f.a.visibilite, f.b.visibilite);
    if (f.t >= 2) {
      this.fil = null;
      this.filLigne.visible = false;
      this.prochainFil = alea(5, 10);
    }
  }

  /** Étiquette HTML juste sous l'image survolée. */
  #placerEtiquette(camera) {
    const e = this.survolee;
    if (!e || e.survol < 0.3) {
      this.etiquette.classList.remove('visible');
      if (!e) this.etiquette.hidden = true;
      return;
    }
    const haut = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const p = e.mesh.position.clone().addScaledVector(haut, -e.h * 0.42).project(camera);
    this.etiquette.hidden = false;
    this.etiquette.classList.add('visible');
    this.etiquette.style.left = `${((p.x + 1) / 2) * innerWidth}px`;
    this.etiquette.style.top = `${((1 - p.y) / 2) * innerHeight}px`;
  }

  /** Survol au raycaster : renvoie true si une image visible est sous le pointeur. */
  survol(raycaster) {
    const touchables = this.emplacements.filter((e) => e.visibilite > 0.5 && e.uniforms.uDissolution.value < 0.3);
    const mesh = raycaster.intersectObjects(touchables.map((e) => e.mesh), false)[0]?.object;
    const e = touchables.find((x) => x.mesh === mesh) ?? null;
    if (e !== this.survolee) {
      this.survolee = e;
      if (e) this.etiquette.textContent = `${e.souvenir.annee} · ${e.souvenir.titre}`;
    }
    return e !== null;
  }

  /** Retire l'étiquette HTML de la page (scène libérée). */
  liberer() {
    this.etiquette.remove();
  }

  masquerEtiquette() {
    this.survolee = null;
    this.etiquette.hidden = true;
  }
}
