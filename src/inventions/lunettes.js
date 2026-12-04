import * as THREE from 'three';

// Les lunettes "langue des signes", 2038 : elles traduisent en direct la langue des signes
// en texte, et la parole en signes, dans les deux sens.
//
// Une paire de lunettes fines posée sur un support de vitrine, une ligne de sous-titres
// devant les verres, et deux mains sculptées en céramique blanche qui font des signes.
// Style sobre (verre, métal, bois, céramique), pensé pour un musée clair.
// Uniquement des formes de base : la paume est une sphère aplatie (une "boîte arrondie"),
// les doigts sont des cylindres terminés par des petites sphères (comme des capsules).

// --- Les lunettes (dimensions réelles, puis agrandies) ---
const ECHELLE_LUNETTES = 2;      // agrandies 2 fois, pour bien se voir dans la vitrine
const Y_LUNETTES = 0.42;         // hauteur du centre des verres
const RAYON_VERRE = 0.026;
const ECART_VERRES = 0.036;      // du milieu au centre de chaque verre
const OVALE = 1.15;              // les verres sont un peu plus larges que hauts

// --- Les sous-titres ---
const LARGEUR_SOUS_TITRE = 0.34;
const HAUTEUR_SOUS_TITRE = 0.055;
const Y_SOUS_TITRE = Y_LUNETTES - RAYON_VERRE * ECHELLE_LUNETTES - 0.035; // juste sous les verres
const Z_SOUS_TITRE = 0.17;       // devant les lunettes
const TEXTES = ['Bonjour', 'Merci', "Je t'entends"];

// --- Les mains ---
const X_MAINS = 0.3;             // une main de chaque côté des lunettes
const Y_MAINS = 0.28;            // hauteur du poignet (le haut de la tige)

// Les 3 gestes. Pour chaque main : [penche avant/arrière, tourne, penche sur le côté,
// pli de l'index, du majeur, de l'annulaire, de l'auriculaire, écart du pouce, pli du pouce].
// Les angles sont en radians. Ils sont écrits pour la main de droite ; la main de gauche
// est le reflet (animer inverse les rotations "tourne" et "côté").
const GESTES = [
  { // "Bonjour" : mains ouvertes, doigts serrés, paumes vers le visiteur, un peu écartées
    droite: [-0.1, 0, -0.25, 0, 0, 0, 0, 0.55, 0],
    gauche: [-0.1, 0, -0.25, 0, 0, 0, 0, 0.55, 0],
  },
  { // "Merci" : mains ouvertes qui s'avancent, paumes vers le haut (on "offre")
    droite: [0.75, 0.15, -0.1, 0.15, 0.15, 0.15, 0.2, 0.35, 0.2],
    gauche: [0.75, 0.15, -0.1, 0.15, 0.15, 0.15, 0.2, 0.35, 0.2],
  },
  { // "Je t'entends" : la droite montre (index levé), la gauche fait un cornet (main en C)
    droite: [0, 0, 0.15, 0, 1.4, 1.4, 1.3, 0.2, 1.0],
    gauche: [0.1, 0.6, -0.2, 0.7, 0.75, 0.75, 0.7, 0.9, 0.3],
  },
];
const DUREE_GESTE = 3.6;         // durée d'un geste (transition comprise)
const DUREE_TRANSITION = 1.0;    // les mains passent d'un geste à l'autre
const T_CHANGE_TEXTE = 0.4;      // le sous-titre change au milieu du fondu

// Les doigts : [position x (pour la main de droite), hauteur de départ, longueur, rayon]
// L'index est du côté du pouce (vers le milieu de la vitrine).
const DOIGTS = [
  [-0.027, 0.16, 0.07, 0.0085],   // index
  [-0.009, 0.165, 0.078, 0.0088], // majeur
  [0.009, 0.162, 0.072, 0.0085],  // annulaire
  [0.026, 0.152, 0.058, 0.0075],  // auriculaire
];

// Ajoute un cylindre fin entre deux points A et B
function ajouterBarre(parent, a, b, rayon, materiau) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, direction.length(), 10), materiau);
  barre.position.copy(a).add(b).multiplyScalar(0.5);
  barre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(barre);
}

// Dessine un sous-titre : le texte seul, sur fond transparent (le fond givré est un autre objet)
function creerTextureSousTitre(texte) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 166;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c2a27';
  ctx.font = '600 92px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, 512, 88, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Un segment de doigt : un cylindre qui part de l'origine vers le haut, arrondi au bout
function ajouterSegment(parent, longueur, rayon, materiau, bout) {
  const segment = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, longueur, 16), materiau);
  segment.position.y = longueur / 2;
  parent.add(segment);
  const rond = new THREE.Mesh(new THREE.SphereGeometry(rayon, 16, 12), materiau);
  rond.position.y = longueur; // l'articulation (ou le bout du doigt)
  parent.add(rond);
  if (bout) return null;
  // L'articulation suivante, au bout de ce segment
  const pivot = new THREE.Group();
  pivot.position.y = longueur;
  parent.add(pivot);
  return pivot;
}

