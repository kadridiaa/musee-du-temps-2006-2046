import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { creerHorloge, URL_HORLOGE } from './objets/horloge.js';
import { creerCiel, COULEUR_BROUILLARD } from './fond/ciel.js';
import { creerAstrolabe } from './fond/astrolabe.js';
import { creerParticules } from './fond/particules.js';
import { creerEffets } from './fond/effets.js';
import { Souvenirs } from './fond/Souvenirs.js';
import { creerComete } from './fond/comete.js';
import { creerCalendrier } from './fond/calendrier.js';
import { zoneBoite, zoneDisque, zoneDom } from './fond/zones.js';

const URL_MUSEE = '/assets/models/musee/musee.glb';
const URL_HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';

/** Rotation (autour de Y) qui tourne la façade principale (escalier, lions) vers +Z, donc vers la caméra. */
const ROTATION_FACADE = 0;
/** Plus grande dimension au sol du musée, en unités de scène. */
const TAILLE_MUSEE = 20;
/** Hauteur de vue au chargement : légèrement au-dessus, comme une maquette. */
const ELEVATION = THREE.MathUtils.degToRad(18);
const DUREE_ENTREE = 1.4;

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function fondDegrade() {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d').createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#1d1a2b');
  g.addColorStop(1, '#4a3b45');
  const ctx = c.getContext('2d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Tache sombre radiale : ombre de contact discrète sous la maquette. */
function ombreDeContact(largeur, profondeur) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const plan = new THREE.Mesh(
    new THREE.PlaneGeometry(largeur * 1.35, profondeur * 1.35),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  plan.rotation.x = -Math.PI / 2;
  plan.position.y = 0.01;
  plan.renderOrder = -1;
  return plan;
}

/** Centre le modèle en (0, 0, 0), le pose sur y = 0 et le met à l'échelle. */
function normaliser(objet) {
  objet.rotation.y = ROTATION_FACADE;
  objet.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(objet);
  const taille = boite.getSize(new THREE.Vector3());
  const echelle = TAILLE_MUSEE / Math.max(taille.x, taille.z);
  objet.scale.setScalar(echelle);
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
    const [gltfMusee, gltfHorloge, ciel] = await Promise.all([
      ressources.glb(URL_MUSEE),
      ressources.glb(URL_HORLOGE),
      ressources.hdri(URL_HDRI).catch((e) => {
        console.warn('HDRI indisponible, fond dégradé utilisé.', e);
        return null;
      }),
    ]);
    return new AccueilScene(ctx, { gltfMusee, gltfHorloge, ciel });
  }

  constructor(ctx, { gltfMusee, gltfHorloge, ciel }) {
    this.ctx = ctx;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 500);
    this.cible = new THREE.Vector3();
    this.entree = null;
    this.temps = 0;
    // Mouvement réduit : toutes les animations du fond 4 fois plus lentes, pas de glitch.
    this.vitesse = ctx.reduireMouvement ? 0.25 : 1;

    this.#construireEnvironnement(ciel);
    this.#construireMusee(gltfMusee.scene);
    this.#construireLumieres();
    this.#construireHorloge(gltfHorloge);
    this.#construireFond();
    this.#construireControles(ctx.renderer.domElement);
    this.cadrer();
    this.redimensionner();
  }

  /** L'HDRI ne sert plus de fond, seulement d'éclairage (reflets PBR). */
  #construireEnvironnement(ciel) {
    this.scene.environment = this.ctx.ressources.environnement(ciel ?? fondDegrade());
    this.scene.environmentIntensity = 0.9;
  }

  /** Fond animé « passé → futur » : ciel, astrolabe, particules, bloom et glitch. */
  #construireFond() {
    const r = this.sphere.radius;
    this.ciel = creerCiel({ rayon: 300 });
    this.scene.add(this.ciel.mesh);

    // Un seul anneau doré fin, juste derrière l'horloge.
    this.astrolabe = creerAstrolabe({ rayon: r * 0.7, vitesse: this.vitesse });
    this.astrolabe.groupe.position.copy(this.horloge.racine.position).add(new THREE.Vector3(0, 0, -r * 0.1));
    this.scene.add(this.astrolabe.groupe);

    const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
    const reduit = this.ctx.reduireMouvement;
    this.particules = creerParticules({
      nombre: mobile ? 120 : 300,
      rayon: r * 1.4,
      hauteur: this.taille.y * 3,
      taille: r * 0.015,
    });
    this.scene.add(this.particules.points);

    // Souvenirs flottants (12 cartes max sur mobile ; ni glitch ni dissolution en mouvement réduit).
    this.souvenirs = new Souvenirs({ rayon: r, taille: this.taille, mobile, vitesse: this.vitesse, effetsActifs: !reduit });
    this.scene.add(this.souvenirs.groupe);
    // Zones interdites à l'écran : façade (tout le musée), horloge, titre, bouton « Entrer ».
    this.zonesInterdites = [
      zoneBoite(this.boite),
      zoneDisque(this.astrolabe.groupe.position.clone(), r * 0.75),
      zoneDom('#ui-accueil .titre'),
      zoneDom('#ui-accueil .action'),
    ];
    this.souvenirs.zonesInterdites = this.zonesInterdites;

    // Actions rares dans l'air : comète (pas en mouvement réduit), pages de calendrier (pas sur mobile).
    this.comete = reduit ? null : creerComete();
    if (this.comete) this.scene.add(this.comete.groupe);
    this.calendrier = mobile ? null : creerCalendrier({ taille: this.taille, vitesse: this.vitesse });
    if (this.calendrier) this.scene.add(this.calendrier.groupe);

    this.effets = creerEffets(this.ctx.renderer, this.scene, this.camera, {
      opaques: [
        this.musee,
        this.horloge.racine,
        ...this.astrolabe.opaques,
        this.souvenirs.cartesGroupe,
        ...(this.calendrier ? [this.calendrier.groupe] : []),
      ],
      caches: [this.sol, this.ombreContact],
      ciel: this.ciel,
      glitchActif: !this.ctx.reduireMouvement,
    });
  }

  #construireMusee(modele) {
    modele.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    this.boite = normaliser(modele);
    this.taille = this.boite.getSize(new THREE.Vector3());
    this.sphere = this.boite.getBoundingSphere(new THREE.Sphere());
    this.musee = modele;
    this.scene.add(modele);

    // Sol invisible qui ne montre que les ombres, plus l'ombre de contact.
    const sol = new THREE.Mesh(
      new THREE.PlaneGeometry(this.taille.x * 3, this.taille.z * 3),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    this.sol = sol;
    this.ombreContact = ombreDeContact(this.taille.x, this.taille.z);
    this.scene.add(sol, this.ombreContact);
  }

  #construireLumieres() {
    const r = this.sphere.radius;
    const soleil = new THREE.DirectionalLight(0xffe3c4, 1.6);
    soleil.position.set(r * 0.8, r * 1.4, r * 1.1);
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048);
    Object.assign(soleil.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.5, far: r * 4 });
    soleil.shadow.bias = -0.0005;
    soleil.shadow.normalBias = 0.03;
    soleil.shadow.radius = 4;
    this.scene.add(soleil);
  }

  #construireHorloge(gltf) {
    // Grande horloge loin derrière le musée (au-delà du zoom maximal), aiguilles à l'envers.
    const r = this.sphere.radius;
    this.horloge = creerHorloge(gltf, {
      diametre: r * 1.2,
      position: new THREE.Vector3(0, this.taille.y * 0.95, -r * 4.5), // au-dessus du toit, sans toucher le haut de l'écran
    });
    this.horloge.racine.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.material.fog = false; // loin derrière : le brouillard l'effacerait
    });
    this.scene.add(this.horloge.racine);
  }

  #construireControles(element) {
    const c = new OrbitControls(this.camera, element);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.rotateSpeed = 0.6;
    c.zoomSpeed = 0.8;
    c.minPolarAngle = THREE.MathUtils.degToRad(15); // jamais tout à fait à la verticale
    c.maxPolarAngle = THREE.MathUtils.degToRad(86); // jamais sous le sol
    c.enabled = false;
    this.controles = c;
  }

  /** Distance pour que toute la maquette tienne à l'écran, quel que soit le format (PC ou téléphone). */
  #distanceCadrage() {
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const { x, y, z } = this.taille;
    // Demi-hauteur apparente vue légèrement d'en haut : façade + profondeur du toit/parvis.
    const demiHauteur = (y * Math.cos(ELEVATION) + z * Math.sin(ELEVATION)) / 2;
    const marge = 1.15;
    const d = Math.max(x / 2 / Math.tan(hfov / 2), demiHauteur / Math.tan(vfov / 2)) * marge;
    return d + z / 2; // on mesure depuis la façade, pas depuis le centre
  }

  /** Place la caméra face à la façade et règle les limites de zoom. */
  cadrer() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    const d = this.#distanceCadrage();
    this.cible.set(0, this.taille.y * 0.6, 0);
    this.camera.position.set(0, this.cible.y + Math.sin(ELEVATION) * d, Math.cos(ELEVATION) * d);
    this.camera.lookAt(this.cible);
    this.controles.target.copy(this.cible);
    this.controles.minDistance = Math.min(this.sphere.radius * 1.02, d); // toujours hors du bâtiment
    this.controles.maxDistance = d * 1.8;
    this.controles.update();
    // Brouillard couleur bas du ciel : le bord du parvis se fond au lieu de couper net.
    this.scene.fog = new THREE.Fog(COULEUR_BROUILLARD, d * 0.95, d * 2.1);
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

  /** Plongée vers l'entrée du musée, puis passage au hall. */
  entrerDansLeMusee() {
    if (this.entree) return;
    if (this.ctx.reduireMouvement) return this.ctx.allerA('hall');
    this.controles.enabled = false;
    const arrivee = new THREE.Vector3(0, this.taille.y * 0.25, this.taille.z * 0.55);
    this.entree = { t: 0, depuis: this.camera.position.clone(), cibleDepuis: this.controles.target.clone(), arrivee, transition: false };
  }

  update(dt) {
    this.horloge.mettreAJour();
    this.temps += dt * this.vitesse;
    this.ciel.update(this.temps, this.camera);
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
    return raycaster.ray.intersectsBox(this.boite);
  }

  clic(raycaster) {
    if (this.souvenirs.survol(raycaster)) return; // un clic sur un souvenir n'ouvre pas le musée
    if (raycaster.ray.intersectsBox(this.boite)) this.entrerDansLeMusee();
  }

  /** Outil de développement : regarde le musée depuis un angle donné (en degrés). */
  regarderDepuis(azimutDeg) {
    const d = this.camera.position.distanceTo(this.controles.target);
    const a = THREE.MathUtils.degToRad(azimutDeg);
    this.camera.position.set(
      Math.sin(a) * Math.cos(ELEVATION) * d,
      this.controles.target.y + Math.sin(ELEVATION) * d,
      Math.cos(a) * Math.cos(ELEVATION) * d,
    );
    this.controles.update();
  }
}
