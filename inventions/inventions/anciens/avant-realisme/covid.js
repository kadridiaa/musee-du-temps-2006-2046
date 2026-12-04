import * as THREE from 'three';

// Les vaccins à ARN contre le Covid-19, 2020 : en moins d'un an, des vaccins d'un type
// nouveau (ARN messager). Cette découverte a valu le prix Nobel 2023 à Katalin Karikó
// et Drew Weissman.
//
// On montre le vaccin (pas le virus, pas de seringue) : un plateau de conservation
// ultra-froide en acier givré rempli de petits flacons. L'un d'eux a été sorti : il est
// posé plus haut sur un support transparent, avec son étiquette "ARNm · 2020", et un fin
// brin d'ARN doré flotte au-dessus. Un léger brouillard de froid s'échappe du plateau.
// Uniquement des formes de base.

// --- Le plateau (en mètres) ---
const LARGEUR_PLATEAU = 0.66;
const PROFONDEUR_PLATEAU = 0.44;
const HAUTEUR_PLATEAU = 0.07;
const EPAISSEUR_PAROI = 0.01;

// --- La grille de petits flacons : 7 colonnes × 5 rangées, sans celui du milieu ---
const COLONNES = 7;
const RANGEES = 5;
const ECART_X = 0.09;
const ECART_Z = 0.08;
const RAYON_PETIT = 0.024;
const HAUTEUR_PETIT = 0.058;
// Une couleur de bouchon par rangée (plastique mat, tons sobres)
const COULEURS_BOUCHONS = [0x8a6fae, 0x5b84b1, 0xb9604f, 0xd39a55, 0x8a6fae];

// --- Le grand flacon, sur son support ---
const HAUT_SUPPORT = 0.3;
const RAYON_FLACON = 0.055;
const HAUTEUR_FLACON = 0.15;

// --- Le brin d'ARN ---
const Y_ARN = 0.58;               // bas du brin
const HAUTEUR_ARN = 0.28;
const RAYON_ARN = 0.055;
const TOURS_ARN = 2.5;
const PERLES_ARN = 70;            // le brin est un chapelet de petites perles
const PAS_BASES = 3;              // une "base" (petit bâtonnet) toutes les 3 perles

// --- Le brouillard ---
const NOMBRE_BRUME = 34;
const DUREE_BRUME = 4;            // durée de vie d'une bouffée (en secondes)

// Petit hasard "fixe", calculé sans rien créer (utilisable dans animer)
function hasard(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Dessine l'étiquette du grand flacon (sans aucune marque de laboratoire)
function creerTextureEtiquette() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(0, 0, 1024, 320);
  // Une bande de couleur en haut, comme sur les vraies étiquettes
  ctx.fillStyle = '#8a6fae';
  ctx.fillRect(0, 0, 1024, 42);
  ctx.fillStyle = '#2a2a33';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 120px Georgia, serif';
  ctx.fillText('ARNm · 2020', 512, 160, 900);
  ctx.font = '40px Arial, sans-serif';
  ctx.fillStyle = '#5c5c66';
  ctx.fillText('suspension injectable · conserver à −70 °C', 512, 262, 900);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Fabrique un flacon : corps en verre, liquide blanc laiteux, col, capsule en alu et bouchon coloré.
// Origine : au centre du fond du flacon.
function creerFlacon(rayon, hauteur, couleurBouchon, materiaux) {
  const flacon = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, hauteur, 32), materiaux.verre);
  corps.position.y = hauteur / 2;
  flacon.add(corps);
  // Le liquide, un peu plus étroit que le verre, jusqu'à la moitié
  const liquide = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 0.88, rayon * 0.88, hauteur * 0.5, 32), materiaux.liquide);
  liquide.position.y = hauteur * 0.25 + rayon * 0.06;
  flacon.add(liquide);
  // L'épaule (le haut arrondi) : une demi-sphère aplatie
  const epaule = new THREE.Mesh(new THREE.SphereGeometry(rayon, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), materiaux.verre);
  epaule.scale.y = 0.35;
  epaule.position.y = hauteur;
  flacon.add(epaule);
  // Le col, la capsule en aluminium serti, le bouchon en plastique
  const col = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 0.42, rayon * 0.42, rayon * 0.5, 24), materiaux.verre);
  col.position.y = hauteur + rayon * 0.35 + rayon * 0.2;
  flacon.add(col);
  const capsule = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 0.56, rayon * 0.56, rayon * 0.42, 24), materiaux.alu);
  capsule.position.y = hauteur + rayon * 0.35 + rayon * 0.55;
  flacon.add(capsule);
  const bouchon = new THREE.Mesh(
    new THREE.CylinderGeometry(rayon * 0.6, rayon * 0.6, rayon * 0.25, 24),
    new THREE.MeshStandardMaterial({ color: couleurBouchon, roughness: 0.55 })
  );
  bouchon.position.y = hauteur + rayon * 0.35 + rayon * 0.88;
  flacon.add(bouchon);
  return flacon;
}