// Une main sculptée. cote = 1 pour la main de droite, -1 pour la main de gauche (reflet).
// Son origine est le bas de l'avant-bras ; les doigts montent le long de y, la paume
// regarde vers le visiteur (+z).
function creerMain(nom, cote, ceramique) {
  const main = new THREE.Group();
  main.name = nom;

  // L'avant-bras (court, comme une sculpture) et la paume
  const avantBras = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.075, 24), ceramique);
  avantBras.position.y = 0.0375;
  main.add(avantBras);
  const paume = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), ceramique);
  paume.scale.set(0.042, 0.052, 0.017); // une sphère très aplatie : une paume arrondie
  paume.position.y = 0.12;
  main.add(paume);

  // Les 4 doigts : deux segments chacun, avec une articulation qui se plie vers la paume
  DOIGTS.forEach(([x, y, longueur, rayon], i) => {
    const base = new THREE.Group();
    base.name = `${nom}-doigt${i}`;
    base.position.set(cote * x, y, 0.002);
    main.add(base);
    const milieu = ajouterSegment(base, longueur * 0.55, rayon, ceramique, false);
    milieu.name = `${nom}-doigt${i}-milieu`;
    ajouterSegment(milieu, longueur * 0.45, rayon * 0.92, ceramique, true);
  });

  // Le pouce : part du bas de la paume, côté intérieur, et monte en biais
  const pouce = new THREE.Group();
  pouce.name = `${nom}-pouce`;
  pouce.position.set(-cote * 0.034, 0.095, 0.006);
  main.add(pouce);
  const bout = ajouterSegment(pouce, 0.035, 0.0095, ceramique, false);
  ajouterSegment(bout, 0.028, 0.0088, ceramique, true);

  return main;
}

