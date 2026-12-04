import * as THREE from 'three';
import { SALLES } from '../data/salles.js';
import { HAUTEUR_YEUX, preparerPiece, creerControlesPiece, garderDansPiece, eclairerPiece } from './objets/piece.js';

/** Le hall : « Hintze Hall - VR Tour » (en mètres). */
const URL_SALLE = '/assets/models/hall/hintze-hall.glb';
const ECHELLE_SALLE = 1;
const URL_HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';
// Les escaliers de Hintze Hall sont au bout −X de la nef, centrés sur z = 0.
// La rangée de portes est parallèle aux escaliers (elle varie en z), devant leur pied.
const URL_PORTE = '/assets/models/hall/porte-serpent.glb'; // « Snake door »
const HAUTEUR_PORTE = 2.3;
const ESPACE_PORTES = 0.7; // espace libre entre deux portes
const RECUL_PORTES = 3.5; // distance entre le pied des escaliers et la rangée de portes
const RECUL_CAMERA = 5; // distance entre la rangée de portes et la caméra

/** Couleur de chaque époque : or, bleu, violet, blanc doré. */
const COULEURS_EPOQUES = ['#d9a441', '#3b82f6', '#8b5cf6', '#f3e3b5'];

/** Plaque en laiton gravé au-dessus d'une porte : salle, période et titre (liseré de la couleur de l'époque). */
function plaque(salle, couleur, largeur) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 300;
  const ctx = c.getContext('2d');
  // Laiton brossé
  const laiton = ctx.createLinearGradient(0, 0, 0, 300);
  laiton.addColorStop(0, '#e6c97a');
  laiton.addColorStop(0.45, '#c9a14a');
  laiton.addColorStop(1, '#9a7224');
  ctx.fillStyle = laiton;
  ctx.beginPath();
  ctx.roundRect(0, 0, 1024, 300, 26);
  ctx.fill();
  // Biseau : filet clair puis filet sombre
  ctx.strokeStyle = 'rgba(255, 244, 205, 0.8)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(14, 14, 996, 272, 18);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70, 48, 14, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(28, 28, 968, 244, 12);
  ctx.stroke();
  // Vis aux quatre coins
  for (const [x, y] of [[52, 52], [972, 52], [52, 248], [972, 248]]) {
    ctx.fillStyle = '#7a5a1c';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Liseré de la couleur de l'époque
  ctx.fillStyle = couleur;
  ctx.fillRect(412, 128, 200, 6);
  // Texte gravé (ombre claire décalée = effet de gravure)
  ctx.textAlign = 'center';
  const grave = (texte, y, police) => {
    ctx.font = police;
    ctx.fillStyle = 'rgba(255, 240, 200, 0.55)';
    ctx.fillText(texte, 513, y + 2, 920);
    ctx.fillStyle = '#3a2810';
    ctx.fillText(texte, 512, y, 920);
  };
  grave(`SALLE ${salle.numero}  ·  ${salle.debut} – ${salle.fin}`, 104, '600 50px Georgia, serif');
  grave(salle.nom, 222, 'italic 600 88px Georgia, serif');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, (largeur * 300) / 1024), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  m.name = 'plaque';
  return m;
}

/** Porte (modèle .glb) tournée vers +X (vers la caméra), à HAUTEUR_PORTE, posée sur y = 0. */
function preparerPorte(gltf) {
  const porte = gltf.scene.clone(true);
  let boite = new THREE.Box3().setFromObject(porte);
  let taille = boite.getSize(new THREE.Vector3());
  if (taille.z < taille.x) porte.rotation.y = Math.PI / 2; // l'épaisseur de la porte doit être sur l'axe x
  porte.updateMatrixWorld(true);
  boite = new THREE.Box3().setFromObject(porte);
  taille = boite.getSize(new THREE.Vector3());
  porte.scale.multiplyScalar(HAUTEUR_PORTE / taille.y);
  porte.updateMatrixWorld(true);
  boite.setFromObject(porte);
  const centre = boite.getCenter(new THREE.Vector3());
  porte.position.x -= centre.x;
  porte.position.z -= centre.z;
  porte.position.y -= boite.min.y;
  const modele = new THREE.Group();
  modele.name = 'modele';
  modele.add(porte);
  return { modele, largeur: boite.max.z - boite.min.z };
}

/**
 * Le hall (Hintze Hall) : 4 portes d'époque devant les escaliers, chacune avec sa plaque
 * (période et titre). Chaque porte est dans un Group nommé epoque1 … epoque4 ; un clic
 * mène à la salle de l'époque.
 */
export class HallScene {
  nom = 'hall';

  static async creer(ctx) {
    const [gltfSalle, gltfPorte, ciel] = await Promise.all([
      ctx.ressources.glb(URL_SALLE),
      ctx.ressources.glb(URL_PORTE),
      ctx.ressources.hdri(URL_HDRI).catch(() => null),
    ]);
    return new HallScene(ctx, gltfSalle, gltfPorte, ciel);
  }

