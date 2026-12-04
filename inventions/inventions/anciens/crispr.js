import * as THREE from 'three';

// CRISPR, prix Nobel de chimie 2020 (Emmanuelle Charpentier et Jennifer Doudna) :
// les "ciseaux génétiques" qui coupent l'ADN à un endroit précis pour corriger un gène.
//
// Une double hélice d'ADN (deux brins de petites sphères reliés par des barreaux colorés)
// et une paire de ciseaux dorés lumineux à mi-hauteur. Uniquement des formes de base.

// --- L'hélice (en mètres) ---
const NOMBRE_BARREAUX = 24;          // 12 barreaux par tour
const TOURS = 2;
const RAYON_HELICE = 0.12;
const Y_BAS = 0.05;                  // hauteur du premier barreau
const Y_HAUT = 0.85;                 // hauteur du dernier barreau
const RAYON_PERLE = 0.016;           // les petites sphères des brins
const PERLES_PAR_BARREAU = 2;        // nombre de sphères entre deux barreaux (brins bien continus)

// Couleurs des 4 bases. Dans l'ADN, A va toujours avec T, et C avec G.
const COULEURS = { A: 0xef476f, T: 0xffa94d, C: 0x2ec4b6, G: 0x8ac926 };
// Les paires de bases utilisées, dans l'ordre
const PAIRES = ['AT', 'CG', 'TA', 'GC'];
// Suite des paires le long de l'hélice (un peu irrégulière, comme un vrai gène)
const SEQUENCE = 'AT CG GC AT TA CG AT GC TA TA CG GC AT CG TA GC AT AT GC CG TA AT CG GC'.split(' ');

const INDEX_CIBLE = NOMBRE_BARREAUX / 2;  // le barreau en face des ciseaux, à mi-hauteur

// --- Les ciseaux ---
const X_CISEAUX = 0.2;               // position du pivot (à droite de l'hélice)
const LONGUEUR_LAME = 0.17;          // du pivot à la pointe (vers l'hélice)
const LONGUEUR_MANCHE = 0.06;        // du pivot à l'anneau
const RAYON_ANNEAU = 0.025;
const OUVERTURE = 0.35;              // demi-angle d'ouverture (en radians, environ 20°)

// --- Animation (un cycle) ---
const DUREE_CYCLE = 5;
const T_FERME = [2.0, 2.4];          // les ciseaux se referment
const T_LUEUR = [2.4, 3.2];          // le barreau coupé s'illumine en doré
const T_REMPLACE = 3.2;              // il est remplacé par une nouvelle paire de bases
const T_OUVRE = [3.4, 4.0];          // les ciseaux se rouvrent

// Hauteur et angle du barreau numéro i
function hauteurBarreau(i) {
  return Y_BAS + (i / (NOMBRE_BARREAUX - 1)) * (Y_HAUT - Y_BAS);
}
function angleBarreau(i) {
  return (i / NOMBRE_BARREAUX) * TOURS * Math.PI * 2;
}

// Crée une demi-barre (de l'axe de l'hélice jusqu'à un brin), le long de l'axe x
function creerDemiBarreau(materiau, sens) {
  const longueur = RAYON_HELICE - RAYON_PERLE * 0.5;
  const demi = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, longueur, 10), materiau);
  demi.rotation.z = Math.PI / 2;     // cylindre couché le long de l'axe x
  demi.position.x = (sens * longueur) / 2;
  return demi;
}

// Crée une lame des ciseaux (avec son manche et son anneau) dans un groupe qui pivote
function creerLame(materiau, decalageZ) {
  const lame = new THREE.Group();
  lame.position.z = decalageZ;       // les deux lames sont l'une devant l'autre

  // La lame : une boîte fine qui part du pivot vers la gauche (vers l'hélice)
  const tranchant = new THREE.Mesh(new THREE.BoxGeometry(LONGUEUR_LAME, 0.014, 0.004), materiau);
  tranchant.position.x = -LONGUEUR_LAME / 2;
  lame.add(tranchant);

  // Le manche : vers la droite, terminé par un anneau
  const manche = new THREE.Mesh(new THREE.BoxGeometry(LONGUEUR_MANCHE, 0.01, 0.004), materiau);
  manche.position.x = LONGUEUR_MANCHE / 2;
  lame.add(manche);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(RAYON_ANNEAU, 0.005, 10, 32), materiau);
  anneau.position.x = LONGUEUR_MANCHE + RAYON_ANNEAU;
  lame.add(anneau);

  return lame;
}