export function creerCovid() {
  const groupe = new THREE.Group();
  groupe.name = 'covid';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux sobres ---
  const acier = new THREE.MeshStandardMaterial({ color: 0xe6eaee, metalness: 0.3, roughness: 0.45, emissive: 0x1c2026, emissiveIntensity: 0.3 });
  const givre = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 1, transparent: true, opacity: 0.7 });
  const materiaux = {
    verre: new THREE.MeshStandardMaterial({
      color: 0xeaf4f7, metalness: 0.05, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false,
    }),
    liquide: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4, transparent: true, opacity: 0.85 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xdfe3e7, metalness: 0.35, roughness: 0.3 }),
  };

  // --- Le plateau : une boîte ouverte (un fond et quatre parois) ---
  const fond = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_PLATEAU, EPAISSEUR_PAROI, PROFONDEUR_PLATEAU), acier);
  fond.position.y = EPAISSEUR_PAROI / 2;
  contenu.add(fond);
  for (const cote of [-1, 1]) {
    // Parois avant et arrière, puis gauche et droite
    const longue = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_PLATEAU, HAUTEUR_PLATEAU, EPAISSEUR_PAROI), acier);
    longue.position.set(0, HAUTEUR_PLATEAU / 2, cote * (PROFONDEUR_PLATEAU / 2 - EPAISSEUR_PAROI / 2));
    contenu.add(longue);
    const courte = new THREE.Mesh(new THREE.BoxGeometry(EPAISSEUR_PAROI, HAUTEUR_PLATEAU, PROFONDEUR_PLATEAU), acier);
    courte.position.set(cote * (LARGEUR_PLATEAU / 2 - EPAISSEUR_PAROI / 2), HAUTEUR_PLATEAU / 2, 0);
    contenu.add(courte);
    // Le givre déposé sur le haut des parois : une fine couche blanche
    const givreLong = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_PLATEAU + 0.004, 0.005, EPAISSEUR_PAROI + 0.004), givre);
    givreLong.position.set(0, HAUTEUR_PLATEAU + 0.0025, longue.position.z);
    contenu.add(givreLong);
    const givreCourt = new THREE.Mesh(new THREE.BoxGeometry(EPAISSEUR_PAROI + 0.004, 0.005, PROFONDEUR_PLATEAU + 0.004), givre);
    givreCourt.position.set(courte.position.x, HAUTEUR_PLATEAU + 0.0025, 0);
    contenu.add(givreCourt);
  }
  // Deux poignées sur les côtés
  for (const cote of [-1, 1]) {
    const poignee = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.16), acier);
    poignee.position.set(cote * (LARGEUR_PLATEAU / 2 + 0.006), HAUTEUR_PLATEAU * 0.65, 0);
    contenu.add(poignee);
  }
  // Une plaque de givre au fond, entre les flacons
  const givreFond = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_PLATEAU - 2 * EPAISSEUR_PAROI, 0.003, PROFONDEUR_PLATEAU - 2 * EPAISSEUR_PAROI),
    givre
  );
  givreFond.position.y = EPAISSEUR_PAROI + 0.0015;
  contenu.add(givreFond);

  // --- La grille de petits flacons (la case du milieu est vide : c'est le flacon sorti) ---
  const yFondPlateau = EPAISSEUR_PAROI + 0.003;
  for (let r = 0; r < RANGEES; r++) {
    for (let c = 0; c < COLONNES; c++) {
      if (r === (RANGEES - 1) / 2 && c === (COLONNES - 1) / 2) continue;
      const flacon = creerFlacon(RAYON_PETIT, HAUTEUR_PETIT, COULEURS_BOUCHONS[r], materiaux);
      flacon.position.set((c - (COLONNES - 1) / 2) * ECART_X, yFondPlateau, (r - (RANGEES - 1) / 2) * ECART_Z);
      contenu.add(flacon);
    }
  }

  // --- Le support transparent, dans la case vide, et le grand flacon dessus ---
  const support = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, HAUT_SUPPORT - yFondPlateau, 32),
    new THREE.MeshStandardMaterial({
      color: 0xf2f8fa, metalness: 0.05, roughness: 0.08, transparent: true, opacity: 0.45, depthWrite: false,
    })
  );
  support.position.y = (HAUT_SUPPORT + yFondPlateau) / 2;
  contenu.add(support);
  const plateauSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.008, 40), materiaux.alu);
  plateauSupport.position.y = HAUT_SUPPORT - 0.004;
  contenu.add(plateauSupport);

  const grandFlacon = creerFlacon(RAYON_FLACON, HAUTEUR_FLACON, 0x8a6fae, materiaux);
  grandFlacon.name = 'flacon';
  grandFlacon.position.y = HAUT_SUPPORT;
  contenu.add(grandFlacon);
  // L'étiquette : un morceau de cylindre collé sur le verre, face au visiteur au départ
  const arcEtiquette = 2.4;
  const etiquette = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_FLACON + 0.001, RAYON_FLACON + 0.001, 0.07, 48, 1, true, -arcEtiquette / 2, arcEtiquette),
    new THREE.MeshStandardMaterial({ map: creerTextureEtiquette(), roughness: 0.6 })
  );
  etiquette.position.y = HAUTEUR_FLACON * 0.45;
  grandFlacon.add(etiquette);

  // --- Le brin d'ARN : une seule spirale (simple brin), discrètement dorée ---
  const or = new THREE.MeshStandardMaterial({
    color: 0xe3cb8a, metalness: 0.3, roughness: 0.35, emissive: 0x3a2c08, emissiveIntensity: 0.35,
  });
  const brin = new THREE.Group();
  brin.name = 'brin';
  brin.position.y = Y_ARN;
  contenu.add(brin);
  const geometriePerle = new THREE.SphereGeometry(0.0065, 10, 8);
  // Les "bases" (les lettres de l'ARN) : de petits bâtonnets tournés vers l'extérieur
  const geometrieBase = new THREE.CylinderGeometry(0.0028, 0.0028, 0.022, 6);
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
      baton.position.x = 0.013;
      base.add(baton);
    }
  }

  // --- Le brouillard de froid : des bouffées blanches qui montent du plateau ---
  for (let k = 0; k < NOMBRE_BRUME; k++) {
    const bouffee = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 12, 8),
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

