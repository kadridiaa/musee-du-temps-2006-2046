import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materiau, copieMateriau } from './materiaux.js';

// Les vaccins à ARN contre le Covid-19, 2020 : en moins d'un an, des vaccins d'un type
// nouveau (ARN messager). Cette découverte a valu le prix Nobel 2023 à Katalin Karikó
// et Drew Weissman.
//
// On montre le vaccin (pas le virus, pas de seringue) : un plateau de conservation
// ultra-froide en acier givré, avec un croisillon de rangement et des flacons de verre
// (liquide laiteux, capsules en aluminium serties, bouchons en plastique, étiquettes
// imprimées). L'un d'eux a été sorti : plus grand, il est posé sur un support transparent,
// avec l'étiquette "ARNm · 2020" ; un fin brin d'ARN doré flotte au-dessus.
// Un brouillard de froid très léger s'échappe du plateau.

// --- Le plateau (en mètres) ---
const LARGEUR_PLATEAU = 0.64;
const PROFONDEUR_PLATEAU = 0.42;
const HAUTEUR_PLATEAU = 0.07;
const EPAISSEUR_PAROI = 0.008;
const EPAISSEUR_FOND = 0.008;

// --- La grille de petits flacons : 7 colonnes × 5 rangées, sans celui du milieu ---
const COLONNES = 7;
const RANGEES = 5;
const ECART_X = 0.085;
const ECART_Z = 0.077;
// Une couleur de bouchon par rangée (plastique mat, tons sobres et désaturés)
const COULEURS_BOUCHONS = [0x7e6c96, 0x5f7790, 0x9a5d55, 0xb08a5a, 0x7e6c96];

// --- Le grand flacon, sur son support ---
const HAUT_SUPPORT = 0.3;
const ECHELLE_GRAND = 2.6;       // le grand flacon est 2,6 fois plus grand qu'un petit

// --- Le brin d'ARN ---
const Y_ARN = 0.56;              // bas du brin
const HAUTEUR_ARN = 0.27;
const RAYON_ARN = 0.05;
const TOURS_ARN = 2.5;
const PERLES_ARN = 64;           // le brin est un chapelet de petites perles
const PAS_BASES = 3;             // une "base" (petit bâtonnet) toutes les 3 perles

// --- Le brouillard ---
const NOMBRE_BRUME = 22;
const DUREE_BRUME = 7;           // durée de vie d'une bouffée (en secondes)

