import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { materiau, copieMateriau } from './materiaux.js';

// Exosquelette Clinatec 2019 : un patient tétraplégique commande un exosquelette par la pensée,
// grâce à des implants posés sur le cerveau qui lisent son activité.
//
// Présenté comme en vitrine : un buste de mannequin en résine translucide dépolie (sans visage
// détaillé), avec deux implants en titane sur le dessus de la tête ; un câble gainé tressé
// descend jusqu'à une bague au poignet du bras robotique. De temps en temps, une petite lueur
// très discrète suit le câble, puis le bras pivote doucement et revient.
//
// Modèle 3D du bras : « Futuristic Cybernetic Arm Prosthetic 3D Model » par emaanrazarizvi,
// licence CC-BY 4.0 (voir inventions/CREDITS.md). Fichier : inventions/modeles/main-robot.glb
// (déjà léger : textures de 1024 px, utilisé tel quel).

const URL_MODELE = new URL('./modeles/main-robot.glb', import.meta.url).href;

// --- Le bras (inchangé : à droite, paume vers l'avant) ---
const X_BRAS = 0.12;
const HAUTEUR_BRAS = 0.72;
const HAUTEUR_POIGNET = 0.59 * HAUTEUR_BRAS; // l'anneau du poignet (mesuré sur le modèle)
const RAYON_POIGNET = 0.035;
const ROTATION_BRAS = Math.PI / 2;

// --- Le buste, à gauche (en mètres) ---
const X_BUSTE = -0.22;
const HAUT_PIED = 0.44;          // le pied en laiton s'arrête sous le buste
const HAUTEUR_TORSE = 0.15;
const HAUTEUR_COU = 0.07;
const TETE = { x: 0.074, y: 0.104, z: 0.09 }; // demi-largeur, demi-hauteur, demi-profondeur
const Y_TETE = HAUT_PIED + HAUTEUR_TORSE + HAUTEUR_COU + TETE.y - 0.02; // centre de la tête

// --- Animation ---
const DUREE_CYCLE = 5;           // un signal toutes les 5 secondes
const DUREE_TRAJET = 1.6;        // temps pour suivre le câble, de la tête au poignet
const DUREE_GESTE = 1.6;         // puis le bras pivote et revient, lentement
const ANGLE_GESTE = 0.22;        // environ 13°

const chargeur = new GLTFLoader();

// Position d'un point du dessus de la tête (angle 0 = sommet), et la pente de la surface à cet endroit
function pointSurTete(angle) {
  const x = Math.sin(angle) * TETE.x;
  const y = Math.cos(angle) * TETE.y;
  const pente = Math.atan2(x / (TETE.x * TETE.x), y / (TETE.y * TETE.y));
  return { x, y, pente };
}

// Dessine la tresse du câble : des fils croisés en diagonale (motif qui se répète)
function creerTextureTresse() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c2e31';
  ctx.fillRect(0, 0, 64, 64);
  ctx.lineWidth = 7;
  for (const [couleur, sens] of [['#4a4d52', 1], ['#3a3d41', -1]]) {
    ctx.strokeStyle = couleur;
    for (let k = -64; k <= 128; k += 16) {
      ctx.beginPath();
      ctx.moveTo(k, sens > 0 ? 0 : 64);
      ctx.lineTo(k + 64, sens > 0 ? 64 : 0);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Un implant : un disque de titane aux bords arrondis, un capuchon central, quatre vis
// et un fin anneau qui s'éclaire discrètement. Origine : au centre du dessous ; il regarde vers +y.
function creerImplant(nom, titane, acier, materiauAnneau) {
  const implant = new THREE.Group();
  const profil = [[0, 0], [0.021, 0], [0.023, 0.0015], [0.0232, 0.0035], [0.021, 0.005], [0, 0.005]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  implant.add(new THREE.Mesh(new THREE.LatheGeometry(profil, 48), titane));
  const capuchon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.003, 32), acier);
  capuchon.position.y = 0.0062;
  implant.add(capuchon);
  const geometrieVis = new THREE.CylinderGeometry(0.0018, 0.0018, 0.0012, 12);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const vis = new THREE.Mesh(geometrieVis, acier);
    vis.position.set(Math.cos(a) * 0.0165, 0.0055, Math.sin(a) * 0.0165);
    implant.add(vis);
  }
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0009, 8, 40), materiauAnneau);
  anneau.name = nom + '-anneau';
  anneau.rotation.x = Math.PI / 2;
  anneau.position.y = 0.0052;
  implant.add(anneau);
  return implant;
}

