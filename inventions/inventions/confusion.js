import * as THREE from 'three';

// La Grande Confusion, 2027 : des IA inondent le monde de faux contenus,
// et plus personne ne distingue le vrai du faux.
// Un écran fissuré, deux silhouettes de tête identiques (la vraie, claire, et sa copie,
// rouge et transparente) et des panneaux "VRAI ?" / "FAUX ?" qui flottent au-dessus.
// Uniquement des formes de base, tons sombres, rouge et blanc.

// --- Dimensions (en mètres) ---
const LARGEUR_ECRAN = 0.6;
const HAUTEUR_ECRAN = 0.4;
const EPAISSEUR_ECRAN = 0.03;
const Y_ECRAN = 0.46;          // centre de l'écran
const Z_ECRAN = -0.12;         // l'écran est en arrière, les têtes devant
const Z_TETES = 0.1;
const DECALAGE_REPOS = 0.025;  // au repos, la copie est légèrement décalée de la vraie tête
const DECALAGE_MAX = 0.07;     // décalage maximal de la copie pendant le glitch

// Les panneaux flottants : position x, hauteur, inclinaison, et texte de départ (0 = VRAI ?, 1 = FAUX ?)
const PANNEAUX = [
  { x: -0.2, y: 0.76, rotation: 0.12, texte: 0 },
  { x: 0.0, y: 0.84, rotation: -0.06, texte: 1 },
  { x: 0.2, y: 0.75, rotation: -0.14, texte: 0 },
];

// --- Animation (un cycle) ---
const DUREE_CYCLE = 4;
const T_GLITCH = [1.6, 2.8];   // pendant ce moment : décalages brusques et clignotements
const T_RETOUR = [2.8, 3.4];   // la copie revient se superposer à la vraie tête

// "Hasard" calculé à partir d'un nombre : toujours le même résultat pour le même nombre
// (pas de Math.random dans animer : l'animation reste identique à chaque passage)
function hasard(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x); // entre 0 et 1
}

// Dessine la vitre de l'écran : fond sombre avec des "contenus" flous, et une fissure rouge
function creerTextureVitre() {
  const largeur = 1024;
  const hauteur = Math.round((largeur * HAUTEUR_ECRAN) / LARGEUR_ECRAN);
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');

  // Fond presque noir
  ctx.fillStyle = '#0d0b0e';
  ctx.fillRect(0, 0, largeur, hauteur);

  // Quelques rectangles gris : des "contenus" (images, articles) qu'on ne sait plus lire
  ctx.fillStyle = 'rgba(200, 200, 210, 0.08)';
  for (let i = 0; i < 9; i++) {
    const x = 60 + hasard(i + 1) * (largeur - 300);
    const y = 40 + hasard(i + 20) * (hauteur - 160);
    ctx.fillRect(x, y, 120 + hasard(i + 40) * 160, 40 + hasard(i + 60) * 80);
  }

  // Lignes horizontales fines, comme un vieil écran
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < hauteur; y += 6) ctx.fillRect(0, y, largeur, 2);

  // La fissure : un zigzag rouge lumineux qui traverse l'écran en diagonale,
  // avec deux petites branches
  const points = [];
  const nombre = 14;
  for (let i = 0; i <= nombre; i++) {
    const avance = i / nombre;
    const x = largeur * (0.08 + 0.84 * avance);
    const y = hauteur * (0.12 + 0.76 * avance) + (i % 2 === 0 ? -1 : 1) * (18 + hasard(i + 80) * 30);
    points.push([x, y]);
  }
  function tracer(liste, epaisseur) {
    ctx.beginPath();
    ctx.moveTo(liste[0][0], liste[0][1]);
    for (const [x, y] of liste.slice(1)) ctx.lineTo(x, y);
    ctx.lineWidth = epaisseur;
    ctx.stroke();
  }
  const branches = [
    [points[5], [points[5][0] + 70, points[5][1] - 90], [points[5][0] + 150, points[5][1] - 110]],
    [points[9], [points[9][0] - 60, points[9][1] + 70], [points[9][0] - 40, points[9][1] + 140]],
  ];
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = '#ff2a3a';
  ctx.shadowColor = '#ff2a3a';
  ctx.shadowBlur = 25;                 // halo rouge autour de la fissure
  tracer(points, 7);
  for (const b of branches) tracer(b, 4);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd6da';         // cœur presque blanc, très lumineux
  tracer(points, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine un panneau "VRAI ?" ou "FAUX ?"
function creerTextureTexte(texte, couleur) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#111014';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = couleur;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = couleur;
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, 128, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Une silhouette de tête stylisée : épaules (cône tronqué), cou (cylindre), tête (sphère).
// Aucun visage : juste la forme.
function creerTete(materiau) {
  const tete = new THREE.Group();
  const epaules = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.08, 32), materiau);
  epaules.position.y = 0.04;
  tete.add(epaules);
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.07, 24), materiau);
  cou.position.y = 0.115;
  tete.add(cou);
  const crane = new THREE.Mesh(new THREE.SphereGeometry(0.085, 32, 24), materiau);
  crane.scale.set(0.9, 1.1, 1);  // un peu plus haute que large, comme une tête
  crane.position.y = 0.23;
  tete.add(crane);
  return tete;
}

