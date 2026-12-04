import * as THREE from 'three';

// La guerre civile de l'IA, 2029 : une société coupée en deux, un monde en panne.
// Sans violence : une baie de serveurs sabotée (câbles coupés, fumée), posée sur un sol
// fendu par une fissure rouge.
//   - à gauche, le camp pro-IA, tout en bleu froid : fenêtres qui clignotent comme pendant
//     des coupures de courant, pancartes "IA = AVENIR" ;
//   - à droite, le camp anti-IA, en panne : bâtiments éteints, éclairés seulement par des
//     bougies orange, pancartes "RENDEZ-NOUS LE RÉEL".
// Uniquement des formes de base.
//
// Le "sol" est ici une maquette (deux fines dalles de 2 cm) : il fait partie de l'œuvre.

// --- Dimensions (en mètres) ---
const LARGEUR_DALLE = 0.43;    // chaque moitié (en x)
const PROFONDEUR_DALLE = 0.72; // (en z)
const EPAISSEUR_DALLE = 0.02;
const ECART_FISSURE = 0.09;    // largeur de la fissure entre les deux dalles

const LARGEUR_BAIE = 0.2;
const HAUTEUR_BAIE = 0.58;
const PROFONDEUR_BAIE = 0.18;
const Z_BAIE = -0.13;          // la baie est vers l'arrière, la ville devant et sur les côtés

const RANGEES_VOYANTS = 9;
const COLONNES_VOYANTS = 4;

// Les immeubles du camp pro-IA (côté x négatif) : [x, z, largeur, profondeur, hauteur].
// Le camp anti-IA a la même ville, en miroir (côté x positif).
const IMMEUBLES = [
  [-0.33, -0.18, 0.12, 0.12, 0.26],
  [-0.19, -0.2, 0.096, 0.096, 0.18],
  [-0.36, 0.0, 0.096, 0.12, 0.17],
  [-0.22, 0.04, 0.12, 0.096, 0.12],
  [-0.34, 0.19, 0.12, 0.096, 0.22],
  [-0.17, 0.2, 0.096, 0.096, 0.14],
];

// Les bougies, dans le camp anti-IA : [x, z]
const BOUGIES = [
  [0.27, -0.08],
  [0.1, 0.08],
  [0.27, 0.115],
  [0.09, 0.27],
  [0.26, 0.27],
  [0.44, 0.1],
];

// Les pancartes (camp pro-IA, en miroir pour le camp anti-IA) : [x, z, inclinaison]
const PANCARTES = [
  [-0.33, 0.31, 0.1],
  [-0.16, 0.31, -0.08],
  [-0.27, -0.31, 0.06],
];

// Les câbles coupés : côté (-1 gauche, 1 droite), hauteur d'attache, longueur qui pend
const CABLES = [
  { cote: -1, y: 0.5, pend: 0.24, z: -0.08 },
  { cote: -1, y: 0.38, pend: 0.16, z: -0.17 },
  { cote: 1, y: 0.52, pend: 0.3, z: -0.16 },
  { cote: 1, y: 0.33, pend: 0.12, z: -0.09 },
];

// La fumée : des petites sphères grises qui montent du dessus du serveur
const NOMBRE_FUMEES = 12;
const DUREE_FUMEE = 3.2;       // temps pour qu'une bouffée monte et disparaisse (s)
const MONTEE_FUMEE = 0.3;      // hauteur parcourue (m)
const X_FUMEE = 0.055;         // la fumée sort d'un coin du dessus (le gyrophare est au milieu)
const Z_FUMEE = -0.04;         // par rapport au centre de la baie

// --- Couleurs des deux camps ---
const BLEU_FROID = 0x5cc4ff;
const ORANGE_CHAUD = 0xff8a1e;

// --- Animation ---
const DUREE_VOYANTS = 9;       // cycle des voyants du serveur
const T_EXTINCTION = [1, 5.5]; // les voyants s'éteignent un à un pendant ce moment
const T_RALLUMAGE = [6.5, 7.2]; // puis se rallument tous, très vite