export function creerLunettes() {
  const groupe = new THREE.Group();
  groupe.name = 'lunettes';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux sobres et réalistes ---
  const bois = new THREE.MeshStandardMaterial({ color: 0xa47b55, roughness: 0.6 });
  const acier = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.5, roughness: 0.3 });
  const monture = new THREE.MeshStandardMaterial({ color: 0xb8955a, metalness: 0.55, roughness: 0.3 }); // laiton doux
  const verreTeinte = new THREE.MeshStandardMaterial({
    color: 0xa9bccb, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, depthWrite: false,
  });
  const ceramique = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4, metalness: 0 });

  // --- Le support de vitrine des lunettes : un socle en bois, une tige, un repose-nez ---
  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.14), bois);
  socle.position.set(0, 0.01, -0.03);
  contenu.add(socle);
  const hautTige = Y_LUNETTES + 0.004;
  ajouterBarre(contenu, new THREE.Vector3(0, 0.02, -0.03), new THREE.Vector3(0, hautTige - 0.02, -0.03), 0.005, acier);
  // Le repose-nez : une petite barre qui avance sous le pont des lunettes
  ajouterBarre(contenu, new THREE.Vector3(0, hautTige - 0.02, -0.03), new THREE.Vector3(0, hautTige - 0.004, 0), 0.004, acier);

  // --- Les lunettes (dimensions réelles, dans un groupe agrandi) ---
  const lunettes = new THREE.Group();
  lunettes.name = 'paire';
  lunettes.position.set(0, Y_LUNETTES, 0);
  lunettes.scale.setScalar(ECHELLE_LUNETTES);
  contenu.add(lunettes);
  for (const cote of [-1, 1]) {
    // Le cercle de la monture (un tore fin, un peu ovale) et le verre teinté
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(RAYON_VERRE, 0.0016, 10, 64), monture);
    cercle.scale.x = OVALE;
    cercle.position.x = cote * ECART_VERRES;
    lunettes.add(cercle);
    const verre = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_VERRE, RAYON_VERRE, 0.0012, 48), verreTeinte);
    verre.rotation.x = Math.PI / 2; // le disque face au visiteur
    verre.scale.x = OVALE;
    verre.position.x = cote * ECART_VERRES;
    lunettes.add(verre);
    // Le capteur discret (petite caméra) en haut, à l'extérieur du verre
    const capteur = new THREE.Mesh(
      new THREE.SphereGeometry(0.0025, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.3, metalness: 0.3 })
    );
    capteur.position.set(cote * (ECART_VERRES + RAYON_VERRE * 0.8), RAYON_VERRE * 0.62, 0.002);
    lunettes.add(capteur);
    // La branche : part du bord extérieur et file vers l'arrière, puis descend un peu
    const xBord = cote * (ECART_VERRES + RAYON_VERRE * OVALE);
    const charniere = new THREE.Vector3(xBord, 0.008, 0);
    const coude = new THREE.Vector3(xBord + cote * 0.004, 0.008, -0.11);
    const finBranche = new THREE.Vector3(xBord + cote * 0.004, -0.01, -0.135);
    ajouterBarre(lunettes, charniere, coude, 0.0014, monture);
    ajouterBarre(lunettes, coude, finBranche, 0.0014, monture);
  }
  // Le pont, entre les deux verres : un demi-tore fin
  const pont = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0015, 8, 20, Math.PI), monture);
  pont.position.y = 0.004;
  lunettes.add(pont);

  // --- La ligne de sous-titres : une plaque givrée et le texte, devant les verres ---
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_SOUS_TITRE, HAUTEUR_SOUS_TITRE, 0.003),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, roughness: 0.25, depthWrite: false })
  );
  plaque.position.set(0, Y_SOUS_TITRE, Z_SOUS_TITRE);
  contenu.add(plaque);
  const textures = TEXTES.map(creerTextureSousTitre);
  groupe.userData.textures = textures; // animer() s'en sert pour changer le texte
  const texte = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR_SOUS_TITRE * 0.95, HAUTEUR_SOUS_TITRE * 0.95),
    new THREE.MeshBasicMaterial({ map: textures[0], transparent: true, opacity: 1, depthWrite: false })
  );
  texte.name = 'sous-titre';
  texte.position.set(0, Y_SOUS_TITRE, Z_SOUS_TITRE + 0.0025);
  contenu.add(texte);

  // --- Les deux mains, chacune sur une tige et un petit socle en bois ---
  for (const [cote, nom] of [[1, 'main-droite'], [-1, 'main-gauche']]) {
    const x = cote * X_MAINS;
    const socleMain = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.018, 40), bois);
    socleMain.position.set(x, 0.009, 0);
    contenu.add(socleMain);
    ajouterBarre(contenu, new THREE.Vector3(x, 0.018, 0), new THREE.Vector3(x, Y_MAINS + 0.01, 0), 0.004, acier);
    const main = creerMain(nom, cote, ceramique);
    main.position.set(x, Y_MAINS, 0);
    main.userData.cote = cote;
    contenu.add(main);
  }

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Applique à une main un mélange de deux poses (s = 0 : pose a, s = 1 : pose b)
function poserMain(objet, nom, a, b, s) {
  const main = objet.getObjectByName(nom);
  if (!main) return;
  const valeur = (k) => a[k] + (b[k] - a[k]) * s; // mélange de la valeur numéro k
  const cote = main.userData.cote;
  main.rotation.set(valeur(0), cote * valeur(1), cote * valeur(2));
  for (let i = 0; i < 4; i++) {
    const base = main.getObjectByName(`${nom}-doigt${i}`);
    const milieu = main.getObjectByName(`${nom}-doigt${i}-milieu`);
    const pli = valeur(3 + i);
    if (base) base.rotation.x = pli;            // le doigt se plie vers la paume
    if (milieu) milieu.rotation.x = pli * 0.9;  // et sa 2e phalange aussi
  }
  const pouce = main.getObjectByName(`${nom}-pouce`);
  if (pouce) {
    pouce.rotation.z = cote * valeur(7);         // écarté vers l'intérieur
    pouce.rotation.x = valeur(8);                // replié sur la paume
  }
}

// Animation : les mains passent lentement d'un geste à l'autre (3 gestes en boucle),
// et le sous-titre change avec un léger fondu à chaque geste.
export function animer(objet, temps) {
  const numero = Math.floor(temps / DUREE_GESTE);       // combien de gestes déjà faits
  const actuel = numero % GESTES.length;
  const precedent = (actuel + GESTES.length - 1) % GESTES.length;
  const t = temps % DUREE_GESTE;

  // 1. Les mains : transition douce du geste précédent vers le geste actuel, puis pause
  const avance = Math.min(t / DUREE_TRANSITION, 1);
  const s = avance * avance * (3 - 2 * avance); // démarre et arrive en douceur
  poserMain(objet, 'main-droite', GESTES[precedent].droite, GESTES[actuel].droite, s);
  poserMain(objet, 'main-gauche', GESTES[precedent].gauche, GESTES[actuel].gauche, s);
  // Une très légère respiration, pour que les sculptures aient l'air vivantes
  for (const nom of ['main-droite', 'main-gauche']) {
    const main = objet.getObjectByName(nom);
    if (main) main.position.y = Y_MAINS + 0.004 * Math.sin(temps * 1.5 + main.userData.cote);
  }

  // 2. Le sous-titre : l'ancien texte s'efface, le nouveau apparaît (fondu)
  const texte = objet.getObjectByName('sous-titre');
  const textures = objet.userData.textures;
  if (texte && textures) {
    if (t < T_CHANGE_TEXTE) {
      texte.material.map = textures[precedent];
      texte.material.opacity = 1 - t / T_CHANGE_TEXTE;
    } else {
      texte.material.map = textures[actuel];
      texte.material.opacity = Math.min(1, (t - T_CHANGE_TEXTE) / (DUREE_TRANSITION - T_CHANGE_TEXTE));
    }
  }
}