export function creerConfusion() {
  const groupe = new THREE.Group();
  groupe.name = 'confusion';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- L'écran debout, sur un petit pied ---
  const noir = new THREE.MeshStandardMaterial({ color: 0x141217, metalness: 0.5, roughness: 0.35 });
  const pied = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.14), noir);
  pied.position.set(0, 0.0075, Z_ECRAN);
  contenu.add(pied);
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, Y_ECRAN - HAUTEUR_ECRAN / 2, 16), noir);
  tige.position.set(0, (Y_ECRAN - HAUTEUR_ECRAN / 2) / 2, Z_ECRAN - 0.005);
  contenu.add(tige);

  const textureVitre = creerTextureVitre();
  const vitre = new THREE.MeshStandardMaterial({
    map: textureVitre,
    emissiveMap: textureVitre,  // la fissure rouge brille dans le noir
    emissive: 0xffffff,
    emissiveIntensity: 1,       // change pendant les clignotements (animer)
    roughness: 0.15,
    metalness: 0.2,
  });
  const ecran = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_ECRAN, HAUTEUR_ECRAN, EPAISSEUR_ECRAN),
    [noir, noir, noir, noir, vitre, noir] // face 4 = devant (+z)
  );
  ecran.name = 'ecran';
  ecran.position.set(0, Y_ECRAN, Z_ECRAN);
  contenu.add(ecran);

  // --- Les deux têtes : la vraie (claire) et la copie (rouge, transparente) ---
  const vraie = creerTete(new THREE.MeshStandardMaterial({ color: 0xe6e4ea, roughness: 0.45 }));
  vraie.name = 'tete-vraie';
  vraie.position.z = Z_TETES;
  contenu.add(vraie);

  const copie = creerTete(new THREE.MeshStandardMaterial({
    color: 0xff2a3a,
    emissive: 0xff1a2a,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.5,
    depthWrite: false, // on voit la vraie tête à travers la copie
  }));
  copie.name = 'tete-copie';
  copie.position.z = Z_TETES + 0.015; // un tout petit peu devant
  contenu.add(copie);

  // --- Les panneaux flottants "VRAI ?" / "FAUX ?" ---
  // Les deux textures sont créées une seule fois, et partagées par tous les panneaux
  const textes = [creerTextureTexte('VRAI ?', '#f4f4f6'), creerTextureTexte('FAUX ?', '#ff3b4a')];
  groupe.userData.textes = textes; // animer() s'en sert pour échanger les textes
  PANNEAUX.forEach((p, n) => {
    const face = new THREE.MeshStandardMaterial({
      map: textes[p.texte],
      emissiveMap: textes[p.texte],
      emissive: 0xffffff,
      emissiveIntensity: 0.7, // le texte se lit même dans la pénombre
      roughness: 0.5,
    });
    const panneau = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.08, 0.006),
      [noir, noir, noir, noir, face, noir] // le texte seulement sur le devant
    );
    panneau.name = 'panneau' + n;
    panneau.position.set(p.x, p.y, Z_ECRAN + 0.03);
    panneau.rotation.z = p.rotation;
    contenu.add(panneau);
  });

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Avancement de 0 à 1 entre deux instants (0 avant, 1 après)
function entre(t, [debut, fin]) {
  return Math.min(Math.max((t - debut) / (fin - debut), 0), 1);
}