// "Hasard" calculé à partir d'un nombre : toujours le même résultat pour le même nombre
function hasard(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x); // entre 0 et 1
}

// Ajoute un cylindre fin entre deux points A et B (pour les câbles)
function ajouterBarre(parent, a, b, rayon, materiau) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, direction.length(), 8), materiau);
  barre.position.copy(a).add(b).multiplyScalar(0.5);
  barre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(barre);
}

// Dessine une pancarte : fond, cadre et texte (une ou deux lignes)
function creerTexturePancarte(lignes, couleurTexte, couleurFond) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = couleurFond;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = couleurTexte;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = couleurTexte;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const taille = lignes.length === 1 ? 50 : 36;
  ctx.font = `bold ${taille}px Arial, sans-serif`;
  lignes.forEach((ligne, i) => {
    const y = 80 + (i - (lignes.length - 1) / 2) * (taille + 8);
    ctx.fillText(ligne, 128, y, 224); // 224 : largeur maximale, le texte est resserré si besoin
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Crée une pancarte de manifestation : un bâton et un panneau (texte des deux côtés)
function creerPancarte(texture, materiauBaton) {
  const pancarte = new THREE.Group();
  const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 8), materiauBaton);
  baton.position.set(0, 0.085, -0.005); // juste derrière le panneau : il ne cache pas le texte
  pancarte.add(baton);
  const face = new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0xffffff,
    emissiveIntensity: 0.6, // le texte se lit même dans la pénombre
    roughness: 0.7,
  });
  const tranche = new THREE.MeshStandardMaterial({ color: 0x2a2a2a });
  const panneau = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.075, 0.004),
    [tranche, tranche, tranche, tranche, face, face] // texte devant (+z) et derrière (-z)
  );
  panneau.position.y = 0.17;
  pancarte.add(panneau);
  return pancarte;
}

// Crée un immeuble avec des petites fenêtres sur l'avant et l'arrière
function creerImmeuble([x, z, largeur, profondeur, hauteur], materiauMur, materiauFenetre) {
  const immeuble = new THREE.Group();
  immeuble.position.set(x, EPAISSEUR_DALLE, z);

  const mur = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, profondeur), materiauMur);
  mur.position.y = hauteur / 2;
  immeuble.add(mur);

  const colonnes = Math.floor(largeur / 0.028);
  const rangees = Math.floor((hauteur - 0.02) / 0.032);
  const geometrieFenetre = new THREE.BoxGeometry(0.014, 0.016, 0.003);
  for (const sens of [1, -1]) {           // devant (+z) et derrière (-z)
    for (let c = 0; c < colonnes; c++) {
      for (let r = 0; r < rangees; r++) {
        const fenetre = new THREE.Mesh(geometrieFenetre, materiauFenetre);
        fenetre.position.set(
          (c - (colonnes - 1) / 2) * 0.028,
          0.027 + r * 0.032,
          sens * (profondeur / 2 + 0.001)
        );
        immeuble.add(fenetre);
      }
    }
  }
  return immeuble;
}

