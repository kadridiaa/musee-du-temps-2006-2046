import * as THREE from 'three';

// La Machine à remonter le temps, 2046 : la dernière invention du musée.
// C'est le terminal d'IA qui a projeté le visiteur en 2046 et l'a renvoyé en 2026.
//
// Un pupitre en métal poli (chrome et laiton) porte un écran de verre incliné, où attend
// un prompt d'IA "> _". Derrière, un grand anneau doré à chiffres romains (écho à l'horloge
// de la façade du musée), dont l'aiguille tourne à l'envers. Autour, trois cercles de verre
// tournent comme un gyroscope. De temps en temps, un léger glitch : l'écran tremble et
// "retour en 2026..." apparaît puis s'efface.
//
// Exception demandée : l'objet fait jusqu'à 1,5 m de haut (hauteurMax: 1.5 dans liste.js).
// Uniquement des formes de base.

// --- Le socle et le pupitre (en mètres) ---
const RAYON_SOCLE = 0.36;
const HAUTEUR_SOCLE = 0.03;
const Z_PUPITRE = 0.22;           // le pupitre est devant
const Y_ECRAN = 0.8;              // centre de l'écran
const INCLINAISON_ECRAN = 0.6;    // l'écran penche vers l'arrière (en radians)
const LARGEUR_ECRAN = 0.44;
const HAUTEUR_ECRAN = 0.275;      // même proportion que le dessin (1024 × 640)

// --- L'anneau doré (l'horloge), derrière ---
const Y_HORLOGE = 1.0;            // centre de l'horloge
const Z_HORLOGE = -0.2;
const RAYON_EXTERIEUR = 0.37;
const RAYON_INTERIEUR = 0.28;

// --- Les cercles de verre (gyroscope) : rayon, inclinaison, vitesse ---
const CERCLES = [
  { rayon: 0.41, inclinaison: 0.35, vitesse: 0.22, depart: 0 },
  { rayon: 0.435, inclinaison: 0.6, vitesse: -0.16, depart: 2.1 },
  { rayon: 0.46, inclinaison: 0.5, vitesse: 0.1, depart: 4.2 },
];
const ARCS_PAR_CERCLE = 24;       // chaque cercle est fait de petits arcs (voir plus bas)

// --- Animation ---
const PERIODE_GLITCH = 8;         // un glitch toutes les 8 s
const DUREE_GLITCH = 2.2;
const VITESSE_AIGUILLE = 0.35;    // en radians par seconde (positif = sens inverse des aiguilles d'une montre)

// Position d'un point du dessin de l'écran (en pixels) sur l'écran 3D (en mètres)
const versEcranX = (px) => (px / 1024 - 0.5) * LARGEUR_ECRAN;
const versEcranY = (py) => (0.5 - py / 640) * HAUTEUR_ECRAN;

// Dessine l'écran : verre sombre, un titre discret et le prompt ">"
// (le curseur "_" est une pièce à part, pour pouvoir clignoter)
function creerTextureEcran() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const fond = ctx.createLinearGradient(0, 0, 0, 640);
  fond.addColorStop(0, '#26313c');
  fond.addColorStop(1, '#161d25');
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, 1024, 640);
  // Le titre, en doré pâle
  ctx.fillStyle = '#c9ad6e';
  ctx.font = '34px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('TERMINAL TEMPOREL  ·  MMXLVI', 80, 90);
  ctx.fillStyle = 'rgba(201, 173, 110, 0.5)';
  ctx.fillRect(80, 130, 864, 2);
  // Le champ de saisie : un cadre fin
  ctx.strokeStyle = 'rgba(232, 226, 208, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 260, 904, 150);
  // Le prompt
  ctx.fillStyle = '#ece6d4';
  ctx.font = 'bold 80px Consolas, "Courier New", monospace';
  ctx.fillText('>', 90, 335);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine la ligne du glitch, sur fond transparent
function creerTextureGlitch() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 100;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e0bf72';
  ctx.font = '54px Consolas, "Courier New", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('retour en 2026...', 90, 50);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine le cadran : de l'or brossé, les graduations et les chiffres romains gravés.