  constructor(ctx, gltfSalle, gltfPorte, ciel) {
    this.gltfPorte = gltfPorte;
    this.ctx = ctx;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x15120f);
    this.ciel = ciel;
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 100);
    this.temps = 0;
    this.survole = null;

    this.#construireSalle(gltfSalle.scene);
    this.#construireLumieres();
    this.#construirePortes();
    this.#construireControles(ctx.renderer.domElement);
  }

  /** Centre la salle en (0, 0, 0), sol à y = 0. */
  #construireSalle(modele) {
    const { boite, volume } = preparerPiece(modele, ECHELLE_SALLE);
    this.scene.add(modele);
    this.boiteSalle = boite;
    this.volumeCamera = volume; // la caméra ne sort jamais de ce volume
  }

  #construireLumieres() {
    eclairerPiece(this.scene, this.boiteSalle, this.ciel ? this.ctx.ressources.environnement(this.ciel) : null);
  }

  /**
   * Position x du pied des escaliers : on avance vers −X sur l'axe z = 0 en mesurant la hauteur
   * du sol (rayons verticaux) ; le pied est le premier point où le sol remonte de plus de 0,3 m.
   * (Un rayon horizontal traverserait les marches, visibles d'un seul côté.)
   */
  #trouverEscaliers() {
    const rc = new THREE.Raycaster();
    const bas = new THREE.Vector3(0, -1, 0);
    const hauteurSol = (x) => {
      rc.set(new THREE.Vector3(x, 8, 0), bas);
      return rc.intersectObjects(this.scene.children, true)[0]?.point.y ?? null;
    };
    const sol = hauteurSol(0) ?? 0;
    this.ySol = sol;
    for (let x = 0; x > this.boiteSalle.min.x; x -= 0.25) {
      const y = hauteurSol(x);
      if (y !== null && y > sol + 0.3) return x + 0.25;
    }
    return this.boiteSalle.min.x + 15;
  }

  #construirePortes() {
    this.xEscaliers = this.#trouverEscaliers();
    this.xPortes = this.xEscaliers + RECUL_PORTES;
    const largeur = preparerPorte(this.gltfPorte).largeur;
    const pas = largeur + ESPACE_PORTES;
    this.epoques = SALLES.map((salle, i) => {
      const couleur = COULEURS_EPOQUES[i];
      const groupe = new THREE.Group();
      groupe.name = `epoque${i + 1}`;
      // Caméra tournée vers −X : la gauche de l'écran est +z. Salle 1 à gauche, salle 4 à droite.
      groupe.position.set(this.xPortes, this.ySol, (1.5 - i) * pas);
      groupe.userData = { salle, index: i + 1 };

      groupe.add(preparerPorte(this.gltfPorte).modele);

      const p = plaque(salle, couleur, largeur * 1.25);
      p.position.set(0.15, HAUTEUR_PORTE + 0.35, 0);
      p.rotation.y = Math.PI / 2; // face à la caméra (+X)
      groupe.add(p);

      // Lumière de l'époque devant la porte (plus forte au survol).
      const lumiere = new THREE.PointLight(couleur, 2, 4, 1.5);
      lumiere.name = 'lumiere';
      lumiere.position.set(1.2, HAUTEUR_PORTE * 0.6, 0);
      groupe.add(lumiere);

      this.scene.add(groupe);
      return groupe;
    });
  }

  #construireControles(element) {
    this.controles = creerControlesPiece(this.camera, element, { minDistance: 1.2, maxDistance: Math.min(this.volumeCamera.max.z, 6) });
  }

  /** Place la caméra à hauteur d'yeux, face aux portes et aux escaliers. */
  #placerCamera() {
    const cible = new THREE.Vector3(this.xPortes, this.ySol + 1.45, 0);
    this.camera.position.set(this.xPortes + RECUL_CAMERA, this.ySol + HAUTEUR_YEUX, 0);
    this.camera.lookAt(cible);
    this.controles.target.copy(cible);
    this.controles.update();
  }

  entrer() {
    this.#placerCamera();
    this.controles.enabled = true;
    this.mettreEnAvant(null);
  }

  quitter() {
    this.controles.enabled = false;
  }

  redimensionner() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.temps += dt * (this.ctx.reduireMouvement ? 0.25 : 1);
    this.epoques.forEach((g) => {
      // Survol : la porte s'éclaire de la couleur de son époque.
      const lumiere = g.getObjectByName('lumiere');
      lumiere.intensity = THREE.MathUtils.damp(lumiere.intensity, g === this.survole ? 8 : 2, 8, dt);
    });
    this.controles.update(dt);
    garderDansPiece(this.camera, this.controles, this.volumeCamera);
  }

  #toucher(raycaster) {
    const touche = raycaster.intersectObjects(this.epoques.map((g) => g.getObjectByName('modele')), true)[0];
    if (!touche) return null;
    let o = touche.object;
    while (o && !this.epoques.includes(o)) o = o.parent;
    return o ?? null;
  }

  mettreEnAvant(groupe) {
    this.survole = groupe;
  }

  survol(raycaster) {
    const g = this.#toucher(raycaster);
    this.mettreEnAvant(g);
    return g !== null;
  }

  clic(raycaster) {
    const g = this.#toucher(raycaster);
    if (g) this.choisir(g.userData.salle);
  }

  /** Pour la navigation au clavier depuis la liste HTML. */
  mettreEnAvantSalle(numero) {
    this.mettreEnAvant(this.epoques[numero - 1] ?? null);
  }

  /** Entre dans la salle de l'époque (fondu au noir géré par main.js). */
  choisir(salle) {
    this.ctx.allerA(`salle${salle.numero}`);
  }
}
