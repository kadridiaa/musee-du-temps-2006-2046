import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materiau, copieMateriau } from './materiaux.js';

// Découverte du boson de Higgs au CERN, 2012.
// Une maquette de musée du détecteur ATLAS, en coupe : le détecteur est couché le long du
// faisceau (de gauche à droite), et un quart a été retiré (en haut, devant) pour montrer les
// couches de l'intérieur. Huit grandes bobines aimantées en anneau allongé (argent), des
// cylindres en couches (titane, cuivre, acier), un berceau de poutres bleu-gris, une passerelle
// avec son échelle. Toutes les 6 secondes, deux particules se rencontrent au centre et quelques
// traces fines et translucides se dessinent, puis s'effacent.

// --- Dimensions (en mètres) ---
const Y_AXE = 0.37;              // hauteur du faisceau (l'axe du détecteur)
const LONGUEUR_BOBINE = 0.8;
const R_BOBINE_INT = 0.22;       // les bobines vont de ce rayon...
const R_BOBINE_EXT = 0.31;       // ...à celui-ci
const NOMBRE_BOBINES = 8;
const X_ROUES = 0.42;            // les deux "roues" d'extrémité

// La coupe : les couches sont des anneaux auxquels il manque un quart (en haut, devant).
// Angles dans le dessin 2D des couches (voir creerCouche) : on dessine de 180° à 450°.
const DEBUT_COUPE = Math.PI;
const FIN_COUPE = Math.PI / 2 + Math.PI * 2;

// Les couches internes : [rayon intérieur, rayon extérieur, longueur, matériau]
const COUCHES = [
  [0.03, 0.062, 0.36, 'titane'],      // le détecteur interne (traces des particules)
  [0.07, 0.077, 0.42, 'chrome'],      // le solénoïde (aimant fin)
  [0.084, 0.128, 0.5, 'cuivre'],      // le calorimètre électromagnétique
  [0.135, 0.2, 0.62, 'acierBrosse'],  // le calorimètre hadronique (tuiles d'acier)
];

// --- Animation ---
const DUREE_CYCLE = 6;
const T_COLLISION = 1.2;         // les deux particules se rencontrent à cet instant
const DUREE_POUSSEE = 0.8;       // les traces se dessinent...
const T_EFFACEMENT = 2.8;        // ...restent un moment, puis s'effacent
const DUREE_EFFACEMENT = 1.4;
const DEPART_PARTICULES = 0.46;
const NOMBRE_TRACES = 9;

// Petit générateur de hasard "fixe" : les traces ont toujours la même forme
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Une couche en coupe : un anneau épais (rayons rIn à rOut) auquel il manque un quart,
// étiré sur la longueur, avec un petit biseau. Il est dessiné en 2D puis "extrudé" ;
// on le tourne ensuite pour qu'il soit couché le long du faisceau (axe x).
function creerCouche(rIn, rOut, longueur, matiere) {
  const forme = new THREE.Shape();
  forme.absarc(0, 0, rOut, DEBUT_COUPE, FIN_COUPE, false);
  forme.absarc(0, 0, rIn, FIN_COUPE, DEBUT_COUPE, true);
  forme.closePath();
  const biseau = Math.min(0.003, (rOut - rIn) / 4);
  const geometrie = new THREE.ExtrudeGeometry(forme, {
    depth: longueur - 2 * biseau, curveSegments: 72,
    bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau * 0.6, bevelSegments: 2,
  });
  geometrie.translate(0, 0, -(longueur - 2 * biseau) / 2);
  const couche = new THREE.Mesh(geometrie, matiere);
  couche.rotation.y = Math.PI / 2; // l'étirement suit maintenant l'axe x
  return couche;
}

// Dessine un rectangle aux coins arrondis dans une forme (ou un trou)
function rectangleArrondi(chemin, x0, y0, x1, y1, r) {
  chemin.moveTo(x0 + r, y0);
  chemin.lineTo(x1 - r, y0);
  chemin.quadraticCurveTo(x1, y0, x1, y0 + r);
  chemin.lineTo(x1, y1 - r);
  chemin.quadraticCurveTo(x1, y1, x1 - r, y1);
  chemin.lineTo(x0 + r, y1);
  chemin.quadraticCurveTo(x0, y1, x0, y1 - r);
  chemin.lineTo(x0, y0 + r);
  chemin.quadraticCurveTo(x0, y0, x0 + r, y0);
}

// Une bobine aimantée : un anneau allongé (comme une piste de stade), plat.
// Dessinée dans le plan (x = le long du faisceau, y = vers l'extérieur).
function creerGeometrieBobine() {
  const forme = new THREE.Shape();
  const demi = LONGUEUR_BOBINE / 2;
  rectangleArrondi(forme, -demi, R_BOBINE_INT, demi, R_BOBINE_EXT, 0.04);
  const trou = new THREE.Path();
  rectangleArrondi(trou, -demi + 0.018, R_BOBINE_INT + 0.016, demi - 0.018, R_BOBINE_EXT - 0.016, 0.022);
  forme.holes.push(trou);
  const epaisseur = 0.012;
  const geometrie = new THREE.ExtrudeGeometry(forme, {
    depth: epaisseur, curveSegments: 10,
    bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1,
  });
  geometrie.translate(0, 0, -epaisseur / 2);
  return geometrie;
}