// Le dessin est posé sur un anneau (RingGeometry) : le carré du dessin couvre tout le disque,
// et seule la couronne entre les deux rayons est visible.
function creerTextureCadran() {
  const taille = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  const c = taille / 2;
  const echelle = c / RAYON_EXTERIEUR; // pixels par mètre
  // L'or, avec un léger dégradé en cercles
  const or = ctx.createRadialGradient(c * 0.8, c * 0.7, 50, c, c, c);
  or.addColorStop(0, '#f3dc9a');
  or.addColorStop(0.6, '#d9b660');
  or.addColorStop(1, '#b8913f');
  ctx.fillStyle = or;
  ctx.fillRect(0, 0, taille, taille);
  // Deux filets gravés, près des bords de la couronne
  ctx.strokeStyle = '#6e5320';
  ctx.lineWidth = 3;
  for (const r of [RAYON_INTERIEUR + 0.008, RAYON_EXTERIEUR - 0.008]) {
    ctx.beginPath();
    ctx.arc(c, c, r * echelle, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Les 60 graduations (plus longues toutes les 5)
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const longue = k % 5 === 0;
    const r1 = (RAYON_EXTERIEUR - 0.01) * echelle;
    const r2 = r1 - (longue ? 0.016 : 0.008) * echelle;
    ctx.lineWidth = longue ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1);
    ctx.lineTo(c + Math.sin(a) * r2, c - Math.cos(a) * r2);
    ctx.stroke();
  }
  // Les chiffres romains, tournés vers le centre comme sur une horloge ancienne
  const chiffres = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const rayonChiffres = (RAYON_INTERIEUR + RAYON_EXTERIEUR) / 2 - 0.006;
  ctx.font = 'bold 50px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  chiffres.forEach((texte, k) => {
    const a = (k / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.sin(a) * rayonChiffres * echelle, c - Math.cos(a) * rayonChiffres * echelle);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(255, 244, 210, 0.7)'; // reflet clair décalé : effet gravé
    ctx.fillText(texte, 1.5, 1.5);
    ctx.fillStyle = '#4f3a14';
    ctx.fillText(texte, 0, 0);
    ctx.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerMachine() {
  const groupe = new THREE.Group();
  groupe.name = 'machine';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux précieux (pas trop "métal" : sans reflets d'environnement, ils noirciraient) ---
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf5f7f9, metalness: 0.3, roughness: 0.15, emissive: 0x20232a, emissiveIntensity: 0.3 });
  const laiton = new THREE.MeshStandardMaterial({
    color: 0xe0bd6c, metalness: 0.4, roughness: 0.3, emissive: 0x3a2a08, emissiveIntensity: 0.3,
  });
  const verreCercle = new THREE.MeshStandardMaterial({
    color: 0xcfe7ef, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.65, depthWrite: false,
  });

  // --- Le socle rond, en chrome cerclé de laiton ---
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_SOCLE, RAYON_SOCLE + 0.01, HAUTEUR_SOCLE, 64), chrome);
  socle.position.y = HAUTEUR_SOCLE / 2;
  contenu.add(socle);
  const lisere = new THREE.Mesh(new THREE.TorusGeometry(RAYON_SOCLE + 0.004, 0.006, 8, 64), laiton);
  lisere.rotation.x = Math.PI / 2;
  lisere.position.y = HAUTEUR_SOCLE;
  contenu.add(lisere);

  // --- Le pupitre : une colonne en chrome, avec des bagues en laiton ---
  const hautColonne = Y_ECRAN - 0.09;
  const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, hautColonne - HAUTEUR_SOCLE, 32), chrome);
  colonne.position.set(0, HAUTEUR_SOCLE + (hautColonne - HAUTEUR_SOCLE) / 2, Z_PUPITRE);
  contenu.add(colonne);
  for (const y of [HAUTEUR_SOCLE + 0.01, hautColonne - 0.02]) {
    const bague = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.016, 32), laiton);
    bague.position.set(0, y, Z_PUPITRE);
    contenu.add(bague);
  }

  // Le haut du pupitre, incliné vers l'arrière : un boîtier en chrome qui porte l'écran
  const haut = new THREE.Group();
  haut.position.set(0, Y_ECRAN, Z_PUPITRE + 0.03);
  haut.rotation.x = -INCLINAISON_ECRAN;
  contenu.add(haut);
  const boitier = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_ECRAN + 0.05, HAUTEUR_ECRAN + 0.05, 0.03), chrome);
  boitier.position.z = -0.016;
  haut.add(boitier);
  // Un cadre fin en laiton autour du verre (4 baguettes)
  for (const [l, h, x, y] of [
    [LARGEUR_ECRAN + 0.02, 0.008, 0, (HAUTEUR_ECRAN + 0.012) / 2],
    [LARGEUR_ECRAN + 0.02, 0.008, 0, -(HAUTEUR_ECRAN + 0.012) / 2],
    [0.008, HAUTEUR_ECRAN + 0.02, (LARGEUR_ECRAN + 0.012) / 2, 0],
    [0.008, HAUTEUR_ECRAN + 0.02, -(LARGEUR_ECRAN + 0.012) / 2, 0],
  ]) {
    const baguette = new THREE.Mesh(new THREE.BoxGeometry(l, h, 0.006), laiton);
    baguette.position.set(x, y, 0.001);
    haut.add(baguette);
  }
  // Le pied du boîtier, qui le relie à la colonne
  const rotule = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 16), laiton);
  rotule.position.set(0, Y_ECRAN - 0.085, Z_PUPITRE);
  contenu.add(rotule);

  // L'écran : il tremble pendant le glitch, donc tout ce qui est affiché est dans un groupe
  const ecran = new THREE.Group();
  ecran.name = 'ecran';
  haut.add(ecran);
  const textureEcran = creerTextureEcran();
  const affichage = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR_ECRAN, HAUTEUR_ECRAN),
    new THREE.MeshStandardMaterial({
      map: textureEcran, emissiveMap: textureEcran, emissive: 0xffffff,
      emissiveIntensity: 0.55, roughness: 0.2,
    })
  );
  affichage.name = 'affichage';
  ecran.add(affichage);
  // Le curseur "_" qui clignote, juste après le ">"
  const curseur = new THREE.Mesh(
    new THREE.PlaneGeometry(versEcranX(150) - versEcranX(105), 0.006),
    new THREE.MeshBasicMaterial({ color: 0xece6d4, transparent: true })
  );
  curseur.name = 'curseur';
  curseur.position.set(versEcranX(150), versEcranY(368), 0.001);
  ecran.add(curseur);
  // La ligne du glitch, invisible au repos
  const ligne = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR_ECRAN, HAUTEUR_ECRAN * (100 / 640)),
    new THREE.MeshBasicMaterial({ map: creerTextureGlitch(), transparent: true, opacity: 0, depthWrite: false })
  );
  ligne.name = 'ligne-glitch';
  ligne.position.set(0, versEcranY(490), 0.002);
  ecran.add(ligne);
  // Une vitre par-dessus : un léger reflet, comme un vrai verre
  const vitre = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR_ECRAN + 0.01, HAUTEUR_ECRAN + 0.01),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.08, depthWrite: false,
    })
  );
  vitre.position.z = 0.004;
  haut.add(vitre);

  // --- L'horloge dorée, derrière l'écran ---
  const horloge = new THREE.Group();
  horloge.position.set(0, Y_HORLOGE, Z_HORLOGE);
  contenu.add(horloge);
  // La face avant : le cadran gravé (une couronne, le centre est ouvert)
  const cadran = new THREE.Mesh(
    new THREE.RingGeometry(RAYON_INTERIEUR, RAYON_EXTERIEUR, 96, 1),
    new THREE.MeshStandardMaterial({
      map: creerTextureCadran(), metalness: 0.35, roughness: 0.32, emissive: 0x2e2006, emissiveIntensity: 0.4,
    })
  );
  cadran.position.z = 0.008;
  horloge.add(cadran);
  // La face arrière, en or uni
  const dos = new THREE.Mesh(new THREE.RingGeometry(RAYON_INTERIEUR, RAYON_EXTERIEUR, 96, 1), laiton);
  dos.rotation.y = Math.PI;
  dos.position.z = -0.008;
  horloge.add(dos);
  // Les bords arrondis : deux tores, à l'extérieur et à l'intérieur
  for (const [r, epaisseur] of [[RAYON_EXTERIEUR, 0.012], [RAYON_INTERIEUR, 0.009]]) {
    const bord = new THREE.Mesh(new THREE.TorusGeometry(r, epaisseur, 12, 96), laiton);
    horloge.add(bord);
  }
  // Au centre : un disque de verre à peine teinté (la "fenêtre" sur le temps)
  const fenetre = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_INTERIEUR, RAYON_INTERIEUR, 0.002, 64), // un disque très fin
    new THREE.MeshStandardMaterial({
      color: 0xe9f2f4, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.12,
      side: THREE.DoubleSide, depthWrite: false,
    })
  );
  fenetre.rotation.x = Math.PI / 2; // dressé face au visiteur
  horloge.add(fenetre);
  // Le moyeu, au centre du verre
  const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 24), laiton);
  moyeu.rotation.x = Math.PI / 2;
  horloge.add(moyeu);
  // La fine aiguille : elle part du moyeu et pointe vers les chiffres (avec un contrepoids)
  const aiguille = new THREE.Group();
  aiguille.name = 'aiguille';
  aiguille.position.z = 0.02;
  horloge.add(aiguille);
  const tige = new THREE.Mesh(new THREE.BoxGeometry(0.007, RAYON_INTERIEUR + 0.02, 0.003), laiton);
  tige.position.y = (RAYON_INTERIEUR + 0.02) / 2 - 0.03;
  aiguille.add(tige);
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 4), laiton);
  pointe.scale.z = 0.25; // un losange plat
  pointe.position.y = RAYON_INTERIEUR + 0.012;
  aiguille.add(pointe);
  const contrepoids = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 20), laiton);
  contrepoids.rotation.x = Math.PI / 2;
  contrepoids.position.y = -0.04;
  aiguille.add(contrepoids);

  // Le support de l'horloge : une colonne en chrome qui la tient par en dessous
  const basHorloge = Y_HORLOGE - RAYON_EXTERIEUR - 0.012;
  const support = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, basHorloge - HAUTEUR_SOCLE, 24), chrome);
  support.position.set(0, HAUTEUR_SOCLE + (basHorloge - HAUTEUR_SOCLE) / 2, Z_HORLOGE);
  contenu.add(support);
  const berceau = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.04), laiton);
  berceau.position.set(0, basHorloge - 0.005, Z_HORLOGE);
  contenu.add(berceau);

  // --- Les cercles de verre, comme un gyroscope autour de l'horloge ---
  // Chaque cercle est penché, et tourne autour de l'axe de l'horloge : on le voit "rouler" autour d'elle.
  // Il est fait de 24 petits arcs : la galerie mesure chaque pièce par la boîte qui l'entoure,
  // et la boîte d'un anneau entier grossirait dans les diagonales en tournant (le cercle,
  // lui, ne dépasse jamais son rayon).
  const arc = (Math.PI * 2) / ARCS_PAR_CERCLE;
  CERCLES.forEach((cercle, n) => {
    const rotation = new THREE.Group();
    rotation.name = 'cercle' + n;
    rotation.position.set(0, Y_HORLOGE, Z_HORLOGE);
    contenu.add(rotation);
    const penche = new THREE.Group();
    penche.rotation.x = cercle.inclinaison;
    rotation.add(penche);
    const geometrieArc = new THREE.TorusGeometry(cercle.rayon, 0.005, 6, 4, arc);
    for (let k = 0; k < ARCS_PAR_CERCLE; k++) {
      const morceau = new THREE.Mesh(geometrieArc, verreCercle);
      morceau.rotation.z = k * arc;
      penche.add(morceau);
    }
    // Une petite perle dorée sur chaque cercle : elle montre qu'il tourne
    const perle = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), laiton);
    perle.position.x = cercle.rayon;
    penche.add(perle);
  });

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : le curseur clignote, l'aiguille tourne à l'envers, les cercles de verre tournent,
// et de temps en temps un léger glitch fait apparaître "retour en 2026...".
export function animer(objet, temps) {
  // 1. Le curseur clignote (allumé une demi-seconde, éteint une demi-seconde)
  const curseur = objet.getObjectByName('curseur');
  if (curseur) curseur.material.opacity = temps % 1 < 0.55 ? 1 : 0;

  // 2. L'aiguille tourne à l'envers (en Three.js, un angle positif tourne dans le sens
  //    inverse des aiguilles d'une montre, vu de face)
  const aiguille = objet.getObjectByName('aiguille');
  if (aiguille) aiguille.rotation.z = temps * VITESSE_AIGUILLE;

  // 3. Les cercles de verre tournent lentement, chacun à sa vitesse et dans son sens
  for (let n = 0; n < CERCLES.length; n++) {
    const cercle = objet.getObjectByName('cercle' + n);
    if (cercle) cercle.rotation.z = CERCLES[n].depart + temps * CERCLES[n].vitesse;
  }

  // 4. Le glitch, toutes les 8 s
  const t = (temps + 3) % PERIODE_GLITCH; // +3 : pas de glitch dès l'ouverture
  const ecran = objet.getObjectByName('ecran');
  const ligne = objet.getObjectByName('ligne-glitch');
  const affichage = objet.getObjectByName('affichage');
  // L'écran tremble pendant 0,5 s, avec des à-coups rapides
  const tremblement = t < 0.5 ? 1 - t / 0.5 : 0;
  if (ecran) {
    ecran.position.x = 0.005 * tremblement * Math.sin(temps * 95);
    ecran.position.y = 0.002 * tremblement * Math.sin(temps * 71);
  }
  // La lumière de l'écran vacille un peu au même moment
  if (affichage) affichage.material.emissiveIntensity = 0.55 + 0.35 * tremblement * Math.sin(temps * 53);
  // La ligne apparaît en 0,3 s, reste, puis s'efface
  if (ligne) {
    let opacite = 0;
    if (t < DUREE_GLITCH) opacite = Math.min(1, t / 0.3, (DUREE_GLITCH - t) / 0.6);
    ligne.material.opacity = opacite;
  }
}