export function creerGuerre() {
  const groupe = new THREE.Group();
  groupe.name = 'guerre';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Le sol fendu : deux dalles teintées (bleu froid / brun chaud) ---
  const dalleBleue = new THREE.MeshStandardMaterial({ color: 0x18233a, roughness: 0.9 });
  const dalleBrune = new THREE.MeshStandardMaterial({ color: 0x2a1f17, roughness: 0.9 });
  for (const [cote, materiau] of [[-1, dalleBleue], [1, dalleBrune]]) {
    const dalle = new THREE.Mesh(
      new THREE.BoxGeometry(LARGEUR_DALLE, EPAISSEUR_DALLE, PROFONDEUR_DALLE),
      materiau
    );
    dalle.position.set(cote * (ECART_FISSURE / 2 + LARGEUR_DALLE / 2), EPAISSEUR_DALLE / 2, 0);
    contenu.add(dalle);
  }

  // --- La fissure : des morceaux rouges très lumineux en zigzag au fond de l'écart ---
  const lave = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1a1a, emissiveIntensity: 2 });
  const morceaux = 12;
  const longueurMorceau = PROFONDEUR_DALLE / morceaux;
  for (let i = 0; i < morceaux; i++) {
    const zigzag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, longueurMorceau * 1.15), lave);
    zigzag.name = i === 0 ? 'fissure0' : '';
    zigzag.position.set(0, 0.008, -PROFONDEUR_DALLE / 2 + (i + 0.5) * longueurMorceau);
    zigzag.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.45; // un coup à gauche, un coup à droite
    contenu.add(zigzag);
  }
  // Le rougeoiement : un "voile" rouge transparent qui remplit la fissure et pulse
  const rougeoiement = new THREE.Mesh(
    new THREE.BoxGeometry(ECART_FISSURE, 0.05, PROFONDEUR_DALLE),
    new THREE.MeshBasicMaterial({
      color: 0xff2a1a,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending, // s'ajoute à ce qui est derrière : effet de lueur
    })
  );
  rougeoiement.name = 'rougeoiement';
  rougeoiement.position.y = 0.025;
  contenu.add(rougeoiement);

  // --- La baie de serveurs, au centre, à cheval sur la fissure ---
  const noir = new THREE.MeshStandardMaterial({ color: 0x0f0f12, metalness: 0.5, roughness: 0.4 });
  const grisFonce = new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.6, roughness: 0.4 });
  const baie = new THREE.Group();
  baie.name = 'baie';
  baie.position.set(0, EPAISSEUR_DALLE, Z_BAIE);
  contenu.add(baie);

  const caisson = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_BAIE, HAUTEUR_BAIE, PROFONDEUR_BAIE), noir);
  caisson.position.y = HAUTEUR_BAIE / 2;
  baie.add(caisson);

  // Les "tiroirs" : des fines barres grises horizontales sur l'avant
  const avant = PROFONDEUR_BAIE / 2;
  for (let r = 0; r <= RANGEES_VOYANTS; r++) {
    const barre = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_BAIE - 0.02, 0.006, 0.006), grisFonce);
    barre.position.set(0, 0.04 + r * 0.055, avant + 0.003);
    baie.add(barre);
  }

  // Les voyants verts : chacun a son matériau (ils s'éteignent un par un).
  // Chaque voyant reçoit un "rang" au hasard : l'ordre dans lequel il s'éteint.
  const geometrieVoyant = new THREE.SphereGeometry(0.007, 10, 8);
  const nombreVoyants = RANGEES_VOYANTS * COLONNES_VOYANTS;
  const tirage = [];
  for (let i = 0; i < nombreVoyants; i++) tirage.push({ i, h: hasard(i + 1) });
  tirage.sort((a, b) => a.h - b.h);
  tirage.forEach((t, rang) => { t.rang = rang; });
  tirage.sort((a, b) => a.i - b.i);
  for (let r = 0; r < RANGEES_VOYANTS; r++) {
    for (let c = 0; c < COLONNES_VOYANTS; c++) {
      const i = r * COLONNES_VOYANTS + c;
      const voyant = new THREE.Mesh(
        geometrieVoyant,
        new THREE.MeshStandardMaterial({ color: 0x1a3a1a, emissive: 0x33ff66, emissiveIntensity: 1.5 })
      );
      voyant.name = 'voyant' + i;
      voyant.userData.rang = tirage[i].rang;
      voyant.position.set(-0.06 + c * 0.03, 0.067 + r * 0.055, avant + 0.004);
      baie.add(voyant);
    }
  }

  // --- Le gyrophare d'alerte, au sommet ---
  const socleGyro = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.015, 24), grisFonce);
  socleGyro.position.y = HAUTEUR_BAIE + 0.0075;
  baie.add(socleGyro);
  const rouge = new THREE.MeshStandardMaterial({
    color: 0xff2a2a, emissive: 0xff0000, emissiveIntensity: 1.2, transparent: true, opacity: 0.9,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.026, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), rouge);
  dome.position.y = HAUTEUR_BAIE + 0.015;
  baie.add(dome);

  // Les deux faisceaux qui tournent : des cônes couchés, rouges et transparents
  const gyrophare = new THREE.Group();
  gyrophare.name = 'gyrophare';
  gyrophare.position.y = HAUTEUR_BAIE + 0.03;
  baie.add(gyrophare);
  const materiauFaisceau = new THREE.MeshBasicMaterial({
    color: 0xff2020, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
  });
  const longueurFaisceau = 0.14;
  for (const sens of [1, -1]) {
    const faisceau = new THREE.Mesh(new THREE.ConeGeometry(0.024, longueurFaisceau, 20, 1, true), materiauFaisceau);
    // La pointe du cône (en haut) est au centre du gyrophare, le cône s'ouvre vers l'extérieur
    faisceau.rotation.z = sens * Math.PI / 2;
    faisceau.position.x = sens * longueurFaisceau / 2;
    gyrophare.add(faisceau);
  }

  // --- La fumée du sabotage : des sphères grises (chacune son matériau, pour s'effacer) ---
  const geometrieFumee = new THREE.SphereGeometry(0.01, 10, 8);
  for (let k = 0; k < NOMBRE_FUMEES; k++) {
    const fumee = new THREE.Mesh(
      geometrieFumee,
      new THREE.MeshStandardMaterial({ color: 0xb4b4ba, roughness: 1, transparent: true, opacity: 0, depthWrite: false })
    );
    fumee.name = 'fumee' + k;
    fumee.userData.decalage = k / NOMBRE_FUMEES; // chaque bouffée part à un moment différent
    baie.add(fumee);
  }

  // --- Les câbles coupés : ils sortent des côtés, puis pendent ; bout en cuivre ---
  const materiauCable = new THREE.MeshStandardMaterial({ color: 0x55565e, roughness: 0.5 });
  const cuivre = new THREE.MeshStandardMaterial({ color: 0xd9822b, metalness: 0.5, roughness: 0.3, emissive: 0xff6a10, emissiveIntensity: 0.6 });
  for (const cable of CABLES) {
    const xBord = cable.cote * LARGEUR_BAIE / 2;
    const depart = new THREE.Vector3(xBord, cable.y, cable.z - Z_BAIE);
    const coude = new THREE.Vector3(xBord + cable.cote * 0.05, cable.y - 0.03, cable.z - Z_BAIE);
    const bout = new THREE.Vector3(xBord + cable.cote * 0.06, cable.y - 0.03 - cable.pend, cable.z - Z_BAIE);
    ajouterBarre(baie, depart, coude, 0.005, materiauCable);
    ajouterBarre(baie, coude, bout, 0.005, materiauCable);
    const fils = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0025, 0.014, 8), cuivre);
    fils.position.copy(bout).add(new THREE.Vector3(0, -0.007, 0)); // les fils dénudés au bout
    baie.add(fils);
  }

  // --- Le camp pro-IA (à gauche) : tout en bleu froid ---
  const murBleu = new THREE.MeshStandardMaterial({ color: 0x24375a, roughness: 0.6, metalness: 0.2 });
  IMMEUBLES.forEach((imm, n) => {
    // Un matériau de fenêtres par immeuble : chaque immeuble a ses propres coupures
    const fenetresBleues = new THREE.MeshStandardMaterial({
      color: 0x203050, emissive: BLEU_FROID, emissiveIntensity: 1.6,
    });
    const immeuble = creerImmeuble(imm, murBleu, fenetresBleues);
    immeuble.name = 'immeuble-pro' + n;
    immeuble.userData.fenetres = fenetresBleues; // pour animer()
    contenu.add(immeuble);
  });

  // --- Le camp anti-IA (à droite) : la même ville en miroir, éteinte, teintes chaudes ---
  const murBrun = new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.85 });
  const fenetresEteintes = new THREE.MeshStandardMaterial({ color: 0x0c0906, roughness: 0.4 });
  for (const [x, z, l, p, h] of IMMEUBLES) {
    contenu.add(creerImmeuble([-x, z, l, p, h], murBrun, fenetresEteintes));
  }

  // --- Les pancartes de manifestation (texte court, des deux côtés du panneau) ---
  const texteBleu = creerTexturePancarte(['IA = AVENIR'], '#8fd8ff', '#0f2240');
  const texteOrange = creerTexturePancarte(['RENDEZ-NOUS', 'LE RÉEL'], '#ffb347', '#2a1608');
  const batonBleu = new THREE.MeshStandardMaterial({ color: 0x8aa0b8, metalness: 0.6, roughness: 0.3 });
  const batonBois = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 });
  PANCARTES.forEach(([x, z, inclinaison], n) => {
    for (const [cote, texture, baton, nom] of [[1, texteBleu, batonBleu, 'pancarte-pro'], [-1, texteOrange, batonBois, 'pancarte-anti']]) {
      const pancarte = creerPancarte(texture, baton);
      pancarte.name = nom + n;
      pancarte.position.set(cote * x, EPAISSEUR_DALLE, z);
      pancarte.userData.inclinaison = inclinaison * cote;
      contenu.add(pancarte);
    }
  });

  // --- Les bougies : un cylindre crème, une flamme orange et un halo de lumière ---
  const cire = new THREE.MeshStandardMaterial({ color: 0xeee4c8, roughness: 0.6 });
  const geometrieFlamme = new THREE.ConeGeometry(0.01, 0.034, 12);
  geometrieFlamme.translate(0, 0.017, 0); // la flamme part de sa base (elle s'étire vers le haut)
  const geometrieHalo = new THREE.SphereGeometry(0.032, 16, 12);
  const HAUTEUR_BOUGIE = 0.05;
  BOUGIES.forEach(([x, z], n) => {
    const bougie = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, HAUTEUR_BOUGIE, 16), cire);
    bougie.position.set(x, EPAISSEUR_DALLE + HAUTEUR_BOUGIE / 2, z);
    contenu.add(bougie);
    const flamme = new THREE.Mesh(
      geometrieFlamme,
      new THREE.MeshStandardMaterial({ color: 0xffb040, emissive: ORANGE_CHAUD, emissiveIntensity: 2.2 })
    );
    flamme.name = 'flamme' + n;
    flamme.position.set(x, EPAISSEUR_DALLE + HAUTEUR_BOUGIE + 0.002, z);
    contenu.add(flamme);
    const halo = new THREE.Mesh(
      geometrieHalo,
      new THREE.MeshBasicMaterial({
        color: ORANGE_CHAUD, transparent: true, opacity: 0.25, depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.name = 'halo' + n;
    halo.position.set(x, EPAISSEUR_DALLE + HAUTEUR_BOUGIE + 0.016, z);
    contenu.add(halo);
  });

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : gyrophare qui tourne, fissure qui rougeoie, fumée qui monte, voyants qui
// s'éteignent un à un puis se rallument, fenêtres bleues qui clignotent (coupures de courant),
// bougies qui vacillent et pancartes qui se balancent doucement.
export function animer(objet, temps) {
  // 1. Le gyrophare tourne lentement
  const gyrophare = objet.getObjectByName('gyrophare');
  if (gyrophare) gyrophare.rotation.y = temps * 1.5;

  // 2. La fissure : rougeoiement qui pulse (lent, comme une respiration)
  const pulsation = 0.5 + 0.5 * Math.sin(temps * 1.8); // de 0 à 1
  const fissure = objet.getObjectByName('fissure0');
  if (fissure) fissure.material.emissiveIntensity = 1.6 + 1.2 * pulsation;
  const rougeoiement = objet.getObjectByName('rougeoiement');
  if (rougeoiement) rougeoiement.material.opacity = 0.18 + 0.3 * pulsation;

  // 3. La fumée : chaque bouffée monte, grossit, dérive un peu et s'efface
  for (let k = 0; k < NOMBRE_FUMEES; k++) {
    const fumee = objet.getObjectByName('fumee' + k);
    if (!fumee) continue;
    const u = (temps / DUREE_FUMEE + fumee.userData.decalage) % 1; // de 0 (départ) à 1 (fin)
    fumee.position.set(
      X_FUMEE + 0.025 * Math.sin(u * 5 + k) * u,              // ondule de plus en plus en montant
      HAUTEUR_BAIE + 0.01 + u * MONTEE_FUMEE,
      Z_FUMEE + 0.02 * Math.cos(u * 4 + k * 2) * u
    );
    fumee.scale.setScalar(0.8 + 1.6 * u);                      // grossit en montant
    fumee.material.opacity = 0.35 * Math.sin(Math.PI * u);     // apparaît puis s'efface
  }

  // 4. Les voyants : s'éteignent un à un (dans l'ordre de leur rang), puis tout se rallume
  const t = temps % DUREE_VOYANTS;
  const nombreVoyants = RANGEES_VOYANTS * COLONNES_VOYANTS;
  let eteints; // combien de voyants sont éteints en ce moment
  if (t < T_RALLUMAGE[0]) {
    eteints = Math.floor(nombreVoyants * Math.min(Math.max((t - T_EXTINCTION[0]) / (T_EXTINCTION[1] - T_EXTINCTION[0]), 0), 1));
  } else {
    eteints = Math.floor(nombreVoyants * (1 - Math.min((t - T_RALLUMAGE[0]) / (T_RALLUMAGE[1] - T_RALLUMAGE[0]), 1)));
  }
  for (let i = 0; i < nombreVoyants; i++) {
    const voyant = objet.getObjectByName('voyant' + i);
    if (!voyant) continue;
    const allume = voyant.userData.rang >= eteints;
    // Un voyant allumé scintille un tout petit peu, comme un serveur qui travaille
    voyant.material.emissiveIntensity = allume ? 1.2 + 0.6 * hasard(i + Math.floor(temps * 5)) : 0.02;
  }

  // 5. Les fenêtres bleues : coupures de courant, immeuble par immeuble,
  //    et de temps en temps une grande coupure où toute la ville s'éteint un instant
  const sautCourant = Math.floor(temps * 6);       // l'état change 6 fois par seconde
  const grandeCoupure = (temps % 7) > 6.4;          // 0,6 s toutes les 7 s
  for (let n = 0; n < IMMEUBLES.length; n++) {
    const immeuble = objet.getObjectByName('immeuble-pro' + n);
    if (!immeuble) continue;
    const coupure = grandeCoupure || hasard(sautCourant * 7 + n * 31) < 0.12;
    immeuble.userData.fenetres.emissiveIntensity = coupure ? 0.05 : 1.6;
  }

  // 6. Les bougies : la flamme s'étire, se penche et faiblit un peu ; son halo suit
  for (let n = 0; n < BOUGIES.length; n++) {
    const flamme = objet.getObjectByName('flamme' + n);
    const halo = objet.getObjectByName('halo' + n);
    const v = Math.sin(temps * 9 + n * 2) * 0.5 + Math.sin(temps * 13.7 + n * 5) * 0.5; // de -1 à 1
    if (flamme) {
      flamme.scale.set(1, 1 + 0.25 * v, 1);
      flamme.rotation.z = 0.12 * Math.sin(temps * 3.1 + n);
      flamme.material.emissiveIntensity = 2.2 + 0.6 * v;
    }
    if (halo) {
      halo.material.opacity = 0.22 + 0.08 * v;
      halo.scale.setScalar(1 + 0.1 * v);
    }
  }

  // 7. Les pancartes se balancent doucement, comme tenues à bout de bras
  for (let n = 0; n < PANCARTES.length; n++) {
    for (const nom of ['pancarte-pro', 'pancarte-anti']) {
      const pancarte = objet.getObjectByName(nom + n);
      if (pancarte) pancarte.rotation.z = pancarte.userData.inclinaison + 0.05 * Math.sin(temps * 1.4 + n * 2);
    }
  }
}