// Animation : le brouillard s'échappe du plateau, le brin d'ARN ondule et tourne,
// le grand flacon pivote doucement sur lui-même.
export function animer(objet, temps) {
  // 1. Le grand flacon pivote doucement (un tour en 25 s environ)
  const flacon = objet.getObjectByName('flacon');
  if (flacon) flacon.rotation.y = temps * 0.25;

  // 2. Le brin d'ARN tourne lentement, et une vague le parcourt (le rayon de la spirale
  //    gonfle et dégonfle, et le brin se balance un peu)
  const brin = objet.getObjectByName('brin');
  if (brin) brin.rotation.y = -temps * 0.3;
  for (let i = 0; i < PERLES_ARN; i++) {
    const u = i / (PERLES_ARN - 1);                 // de 0 (bas) à 1 (haut)
    const angle = u * TOURS_ARN * Math.PI * 2;
    const rayon = RAYON_ARN * (1 + 0.22 * Math.sin(u * 9 - temps * 1.6));
    const decalage = 0.012 * Math.sin(u * 5 + temps * 0.9); // le brin se balance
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
    const vie = (temps / DUREE_BRUME + k / NOMBRE_BRUME);
    const cycle = Math.floor(vie);                  // change à chaque renaissance
    const p = vie - cycle;                          // de 0 à 1 pendant la vie de la bouffée
    // Point de départ au hasard sur le plateau (différent à chaque cycle)
    const x0 = (hasard(k * 7.1 + cycle * 3.3) - 0.5) * (LARGEUR_PLATEAU - 0.16);
    const z0 = (hasard(k * 4.7 + cycle * 9.1) - 0.5) * (PROFONDEUR_PLATEAU - 0.16);
    // Elle monte, et glisse un peu vers l'extérieur du plateau (le froid "déborde")
    bouffee.position.set(
      x0 * (1 + 0.1 * p),
      HAUTEUR_PLATEAU + 0.005 + p * 0.09,
      z0 * (1 + 0.1 * p)
    );
    bouffee.scale.set(0.5 + p * 0.9, 0.45 + p * 0.6, 0.5 + p * 0.9);
    bouffee.material.opacity = 0.34 * Math.sin(Math.PI * p); // apparaît puis s'efface
  }
}