export function creerCrispr() {
  const groupe = new THREE.Group();
  groupe.name = 'crispr';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- La double hélice (elle tourne sur elle-même) ---
  const helice = new THREE.Group();
  helice.name = 'helice';
  contenu.add(helice);

  // Les deux brins : un bleu, un violet
  const geometriePerle = new THREE.SphereGeometry(RAYON_PERLE, 14, 10);
  const brinBleu = new THREE.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.35, metalness: 0.2 });
  const brinViolet = new THREE.MeshStandardMaterial({ color: 0x9b5de5, roughness: 0.35, metalness: 0.2 });
  const nombrePerles = (NOMBRE_BARREAUX - 1) * PERLES_PAR_BARREAU + 1;
  for (let j = 0; j < nombrePerles; j++) {
    const t = j / PERLES_PAR_BARREAU;          // position "en barreaux" (peut être entre deux)
    const angle = angleBarreau(t);
    const y = hauteurBarreau(t);
    for (const [materiau, decalage] of [[brinBleu, 0], [brinViolet, Math.PI]]) {
      const perle = new THREE.Mesh(geometriePerle, materiau);
      perle.position.set(
        Math.cos(angle + decalage) * RAYON_HELICE,
        y,
        Math.sin(angle + decalage) * RAYON_HELICE
      );
      helice.add(perle);
    }
  }

  // Les barreaux : chaque barreau = deux demi-barres de couleurs complémentaires (A-T ou C-G)
  const materiauxBases = {};
  for (const base of 'ATCG') {
    materiauxBases[base] = new THREE.MeshStandardMaterial({ color: COULEURS[base], roughness: 0.4 });
  }
  for (let i = 0; i < NOMBRE_BARREAUX; i++) {
    const barreau = new THREE.Group();
    barreau.position.y = hauteurBarreau(i);
    barreau.rotation.y = -angleBarreau(i); // orienté du brin bleu au brin violet
    const paire = SEQUENCE[i];

    if (i === INDEX_CIBLE) {
      // Le barreau visé par les ciseaux a ses propres matériaux : animer() change
      // leur couleur et les fait briller, sans toucher aux autres barreaux.
      barreau.name = 'barreau-cible';
      for (const [nom, sens] of [['cible-a', 1], ['cible-b', -1]]) {
        const materiau = new THREE.MeshStandardMaterial({
          color: COULEURS[paire[sens > 0 ? 0 : 1]],
          roughness: 0.4,
          emissive: 0xffc23a,
          emissiveIntensity: 0,
        });
        const demi = creerDemiBarreau(materiau, sens);
        demi.name = nom;
        barreau.add(demi);
      }
    } else {
      barreau.add(creerDemiBarreau(materiauxBases[paire[0]], 1));
      barreau.add(creerDemiBarreau(materiauxBases[paire[1]], -1));
    }
    helice.add(barreau);
  }

  // --- Les ciseaux dorés lumineux (immobiles, à droite, à mi-hauteur) ---
  const or = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.7,
    roughness: 0.25,
    emissive: 0xffb000,
    emissiveIntensity: 0.6,
  });
  const ciseaux = new THREE.Group();
  ciseaux.name = 'ciseaux';
  ciseaux.position.set(X_CISEAUX, hauteurBarreau(INDEX_CIBLE), 0);
  contenu.add(ciseaux);

  const lameHaut = creerLame(or, 0.004);
  lameHaut.name = 'lame-haut';
  ciseaux.add(lameHaut);
  const lameBas = creerLame(or, -0.004);
  lameBas.name = 'lame-bas';
  ciseaux.add(lameBas);

  // Petite vis au pivot
  const vis = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 16), or);
  vis.rotation.x = Math.PI / 2;
  ciseaux.add(vis);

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

// Animation : l'hélice tourne ; les ciseaux se ferment, le barreau visé brille en doré,
// puis il est remplacé par une autre paire de bases (la "correction") ; en boucle.
export function animer(objet, temps) {
  const helice = objet.getObjectByName('helice');
  if (helice) helice.rotation.y = temps * 0.25;

  const tCycle = temps % DUREE_CYCLE;
  const numeroCycle = Math.floor(temps / DUREE_CYCLE);

  // 1. Les ciseaux : ouverts, puis fermés, puis rouverts
  const fermeture = entre(tCycle, T_FERME) - entre(tCycle, T_OUVRE); // 0 = ouvert, 1 = fermé
  const angle = OUVERTURE * (1 - fermeture) + 0.02;
  const lameHaut = objet.getObjectByName('lame-haut');
  const lameBas = objet.getObjectByName('lame-bas');
  if (lameHaut) lameHaut.rotation.z = -angle; // la pointe (à gauche) monte
  if (lameBas) lameBas.rotation.z = angle;    // la pointe (à gauche) descend

  // 2. Le barreau visé : il brille en doré, puis change de paire de bases
  const a = objet.getObjectByName('cible-a');
  const b = objet.getObjectByName('cible-b');
  const barreau = objet.getObjectByName('barreau-cible');
  if (a && b && barreau) {
    const remplace = tCycle >= T_REMPLACE;
    // Chaque cycle passe à la paire suivante : AT → CG → TA → GC → AT…
    const paire = PAIRES[(numeroCycle + (remplace ? 1 : 0)) % PAIRES.length];
    a.material.color.setHex(COULEURS[paire[0]]);
    b.material.color.setHex(COULEURS[paire[1]]);

    // Lueur dorée : monte pendant T_LUEUR, puis s'éteint doucement après le remplacement
    const lueur = remplace ? Math.max(0, 1 - (tCycle - T_REMPLACE) / 0.8) : entre(tCycle, T_LUEUR);
    a.material.emissiveIntensity = 2.5 * lueur;
    b.material.emissiveIntensity = 2.5 * lueur;

    // Le nouveau barreau "pousse" depuis l'axe de l'hélice
    const pousse = remplace ? Math.min(1, (tCycle - T_REMPLACE) / 0.4) : 1;
    barreau.scale.set(Math.max(0.05, pousse), 1, Math.max(0.05, pousse));
  }
}