// Petit hasard "fixe", calculé sans rien créer (utilisable dans animer)
function hasard(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Transforme une liste [x, y] en points pour LatheGeometry (avec une échelle)
const profil = (points, echelle) => points.map(([x, y]) => new THREE.Vector2(x * echelle, y * echelle));

// Le profil d'un petit flacon (rayon 2 cm, hauteur 5 cm), tracé de l'extérieur vers l'intérieur :
// le verre a une vraie épaisseur (1,5 mm), avec un fond légèrement bombé vers l'intérieur.
const PROFIL_VERRE = [
  [0, 0.0028], [0.016, 0.0006], [0.0192, 0.0016], [0.02, 0.005], [0.02, 0.035],
  [0.0188, 0.0405], [0.0125, 0.0448], [0.009, 0.0465], [0.009, 0.0482], [0.0106, 0.0486],
  // l'intérieur, en redescendant
  [0.0075, 0.0482], [0.0075, 0.0462], [0.011, 0.0442], [0.0172, 0.0402], [0.0185, 0.0352],
  [0.0185, 0.0052], [0.0175, 0.0032], [0, 0.0042],
];
const PROFIL_LIQUIDE = [[0, 0.0043], [0.0176, 0.0034], [0.0183, 0.0052], [0.0183, 0.021], [0, 0.021]];
// La capsule en aluminium serti : elle entoure le col et se replie sur le dessus
const PROFIL_CAPSULE = [
  [0.0098, 0.0462], [0.0112, 0.0462], [0.0117, 0.0478], [0.0117, 0.0545],
  [0.0111, 0.0558], [0.0085, 0.0562], [0.0082, 0.0555],
];
// Le bouchon "flip-off" en plastique, aux bords arrondis
const PROFIL_BOUCHON = [
  [0, 0.0556], [0.0119, 0.0556], [0.0124, 0.0564], [0.0125, 0.0602], [0.0119, 0.0612], [0, 0.0612],
];

// Dessine l'étiquette imprimée des petits flacons (texte de lot, sans marque)
function creerTextureEtiquettePetite() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7f6f2';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#7e6c96';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillStyle = '#3a3a40';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('ARNm', 70, 44);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = '#6a6a70';
  ctx.fillText('LOT 2020-12 · 0,3 mL', 70, 70);
  // Un petit code-barres
  for (let x = 196; x < 240; x += 3) ctx.fillRect(x, 30, (x * 7) % 3 === 0 ? 2 : 1, 40);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine l'étiquette du grand flacon : "ARNm · 2020", sans aucune marque de laboratoire
function creerTextureEtiquetteGrande() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8f7f3';
  ctx.fillRect(0, 0, 1024, 320);
  ctx.fillStyle = '#7e6c96';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillStyle = '#2c2c33';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 110px Georgia, serif';
  ctx.fillText('ARNm · 2020', 512, 150, 860);
  ctx.font = '36px Arial, sans-serif';
  ctx.fillStyle = '#5c5c66';
  ctx.fillText('suspension injectable · conserver à −70 °C', 512, 250, 860);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine le givre : de petites taches blanches irrégulières sur l'acier
function creerTextureGivre() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4d9de';
  ctx.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2200; k++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + hasard(k) * 0.45})`;
    ctx.beginPath();
    ctx.arc(hasard(k + 0.3) * 512, hasard(k + 0.7) * 512, 0.6 + hasard(k + 0.9) * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

// Dessine un rectangle aux coins arrondis dans une forme (ou un trou)
function rectangleArrondi(chemin, largeur, profondeur, r) {
  const x0 = -largeur / 2, x1 = largeur / 2, y0 = -profondeur / 2, y1 = profondeur / 2;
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

// Fabrique les géométries d'un flacon (partagées par tous les flacons de la même taille)
function geometriesFlacon(echelle, segments) {
  return {
    verre: new THREE.LatheGeometry(profil(PROFIL_VERRE, echelle), segments),
    liquide: new THREE.LatheGeometry(profil(PROFIL_LIQUIDE, echelle), segments),
    capsule: new THREE.LatheGeometry(profil(PROFIL_CAPSULE, echelle), segments),
    bouchon: new THREE.LatheGeometry(profil(PROFIL_BOUCHON, echelle), segments),
    // L'étiquette : un morceau de cylindre collé sur le verre, face au visiteur
    etiquette: new THREE.CylinderGeometry(0.0202 * echelle, 0.0202 * echelle, 0.021 * echelle, segments, 1, true, -1.3, 2.6),
  };
}

// Assemble un flacon à partir de ses géométries et de ses matériaux. Origine : au centre du fond.
function creerFlacon(geometries, materiaux, materiauBouchon, materiauEtiquette, echelle) {
  const flacon = new THREE.Group();
  flacon.add(new THREE.Mesh(geometries.verre, materiaux.verre));
  flacon.add(new THREE.Mesh(geometries.liquide, materiaux.liquide));
  flacon.add(new THREE.Mesh(geometries.capsule, materiaux.alu));
  flacon.add(new THREE.Mesh(geometries.bouchon, materiauBouchon));
  const etiquette = new THREE.Mesh(geometries.etiquette, materiauEtiquette);
  etiquette.position.y = 0.0185 * echelle;
  flacon.add(etiquette);
  return flacon;
}

export function creerCovid() {
  const groupe = new THREE.Group();
  groupe.name = 'covid';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux ---
  const acierGivre = new THREE.MeshStandardMaterial({
    map: creerTextureGivre(), metalness: 0.55, roughness: 0.55, roughnessMap: materiau('acierBrosse').roughnessMap,
  });
  const materiaux = {
    verre: copieMateriau('verre', { thickness: 0.0015 }),
    liquide: new THREE.MeshPhysicalMaterial({ // suspension blanc cassé, laiteuse
      color: 0xf3efe6, roughness: 0.35, transmission: 0.25, thickness: 0.02, ior: 1.34,
    }),
    alu: copieMateriau('aluminium', { side: THREE.DoubleSide }),
  };
  const plastiqueBlanc = copieMateriau('plastiqueMat', { color: 0xe9e7e1, roughness: 0.75 });
  const etiquettePetite = new THREE.MeshStandardMaterial({ map: creerTextureEtiquettePetite(), roughness: 0.7 });

  // --- Le plateau : des parois aux coins arrondis (une forme "anneau" étirée vers le haut) ---
  const forme = new THREE.Shape();
  rectangleArrondi(forme, LARGEUR_PLATEAU, PROFONDEUR_PLATEAU, 0.022);
  const interieur = new THREE.Path();
  rectangleArrondi(interieur, LARGEUR_PLATEAU - 2 * EPAISSEUR_PAROI, PROFONDEUR_PLATEAU - 2 * EPAISSEUR_PAROI, 0.015);
  forme.holes.push(interieur);
  const parois = new THREE.Mesh(
    new THREE.ExtrudeGeometry(forme, {
      depth: HAUTEUR_PLATEAU - 0.003, curveSegments: 8,
      bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.001, bevelSegments: 2,
    }),
    acierGivre
  );
  parois.rotation.x = -Math.PI / 2; // l'étirement monte vers le haut
  parois.position.y = 0.0015;
  contenu.add(parois);
  const fond = new THREE.Mesh(
    new RoundedBoxGeometry(LARGEUR_PLATEAU - 0.004, EPAISSEUR_FOND, PROFONDEUR_PLATEAU - 0.004, 2, 0.003),
    acierGivre
  );
  fond.position.y = EPAISSEUR_FOND / 2;
  contenu.add(fond);
  // Deux poignées en fil d'acier, sur les petits côtés (demi-anneaux)
  for (const cote of [-1, 1]) {
    const poignee = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0035, 10, 24, Math.PI), materiau('acierBrosse'));
    poignee.rotation.set(-Math.PI / 2, 0, cote > 0 ? -Math.PI / 2 : Math.PI / 2);
    poignee.position.set(cote * (LARGEUR_PLATEAU / 2), HAUTEUR_PLATEAU * 0.7, 0);
    contenu.add(poignee);
  }

  // --- Le croisillon de rangement en plastique blanc, entre les flacons ---
  const hauteurCroisillon = 0.028;
  for (let r = 0; r <= RANGEES; r++) {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(COLONNES * ECART_X, hauteurCroisillon, 0.0015), plastiqueBlanc);
    plaque.position.set(0, EPAISSEUR_FOND + hauteurCroisillon / 2, (r - RANGEES / 2) * ECART_Z);
    contenu.add(plaque);
  }
  for (let c = 0; c <= COLONNES; c++) {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.0015, hauteurCroisillon, RANGEES * ECART_Z), plastiqueBlanc);
    plaque.position.set((c - COLONNES / 2) * ECART_X, EPAISSEUR_FOND + hauteurCroisillon / 2, 0);
    contenu.add(plaque);
  }

  // --- La grille de petits flacons (la case du milieu est vide : c'est le flacon sorti) ---
  const geometriesPetites = geometriesFlacon(1, 14); // 14 côtés suffisent pour de petits flacons (léger)
  const bouchons = COULEURS_BOUCHONS.map((couleur) => copieMateriau('plastiqueMat', { color: couleur, roughness: 0.55 }));
  for (let r = 0; r < RANGEES; r++) {
    for (let c = 0; c < COLONNES; c++) {
      if (r === (RANGEES - 1) / 2 && c === (COLONNES - 1) / 2) continue;
      const flacon = creerFlacon(geometriesPetites, materiaux, bouchons[r], etiquettePetite, 1);
      flacon.position.set((c - (COLONNES - 1) / 2) * ECART_X, EPAISSEUR_FOND, (r - (RANGEES - 1) / 2) * ECART_Z);
      contenu.add(flacon);
    }
  }

  // --- Le support transparent, dans la case vide, et le grand flacon dessus ---
  const support = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.034, HAUT_SUPPORT - 0.008 - EPAISSEUR_FOND, 40),
    copieMateriau('verre', { thickness: 0.05, roughness: 0.08 })
  );
  support.position.y = EPAISSEUR_FOND + (HAUT_SUPPORT - 0.008 - EPAISSEUR_FOND) / 2;
  contenu.add(support);
  const plateauSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 48), materiau('aluminium'));
  plateauSupport.position.y = HAUT_SUPPORT - 0.004;
  contenu.add(plateauSupport);

  const grandFlacon = creerFlacon(
    geometriesFlacon(ECHELLE_GRAND, 48), materiaux, bouchons[0],
    new THREE.MeshStandardMaterial({ map: creerTextureEtiquetteGrande(), roughness: 0.65 }),
    ECHELLE_GRAND
  );
  grandFlacon.name = 'flacon';
  grandFlacon.position.y = HAUT_SUPPORT;
  contenu.add(grandFlacon);

  // --- Le brin d'ARN : une seule spirale (simple brin), discrètement dorée ---
  const or = copieMateriau('orBrosse', { color: 0xe9d9b2, roughness: 0.45 }); // un or pâle et satiné, discret
  const brin = new THREE.Group();
  brin.name = 'brin';
  brin.position.y = Y_ARN;
  contenu.add(brin);
  const geometriePerle = new THREE.SphereGeometry(0.006, 8, 5);
  // Les "bases" (les lettres de l'ARN) : de petits bâtonnets tournés vers l'extérieur
  const geometrieBase = new THREE.CylinderGeometry(0.0025, 0.0025, 0.02, 6);
  for (let i = 0; i < PERLES_ARN; i++) {
    const perle = new THREE.Mesh(geometriePerle, or);
    perle.name = 'perle' + i;
    brin.add(perle);
    if (i % PAS_BASES === 0) {
      const base = new THREE.Group(); // pivote pour pointer vers l'extérieur de la spirale
      base.name = 'base' + i;
      brin.add(base);
      const baton = new THREE.Mesh(geometrieBase, or);
      baton.rotation.z = Math.PI / 2; // couché le long de x
      baton.position.x = 0.012;
      base.add(baton);
    }
  }

  // --- Le brouillard de froid : des bouffées blanches très légères ---
  const geometrieBrume = new THREE.SphereGeometry(0.03, 10, 6);
  for (let k = 0; k < NOMBRE_BRUME; k++) {
    const bouffee = new THREE.Mesh(
      geometrieBrume,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0, depthWrite: false })
    );
    bouffee.name = 'brume' + k;
    contenu.add(bouffee);
  }

  animer(groupe, 0); // met tout en place pour le départ (y compris les bouffées invisibles)

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : le brouillard s'échappe doucement du plateau, le brin d'ARN ondule et tourne
// lentement, le grand flacon pivote doucement sur lui-même.
export function animer(objet, temps) {
  // 1. Le grand flacon pivote doucement (un tour en 40 s environ)
  const flacon = objet.getObjectByName('flacon');
  if (flacon) flacon.rotation.y = temps * 0.16;

  // 2. Le brin d'ARN tourne lentement, et une vague le parcourt doucement
  const brin = objet.getObjectByName('brin');
  if (brin) brin.rotation.y = -temps * 0.18;
  for (let i = 0; i < PERLES_ARN; i++) {
    const u = i / (PERLES_ARN - 1);                 // de 0 (bas) à 1 (haut)
    const angle = u * TOURS_ARN * Math.PI * 2;
    const rayon = RAYON_ARN * (1 + 0.15 * Math.sin(u * 8 - temps * 0.9));
    const decalage = 0.008 * Math.sin(u * 5 + temps * 0.5);
    const x = Math.cos(angle) * rayon + decalage;
    const y = u * HAUTEUR_ARN;
    const z = Math.sin(angle) * rayon;
    const perle = objet.getObjectByName('perle' + i);
    if (perle) perle.position.set(x, y, z);
    const base = objet.getObjectByName('base' + i);
    if (base) {
      base.position.set(x, y, z);
      base.rotation.y = -angle; // pointe vers l'extérieur de la spirale
    }
  }

  // 3. Le brouillard : chaque bouffée naît au-dessus du plateau, monte doucement,
  //    grossit et s'efface, puis renaît ailleurs
  for (let k = 0; k < NOMBRE_BRUME; k++) {
    const bouffee = objet.getObjectByName('brume' + k);
    if (!bouffee) continue;
    const vie = temps / DUREE_BRUME + k / NOMBRE_BRUME;
    const cycle = Math.floor(vie);
    const p = vie - cycle;                          // de 0 à 1 pendant la vie de la bouffée
    const x0 = (hasard(k * 7.1 + cycle * 3.3) - 0.5) * (LARGEUR_PLATEAU - 0.16);
    const z0 = (hasard(k * 4.7 + cycle * 9.1) - 0.5) * (PROFONDEUR_PLATEAU - 0.16);
    bouffee.position.set(x0 * (1 + 0.1 * p), HAUTEUR_PLATEAU + 0.004 + p * 0.07, z0 * (1 + 0.1 * p));
    bouffee.scale.set(0.6 + p * 0.9, 0.45 + p * 0.5, 0.6 + p * 0.9);
    bouffee.material.opacity = 0.16 * Math.sin(Math.PI * p); // très léger
  }
}