// Animation : glitch. L'écran clignote par moments, la copie se décale brusquement
// puis revient se superposer à la vraie tête, et les panneaux échangent leurs textes.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const numeroCycle = Math.floor(temps / DUREE_CYCLE);
  const enGlitch = t >= T_GLITCH[0] && t < T_GLITCH[1];
  // Pendant le glitch, tout change par "sauts" : 12 fois par seconde
  const saut = Math.floor(temps * 12);

  // 1. L'écran : allumé normalement, il clignote et "saute" pendant le glitch
  const ecran = objet.getObjectByName('ecran');
  if (ecran) {
    const vitre = ecran.material[4];
    if (enGlitch) {
      const h = hasard(saut);
      vitre.emissiveIntensity = h < 0.3 ? 0.1 : h < 0.5 ? 2.2 : 1; // éteint, trop fort ou normal
      vitre.map.offset.x = (hasard(saut + 7) - 0.5) * 0.04;       // l'image se décale un peu
    } else {
      vitre.emissiveIntensity = 1 + 0.08 * Math.sin(temps * 3);   // léger frémissement
      vitre.map.offset.x = 0;
    }
  }

  // 2. La copie : presque superposée à la vraie, puis décalages brusques, puis retour en douceur
  const copie = objet.getObjectByName('tete-copie');
  if (copie) {
    let x = DECALAGE_REPOS;
    let y = 0;
    if (enGlitch) {
      x = (hasard(saut + 3) - 0.5) * 2 * DECALAGE_MAX;
      y = hasard(saut + 5) * 0.02; // petits sauts vers le haut seulement (jamais sous le sol)
    } else if (t >= T_RETOUR[0] && t < T_RETOUR[1]) {
      // part du dernier décalage du glitch et glisse vers 0
      // (numéro du dernier "saut" avant la fin du glitch : même calcul que "saut")
      const dernier = Math.floor((numeroCycle * DUREE_CYCLE + T_GLITCH[1]) * 12 - 1e-6);
      const reste = 1 - entre(t, T_RETOUR);
      const depart = (hasard(dernier + 3) - 0.5) * 2 * DECALAGE_MAX;
      x = DECALAGE_REPOS + (depart - DECALAGE_REPOS) * reste * reste;
    }
    copie.position.x = x;
    copie.position.y = y;
  }

  // 3. Les panneaux : ils flottent doucement, et échangent VRAI ?/FAUX ? à chaque glitch
  //    (plusieurs échanges rapides pendant le glitch, puis un texte reste jusqu'au suivant)
  const textes = objet.userData.textes;
  PANNEAUX.forEach((p, n) => {
    const panneau = objet.getObjectByName('panneau' + n);
    if (!panneau || !textes) return;
    panneau.position.y = p.y + 0.01 * Math.sin(temps * 1.2 + n * 2);
    let indice = (p.texte + numeroCycle) % 2;                 // change à chaque cycle
    if (enGlitch && hasard(saut + n * 11) < 0.5) indice = 1 - indice; // hésite pendant le glitch
    const face = panneau.material[4];
    face.map = textes[indice];
    face.emissiveMap = textes[indice];
  });
}
