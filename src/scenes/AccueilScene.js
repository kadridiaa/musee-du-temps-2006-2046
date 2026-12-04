import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { creerHorloge, URL_HORLOGE } from './objets/horloge.js';
import { creerMain, URL_MAIN } from './objets/main.js';
import { creerCiel } from './fond/ciel.js';
import { creerAstrolabe } from './fond/astrolabe.js';
import { creerParticules } from './fond/particules.js';
import { creerEffets } from './fond/effets.js';
import { Souvenirs } from './fond/Souvenirs.js';
import { creerComete } from './fond/comete.js';
import { creerCalendrier } from './fond/calendrier.js';
import { creerNuages, COULEUR_NUAGES } from './fond/nuages.js';
import { zoneBoite, zoneDisque, zoneDom } from './fond/zones.js';

const URL_MUSEE = '/assets/models/musee/musee.glb';
const URL_HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';

/** Rotation (autour de Y) qui tourne la façade principale (escalier, lions) vers +Z, donc vers la caméra. */
const ROTATION_FACADE = 0;
/** Plus grande dimension au sol du musée, en unités de scène. */
const TAILLE_MUSEE = 20;
/** Cadrage de face : élévation de la caméra et largeur du musée à l'écran (fraction). */
export const CADRAGE = { elevation: 8, largeurMusee: 0.55 };
const DUREE_ENTREE = 1.4;
/** Respiration de la main : une période toutes les ~6 s. */
const PERIODE_RESPIRATION = 6;

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function fondDegrade() {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0d1226');
  g.addColorStop(1, '#4a5070');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Centre le modèle en (0, 0, 0), le pose sur y = 0 et le met à l'échelle. */
function normaliser(objet) {
  objet.rotation.y = ROTATION_FACADE;
  objet.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(objet);
  const taille = boite.getSize(new THREE.Vector3());
  objet.scale.setScalar(TAILLE_MUSEE / Math.max(taille.x, taille.z));
  objet.updateMatrixWorld(true);
  boite.setFromObject(objet);
  const centre = boite.getCenter(new THREE.Vector3());
  objet.position.set(-centre.x, -boite.min.y, -centre.z);
  objet.updateMatrixWorld(true);
  return boite.setFromObject(objet);
}

export class AccueilScene {
  nom = 'accueil';

  /** Charge les assets puis construit la scène. */
  static async creer(ctx) {
    const { ressources } = ctx;
    const [gltfMusee, gltfHorloge, gltfMain, ciel] = await Promise.all([
      ressources.glb(URL_MUSEE),
      ressources.glb(URL_HORLOGE),
      ressources.glb(URL_MAIN),
      ressources.hdri(URL_HDRI).catch((e) => {
        console.warn('HDRI indisponible, fond dégradé utilisé.', e);
        return null;
      }),
    ]);
    return new AccueilScene(ctx, { gltfMusee, gltfHorloge, gltfMain, ciel });
  }

  constructor(ctx, { gltfMusee, gltfHorloge, gltfMain, ciel }) {
    this.ctx = ctx;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 600);
    this.cible = new THREE.Vector3();
    this.entree = null;
    this.temps = 0;
    this.cadrage = { ...CADRAGE };
    // Mouvement réduit : toutes les animations du fond 4 fois plus lentes, pas de glitch.
    this.vitesse = ctx.reduireMouvement ? 0.25 : 1;
    this.mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;

    this.#construireEnvironnement(ciel);
    this.#construireMainEtMusee(gltfMusee.scene, gltfMain);
    this.#construireLumieres();
    this.#construireHorloge(gltfHorloge);
    this.#construireFond();
    this.#construireControles(ctx.renderer.domElement);
    this.cadrer();
    this.redimensionner();
  }

  /** L'HDRI ne sert plus de fond, seulement de reflets PBR très atténués (ciel couvert). */
  #construireEnvironnement(ciel) {
    this.scene.environment = this.ctx.ressources.environnement(ciel ?? fondDegrade());
    this.scene.environmentIntensity = 0.35;
  }

  /** Le musée posé sur la paume de la main : un seul groupe qui « respire ». */
  #construireMainEtMusee(modeleMusee, gltfMain) {
    modeleMusee.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    this.boite = normaliser(modeleMusee); // boîte du musée dans le repère du groupe
    this.taille = this.boite.getSize(new THREE.Vector3());
    this.sphere = this.boite.getBoundingSphere(new THREE.Sphere());
    this.musee = modeleMusee;

    this.main = creerMain(gltfMain, this.boite);

    this.mainEtMusee = new THREE.Group();
    this.mainEtMusee.name = 'mainEtMusee';
    this.mainEtMusee.add(this.musee, this.main.groupe);
    this.scene.add(this.mainEtMusee);
    this.boiteMonde = this.boite.clone();

    // Dessus de la mer de nuages au niveau du poignet : l'avant-bras s'y fond.
    this.yNuages = this.main.poignet().y + this.taille.y * 0.1;
  }

  #construireLumieres() {
    const r = this.sphere.radius;
    // Lumière principale froide et douce (lune, ciel couvert), qui porte les ombres.
    const lune = new THREE.DirectionalLight(0xc4cfee, 1.5);
    lune.position.set(r * 0.7, r * 1.6, r * 1.0);
    lune.castShadow = true;
    lune.shadow.mapSize.set(2048, 2048);
    Object.assign(lune.shadow.camera, { left: -r * 1.6, right: r * 1.6, top: r * 1.6, bottom: -r * 1.6, near: r * 0.5, far: r * 5 });
    lune.shadow.bias = -0.0005;
    lune.shadow.normalBias = 0.03;
    this.scene.add(lune);
    // Petite lumière chaude par en dessous : volume de la main, reflet des nuages.
    const dessous = new THREE.DirectionalLight(0xffb27a, 0.55);
    dessous.position.set(-r * 0.3, -r * 1.2, r * 0.8);
    this.scene.add(dessous);
    // Ciel couvert : lumière d'ambiance froide.
    this.scene.add(new THREE.HemisphereLight(0x8a96c0, 0x3a3540, 0.6));
  }

  #construireHorloge(gltf) {
    // Horloge juste derrière et au-dessus du toit (≈ 25 % de la largeur du musée), aiguilles à l'envers.
    this.diametreHorloge = this.taille.x * 0.25;
    this.horloge = creerHorloge(gltf, {
      diametre: this.diametreHorloge,
      position: new THREE.Vector3(0, this.taille.y * 1.45 + this.diametreHorloge / 2, this.boite.min.z - this.taille.z * 0.2),
    });
    this.horloge.racine.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.material.fog = false; // loin derrière : le brouillard l'effacerait
    });
    this.scene.add(this.horloge.racine);
  }

  /** Fond : ciel couvert, mer de nuages, anneau, particules, souvenirs, comète, calendrier. */
  #construireFond() {
    const r = this.sphere.radius;
    const reduit = this.ctx.reduireMouvement;
    this.ciel = creerCiel({ rayon: 400 });
    this.scene.add(this.ciel.mesh);

    this.nuages = creerNuages({
      yHaut: this.yNuages,
      rayon: r,
      couches: this.mobile ? 3 : 6,
      voiles: this.mobile ? 2 : 5,
      hauteurVoiles: this.taille.y * 2.2,
      reculVoiles: r * 3,
    });
    this.scene.add(this.nuages.groupe);

    // Un seul anneau doré fin, juste derrière l'horloge.
    this.astrolabe = creerAstrolabe({ rayon: this.diametreHorloge * 0.6, vitesse: this.vitesse });
    this.astrolabe.groupe.position.copy(this.horloge.racine.position).add(new THREE.Vector3(0, 0, -this.diametreHorloge * 0.1));
    this.scene.add(this.astrolabe.groupe);

    this.particules = creerParticules({
      nombre: this.mobile ? 120 : 300,
      rayon: r * 1.4,
      hauteur: this.taille.y * 3,
      taille: r * 0.015,
    });
    this.scene.add(this.particules.points);

    // Souvenirs flottants (ni glitch ni dissolution en mouvement réduit).
    this.souvenirs = new Souvenirs({ rayon: r, taille: this.taille, mobile: this.mobile, vitesse: this.vitesse, effetsActifs: !reduit });
    this.scene.add(this.souvenirs.groupe);
    // Zones interdites à l'écran : façade (tout le musée), horloge, titre, bouton « Entrer ».
    this.zonesInterdites = [
      zoneBoite(this.boite, 0.02, this.mainEtMusee),
      zoneDisque(this.astrolabe.groupe.position.clone(), this.diametreHorloge * 0.7),
      zoneDom('#ui-accueil .titre'),
      zoneDom('#ui-accueil .action'),
    ];
    this.souvenirs.zonesInterdites = this.zonesInterdites;

    // Actions rares dans l'air : comète (pas en mouvement réduit), pages de calendrier (pas sur mobile).
    this.comete = reduit ? null : creerComete();
    if (this.comete) this.scene.add(this.comete.groupe);
    this.calendrier = this.mobile ? null : creerCalendrier({ taille: this.taille, vitesse: this.vitesse });
    if (this.calendrier) this.scene.add(this.calendrier.groupe);

    this.effets = creerEffets(this.ctx.renderer, this.scene, this.camera, {
      opaques: [
        this.mainEtMusee,
        this.horloge.racine,
        ...this.astrolabe.opaques,
        this.nuages.groupe, // les nuages cachent les étoiles
        this.souvenirs.cartesGroupe,
        ...(this.calendrier ? [this.calendrier.groupe] : []),
      ],
      caches: [],
      ciel: this.ciel,
      glitchActif: !reduit,
    });
  }

  #construireControles(element) {
    const c = new OrbitControls(this.camera, element);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.rotateSpeed = 0.6;
    c.zoomSpeed = 0.8;
    c.minPolarAngle = THREE.MathUtils.degToRad(15); // jamais tout à fait à la verticale
    c.maxPolarAngle = THREE.MathUtils.degToRad(86); // jamais sous la mer de nuages
    c.enabled = false;
    this.controles = c;
  }

  #placer(d) {
    const el = THREE.MathUtils.degToRad(this.cadrage.elevation);
    this.camera.position.set(0, this.cible.y + Math.sin(el) * d, this.cible.z + Math.cos(el) * d);
    this.camera.lookAt(this.cible);
    this.camera.updateMatrixWorld();
  }

  /** Largeur du musée à l'écran, en fraction de la largeur de l'écran. */
  #largeurMuseeEcran() {
    const { min, max } = this.boite;
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
      const p = new THREE.Vector3(x, y, z).project(this.camera);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
    }
    return (x1 - x0) / 2;
  }

  /**
   * Cadrage de face : le musée occupe `cadrage.largeurMusee` de la largeur de l'écran, centré et un peu
   * au-dessus du milieu ; la main est dessous, l'horloge au-dessus. Valable sur PC et téléphone.
   */
  cadrer() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const centre = this.boite.getCenter(new THREE.Vector3());
    // Première estimation, puis ajustement par dichotomie sur la largeur réellement projetée.
    let d = this.sphere.radius * 3;
    for (let i = 0; i < 25; i++) {
      // Le musée un peu au-dessus du milieu : on vise un point sous son centre.
      this.cible.set(0, centre.y - 0.12 * d * Math.tan(vfov / 2), centre.z);
      this.#placer(d);
      d *= this.#largeurMuseeEcran() / this.cadrage.largeurMusee;
    }
    this.cible.set(0, centre.y - 0.12 * d * Math.tan(vfov / 2), centre.z);
    this.#placer(d);

    this.controles.target.copy(this.cible);
    this.controles.minDistance = Math.max(this.sphere.radius * 1.15, d * 0.7);
    this.controles.maxDistance = d * 1.7;
    this.controles.update();
    this.distance = d;
    // Brouillard couleur des nuages : tout se fond dans la mer de nuages.
    this.scene.fog = new THREE.Fog(COULEUR_NUAGES, d * 0.9, d * 2.8);
  }

  redimensionner() {
    if (!this.entree) this.cadrer();
    this.effets.redimensionner();
    this.particules.adapter(this.camera, innerHeight * this.ctx.renderer.getPixelRatio());
  }

  /** Rendu via le post-traitement (bloom sélectif + glitch). */
  rendre() {
    this.effets.rendre();
  }

  entrer() {
    this.entree = null;
    this.controles.enabled = true;
    this.cadrer();
  }

  quitter() {
    this.controles.enabled = false;
    this.souvenirs.masquerEtiquette();
  }

  /** Entrée dans le musée : fondu au noir puis passage au hall (géré par main.js). */
  entrerDansLeMusee() {
    this.controles.enabled = false;
    this.ctx.allerA('hall');
  }

  /**
   * Libère toutes les ressources de l'accueil quand on le quitte : géométries, matériaux,
   * textures, cibles de rendu, contrôles, étiquette HTML. Les modèles modifiés au chargement
   * (musée mis à l'échelle, main) sont retirés du cache pour être rechargés proprement au retour.
   */
  liberer() {
    this.controles.dispose();
    this.effets.liberer();
    this.souvenirs.liberer();
    const environnement = this.scene.environment; // partagé avec le hall : on le garde
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const materiaux = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of materiaux) {
        for (const v of Object.values(m)) if (v?.isTexture && v !== environnement) v.dispose();
        for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture && u.value !== environnement) u.value.dispose();
        m.dispose();
      }
    });
    this.scene.clear();
    for (const url of [URL_MUSEE, URL_MAIN, URL_HORLOGE]) this.ctx.ressources.oublier(url);
  }

  update(dt) {
    this.horloge.mettreAJour();
    this.temps += dt * this.vitesse;

    // Respiration : la main (et le musée qu'elle tient) monte et descend doucement.
    const phase = (this.temps / PERIODE_RESPIRATION) * Math.PI * 2;
    this.mainEtMusee.position.y = Math.sin(phase) * this.taille.y * 0.035;
    this.mainEtMusee.rotation.z = Math.sin(phase + 0.8) * 0.004;
    this.mainEtMusee.rotation.x = Math.sin(phase * 0.5) * 0.003;
    this.mainEtMusee.updateMatrixWorld();
    this.boiteMonde.copy(this.boite).applyMatrix4(this.mainEtMusee.matrixWorld);

    this.ciel.update(this.temps, this.camera);
    this.nuages.update(dt * this.vitesse, this.temps, this.camera);
    this.astrolabe.update(dt);
    this.particules.update(this.temps);
    this.souvenirs.update(dt, this.temps, this.camera);
    this.comete?.update(dt, this.camera);
    this.calendrier?.update(dt, this.temps, this.camera, this.zonesInterdites.map((z) => z(this.camera)));
    this.effets.update(dt);

    if (this.entree) {
      const e = this.entree;
      e.t = Math.min(1, e.t + dt / DUREE_ENTREE);
      const k = easeInOut(e.t);
      this.camera.position.lerpVectors(e.depuis, e.arrivee, k);
      this.camera.lookAt(this.cible.copy(e.cibleDepuis).lerp(new THREE.Vector3(0, this.taille.y * 0.3, 0), k));
      if (e.t > 0.6 && !e.transition) {
        e.transition = true;
        this.ctx.allerA('hall');
      }
      return;
    }
    this.controles.update(dt);
  }

  // Test sur la boîte englobante : le modèle a ~350k triangles, trop pour un raycast à chaque mouvement.
  survol(raycaster) {
    if (this.entree) return false;
    if (this.souvenirs.survol(raycaster)) return true;
    return raycaster.ray.intersectsBox(this.boiteMonde);
  }

  clic(raycaster) {
    if (this.souvenirs.survol(raycaster)) return; // un clic sur un souvenir n'ouvre pas le musée
    if (raycaster.ray.intersectsBox(this.boiteMonde)) this.entrerDansLeMusee();
  }

  /** Outil de réglage : change la pose de la main (et le cadrage), la mer de nuages suit le poignet. */
  reglerMain(pose = {}, cadrage = {}) {
    this.main.poser(pose);
    const y = this.main.poignet().y + this.taille.y * 0.1;
    this.nuages.groupe.position.y += y - this.yNuages;
    this.yNuages = y;
    Object.assign(this.cadrage, cadrage);
    this.cadrer();
  }

  /** Outil de développement : regarde le groupe depuis un angle donné (en degrés). */
  regarderDepuis(azimutDeg) {
    const d = this.camera.position.distanceTo(this.controles.target);
    const a = THREE.MathUtils.degToRad(azimutDeg);
    const el = THREE.MathUtils.degToRad(this.cadrage.elevation);
    const t = this.controles.target;
    this.camera.position.set(
      t.x + Math.sin(a) * Math.cos(el) * d,
      t.y + Math.sin(el) * d,
      t.z + Math.cos(a) * Math.cos(el) * d,
    );
    this.controles.update();
  }
}