export function creerClinatec() {
  const groupe = new THREE.Group();
  groupe.name = 'clinatec';

  // "contenu" : tout l'objet ; il est recentré une fois le bras chargé (voir plus bas)
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux ---
  const resine = materiau('resine');
  const laiton = materiau('laiton');
  const titane = materiau('titane');
  const acier = materiau('acierBrosse');
  const aluminium = materiau('aluminium');
  // L'anneau des implants : un petit accent lumineux, éteint au repos (une copie, car il s'anime)
  const lueurImplant = new THREE.MeshStandardMaterial({
    color: 0xcfe3f2, emissive: 0x8cc4ff, emissiveIntensity: 0, roughness: 0.3,
  });
  lueurImplant.name = 'lueur-implant';

  // --- Le support du buste : un socle rond en marbre et une tige en laiton ---
  const support = new THREE.Group();
  support.position.x = X_BUSTE;
  contenu.add(support);
  const profilSocle = [[0, 0], [0.085, 0], [0.09, 0.004], [0.09, 0.016], [0.084, 0.022], [0, 0.022]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  support.add(new THREE.Mesh(new THREE.LatheGeometry(profilSocle, 64), materiau('marbre')));
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, HAUT_PIED - 0.022, 24), laiton);
  tige.position.y = 0.022 + (HAUT_PIED - 0.022) / 2;
  support.add(tige);
  const bague = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 24), laiton);
  bague.position.y = HAUT_PIED - 0.004;
  support.add(bague);

  // --- Le buste de mannequin en résine : épaules, cou, tête lisse ---
  // Le torse est un objet "de révolution" (profil qui tourne), élargi aux épaules
  const profilTorse = [
    [0, 0], [0.06, 0], [0.07, 0.006], [0.082, 0.04], [0.09, 0.085], [0.088, 0.115],
    [0.075, 0.135], [0.05, 0.147], [0.036, HAUTEUR_TORSE], [0, HAUTEUR_TORSE],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const torse = new THREE.Mesh(new THREE.LatheGeometry(profilTorse, 64), resine);
  torse.scale.set(1.75, 1, 0.95); // plus large d'une épaule à l'autre
  torse.position.y = HAUT_PIED;
  support.add(torse);
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, HAUTEUR_COU + 0.02, 40), resine);
  cou.position.y = HAUT_PIED + HAUTEUR_TORSE + HAUTEUR_COU / 2 - 0.01;
  support.add(cou);
  const tete = new THREE.Group();
  tete.position.y = Y_TETE;
  support.add(tete);
  const crane = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), resine);
  crane.scale.set(TETE.x, TETE.y, TETE.z);
  tete.add(crane);
  // Juste l'arête du nez, très douce (un mannequin, pas un visage détaillé)
  const nez = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), resine);
  nez.scale.set(0.011, 0.024, 0.014);
  nez.position.set(0, -0.012, TETE.z - 0.006);
  tete.add(nez);

  // --- Les deux implants en titane, posés sur le dessus de la tête ---
  for (const [cote, nom] of [[-1, 'implant-gauche'], [1, 'implant-droit']]) {
    const { x, y, pente } = pointSurTete(cote * 0.42);
    const implant = creerImplant(nom, titane, acier, lueurImplant);
    implant.position.set(x, y - 0.001, 0);
    implant.rotation.z = -pente; // couché sur la courbe du crâne
    tete.add(implant);
  }

  // --- Le pivot du bras robotique, et la bague de connexion au poignet ---
  const pivot = new THREE.Group();
  pivot.name = 'bras';
  pivot.position.x = X_BRAS;
  contenu.add(pivot);
  const bracelet = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_POIGNET + 0.006, RAYON_POIGNET + 0.006, 0.022, 40, 1, true),
    copieMateriau('aluminium', { side: THREE.DoubleSide }) // un tube ouvert : on voit aussi l'intérieur
  );
  bracelet.position.y = HAUTEUR_POIGNET;
  pivot.add(bracelet);
  const prise = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 20), aluminium);
  prise.rotation.z = Math.PI / 2;
  prise.position.set(-RAYON_POIGNET - 0.014, HAUTEUR_POIGNET, 0);
  pivot.add(prise);

  // --- Le câble gainé tressé, de l'implant droit jusqu'à la prise du poignet ---
  const depart = pointSurTete(0.42);
  const xDepart = X_BUSTE + depart.x + 0.004;
  const yDepart = Y_TETE + depart.y + 0.006;
  const points = [
    [xDepart, yDepart, 0],
    [xDepart + 0.04, yDepart + 0.05, -0.02],
    [-0.02, yDepart + 0.03, -0.05],
    [0.02, HAUTEUR_POIGNET + 0.16, -0.05],
    [X_BRAS - RAYON_POIGNET - 0.06, HAUTEUR_POIGNET + 0.01, -0.01],
    [X_BRAS - RAYON_POIGNET - 0.024, HAUTEUR_POIGNET, 0],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const courbe = new THREE.CatmullRomCurve3(points);
  const texture = creerTextureTresse();
  texture.repeat.set(Math.round(courbe.getLength() / 0.006), 1); // un motif tous les 6 mm
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(courbe, 160, 0.0045, 12, false),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, metalness: 0.1 })
  );
  cable.name = 'cable';
  cable.userData.courbe = courbe; // animer() s'en sert pour faire suivre la lueur
  contenu.add(cable);
  // Les deux embouts du câble, en aluminium
  for (const [u, rayon] of [[0, 0.0065], [1, 0.0065]]) {
    const embout = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, 0.016, 20), aluminium);
    const point = courbe.getPointAt(u);
    const tangente = courbe.getTangentAt(u);
    embout.position.copy(point).addScaledVector(tangente, u === 0 ? 0.004 : -0.004);
    embout.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangente);
    contenu.add(embout);
  }

  // --- La lueur du signal : une petite perle douce qui suit le câble ---
  const perle = new THREE.Mesh(
    new THREE.SphereGeometry(0.0062, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xe6f1fb, emissive: 0x9cc8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0,
    })
  );
  perle.name = 'signal';
  perle.position.copy(points[0]); // (la galerie mesure aussi les objets invisibles)
  contenu.add(perle);

  // --- Le bras robotique (modèle .glb), chargé puis placé sous le pivot ---
  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-bras';
      conteneur.userData.modeleGlb = 'modeles/main-robot.glb'; // signale à la galerie un modèle .glb

      const orientation = new THREE.Group();
      orientation.rotation.y = ROTATION_BRAS; // paume vers l'avant
      orientation.add(gltf.scene);
      conteneur.add(orientation);

      // Mesurer, redimensionner, centrer sous le pivot et poser au sol
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());
      const echelle = HAUTEUR_BRAS / taille.y;
      conteneur.scale.setScalar(echelle);
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      pivot.add(conteneur);

      // Maintenant que tout est là, on centre l'ensemble (gauche-droite et avant-arrière)
      const boiteTotale = new THREE.Box3().setFromObject(contenu);
      const centreTotal = boiteTotale.getCenter(new THREE.Vector3());
      contenu.position.x -= centreTotal.x;
      contenu.position.z -= centreTotal.z;
      return groupe;
    })
    .catch((erreur) => {
      console.error(`[clinatec] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  animer(groupe, 0);
  return groupe;
}

// Animation (toutes les 5 s) : les anneaux des implants s'éclairent un instant, une petite
// lueur suit le câble jusqu'au poignet, puis le bras pivote doucement et revient.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;

  // 1. Les anneaux des implants : une lueur brève au départ du signal (matériau partagé par les deux)
  const anneau = objet.getObjectByName('implant-gauche-anneau');
  if (anneau) anneau.material.emissiveIntensity = 0.8 * Math.max(0, 1 - Math.abs(t - 0.2) / 0.35);

  // 2. La lueur suit le câble, avec une apparition et une disparition douces
  const perle = objet.getObjectByName('signal');
  const cable = objet.getObjectByName('cable');
  if (perle && cable) {
    const u = Math.min(Math.max((t - 0.3) / DUREE_TRAJET, 0), 1);
    cable.userData.courbe.getPointAt(u, perle.position);
    perle.material.opacity = t > 0.3 && t < 0.3 + DUREE_TRAJET ? 0.85 * Math.min(1, u * 8, (1 - u) * 8) : 0;
  }

  // 3. À l'arrivée, le bras pivote lentement puis revient
  const bras = objet.getObjectByName('bras');
  if (bras) {
    const g = (t - 0.3 - DUREE_TRAJET) / DUREE_GESTE; // de 0 à 1 pendant le geste
    bras.rotation.y = g > 0 && g < 1 ? ANGLE_GESTE * Math.sin(Math.PI * g) : 0;
  }
}