export function creerHiggs() {
  const groupe = new THREE.Group();
  groupe.name = 'higgs';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // Tout le détecteur est rangé autour de son axe (le faisceau)
  const detecteur = new THREE.Group();
  detecteur.position.y = Y_AXE;
  contenu.add(detecteur);

  // --- Matériaux ---
  const aluminium = materiau('aluminium');
  const peintureBleue = copieMateriau('acierBrosse', { color: 0x74818f, metalness: 0.5, roughness: 0.5 });
  const peintureOcre = copieMateriau('plastiqueMat', { color: 0xa8955e, roughness: 0.55 }); // garde-corps

  // --- Les couches internes, en coupe ---
  for (const [rIn, rOut, longueur, nom] of COUCHES) {
    detecteur.add(creerCouche(rIn, rOut, longueur, materiau(nom)));
  }

  // --- Le tube du faisceau, qui traverse tout le détecteur ---
  const tubeFaisceau = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2 * DEPART_PARTICULES, 16), materiau('chrome'));
  tubeFaisceau.rotation.z = Math.PI / 2;
  detecteur.add(tubeFaisceau);

  // --- Les huit bobines aimantées, réparties autour de l'axe comme les rayons d'une roue ---
  const geometrieBobine = creerGeometrieBobine();
  for (let k = 0; k < NOMBRE_BOBINES; k++) {
    const bobine = new THREE.Mesh(geometrieBobine, aluminium);
    bobine.rotation.x = Math.PI / NOMBRE_BOBINES + (k / NOMBRE_BOBINES) * Math.PI * 2;
    detecteur.add(bobine);
  }
  // Des entretoises entre les bobines (de petites poutres bleu-gris, à mi-longueur)
  const geometrieEntretoise = new RoundedBoxGeometry(0.03, 0.012, 0.12, 2, 0.003);
  for (let k = 0; k < NOMBRE_BOBINES; k++) {
    const angle = ((k + 1) / NOMBRE_BOBINES) * Math.PI * 2; // entre deux bobines
    for (const x of [-0.2, 0.2]) {
      const entretoise = new THREE.Mesh(geometrieEntretoise, peintureBleue);
      const r = R_BOBINE_EXT - 0.012;
      entretoise.position.set(x, Math.cos(angle) * r, Math.sin(angle) * r);
      entretoise.rotation.x = angle;
      detecteur.add(entretoise);
    }
  }

  // --- Les deux "roues" d'extrémité (chambres à muons), en coupe elles aussi ---
  for (const cote of [-1, 1]) {
    const roue = creerCouche(0.075, R_BOBINE_EXT - 0.005, 0.014, peintureBleue);
    roue.position.x = cote * X_ROUES;
    detecteur.add(roue);
  }

  // --- Le berceau : deux longerons et trois traverses en poutres bleu-gris ---
  const basDetecteur = Y_AXE - R_BOBINE_EXT * Math.cos(Math.PI / NOMBRE_BOBINES) - 0.004;
  for (const z of [-0.13, 0.13]) {
    const longeron = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.03, 0.04, 2, 0.005), peintureBleue);
    longeron.position.set(0, 0.015, z);
    contenu.add(longeron);
  }
  for (const x of [-0.3, 0, 0.3]) {
    const hauteur = basDetecteur - 0.03;
    const traverse = new THREE.Mesh(new RoundedBoxGeometry(0.04, hauteur, 0.3, 2, 0.005), peintureBleue);
    traverse.position.set(x, 0.03 + hauteur / 2, 0);
    contenu.add(traverse);
  }

  // --- La passerelle, sur le côté avant, avec son garde-corps et son échelle ---
  const yPasserelle = 0.16;
  const zPasserelle = R_BOBINE_EXT + 0.04;
  const plancher = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.006, 0.05, 2, 0.002), aluminium);
  plancher.position.set(-0.06, yPasserelle, zPasserelle);
  contenu.add(plancher);
  // Les consoles qui tiennent la passerelle contre le détecteur
  for (const x of [-0.28, 0.16]) {
    const console = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.012, 0.075, 1, 0.003), peintureBleue);
    console.position.set(x, yPasserelle - 0.008, zPasserelle - 0.035);
    contenu.add(console);
  }
  const geometriePoteau = new THREE.CylinderGeometry(0.0018, 0.0018, 0.05, 6);
  for (let i = 0; i <= 6; i++) {
    const poteau = new THREE.Mesh(geometriePoteau, peintureOcre);
    poteau.position.set(-0.33 + i * 0.09, yPasserelle + 0.025, zPasserelle + 0.022);
    contenu.add(poteau);
  }
  const rampe = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.56, 6), peintureOcre);
  rampe.rotation.z = Math.PI / 2;
  rampe.position.set(-0.06, yPasserelle + 0.05, zPasserelle + 0.022);
  contenu.add(rampe);
  // L'échelle, du sol jusqu'à la passerelle
  const xEchelle = 0.25;
  for (const dx of [-0.014, 0.014]) {
    const montant = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, yPasserelle + 0.04, 6), peintureOcre);
    montant.position.set(xEchelle + dx, (yPasserelle + 0.04) / 2, zPasserelle + 0.02);
    contenu.add(montant);
  }
  const geometrieBarreau = new THREE.CylinderGeometry(0.0012, 0.0012, 0.028, 6);
  for (let i = 1; i <= 7; i++) {
    const barreau = new THREE.Mesh(geometrieBarreau, peintureOcre);
    barreau.rotation.z = Math.PI / 2;
    barreau.position.set(xEchelle, i * 0.022, zPasserelle + 0.02);
    contenu.add(barreau);
  }

  // --- La collision : deux particules, un petit éclat, et des traces fines ---
  const materiauParticule = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0.6 });
  for (const nom of ['particule-gauche', 'particule-droite']) {
    const particule = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), materiauParticule);
    particule.name = nom;
    detecteur.add(particule);
  }
  const eclat = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe2b0, emissiveIntensity: 0, transparent: true, opacity: 0 })
  );
  eclat.name = 'eclat';
  detecteur.add(eclat);

  // Les traces : des tubes fins et courbes (les particules chargées tournent dans l'aimant).
  // Elles partent surtout vers le quart ouvert, pour bien se voir. Deux teintes sobres.
  const materiauxTraces = [
    new THREE.MeshStandardMaterial({ color: 0xf2d29a, emissive: 0xc8963c, emissiveIntensity: 0.4, transparent: true, opacity: 0, depthWrite: false }),
    new THREE.MeshStandardMaterial({ color: 0xbcd5df, emissive: 0x5d8ea3, emissiveIntensity: 0.4, transparent: true, opacity: 0, depthWrite: false }),
  ];
  const hasard = hasardFixe(2012);
  for (let k = 0; k < NOMBRE_TRACES; k++) {
    const angle = 0.15 + hasard() * 1.25;         // vers le haut et l'avant (le quart ouvert)
    const longueur = 0.16 + hasard() * 0.12;
    const courbure = (hasard() - 0.5) * 1.4;      // dans un sens ou dans l'autre
    const derive = (hasard() - 0.5) * 0.3;        // un peu vers la gauche ou la droite
    const points = [];
    for (let i = 0; i <= 8; i++) {
      const s = i / 8;
      const a = angle + courbure * s * s;
      const r = longueur * s;
      points.push(new THREE.Vector3(derive * s, Math.cos(a) * r, Math.sin(a) * r));
    }
    const geometrie = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.0016, 5, false);
    const trace = new THREE.Mesh(geometrie, materiauxTraces[k % 2]);
    trace.name = 'trace' + k;
    trace.userData.total = geometrie.index.count; // pour la dessiner petit à petit
    detecteur.add(trace);
  }

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation (toutes les 6 s) : deux particules glissent le long du faisceau et se rencontrent
// au centre ; un petit éclat, puis quelques traces fines se dessinent, restent, et s'effacent.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const apres = t - T_COLLISION; // temps depuis la collision (négatif avant)

  // 1. Les particules : de x = ±0,46 jusqu'au centre, puis elles disparaissent
  const avance = Math.min(t / T_COLLISION, 1);
  const x = DEPART_PARTICULES * (1 - avance * avance);
  const gauche = objet.getObjectByName('particule-gauche');
  const droite = objet.getObjectByName('particule-droite');
  if (gauche && droite) {
    gauche.position.x = -x;
    droite.position.x = x;
    gauche.visible = droite.visible = apres < 0;
  }

  // 2. L'éclat de la collision : bref et discret
  const eclat = objet.getObjectByName('eclat');
  if (eclat) {
    const flash = apres >= 0 ? Math.exp(-apres * 5) : 0;
    eclat.material.opacity = flash;
    eclat.material.emissiveIntensity = 1.2 * flash;
    eclat.scale.setScalar(1 + flash);
  }

  // 3. Les traces se dessinent du centre vers l'extérieur, puis s'effacent
  const pousse = apres < 0 ? 0 : Math.min(apres / DUREE_POUSSEE, 1);
  const efface = Math.min(Math.max((t - T_EFFACEMENT) / DUREE_EFFACEMENT, 0), 1);
  const opacite = apres < 0 ? 0 : 0.75 * (1 - efface);
  for (let k = 0; k < NOMBRE_TRACES; k++) {
    const trace = objet.getObjectByName('trace' + k);
    if (!trace) continue;
    // On ne dessine qu'une partie du tube (par tranches de 30 indices = un anneau du tube)
    const morceaux = Math.floor((trace.userData.total / 30) * (1 - (1 - pousse) ** 2));
    trace.geometry.setDrawRange(0, morceaux * 30);
    if (k < 2) trace.material.opacity = opacite; // trace0 et trace1 : une par matériau
  }
}
