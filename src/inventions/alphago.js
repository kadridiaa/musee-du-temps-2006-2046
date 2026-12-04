import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materiau, copieMateriau, texture } from './materiaux.js';

// AlphaGo bat le champion du monde de go, 2016.
// Un vrai goban (plateau de go traditionnel) en bois clair veiné, épais, sur quatre petits
// pieds, avec ses lignes noires. Pierres noires en ardoise mate, pierres blanches en coquillage
// brillant, deux bols en bois avec couvercle. À côté, une petite plaque de verre gravée
// "Coup 37" : le coup inattendu d'AlphaGo (qui jouait les noirs) lors de la 2e partie.
// Toutes les 9 secondes, une pierre noire se pose lentement sur la 5e ligne, comme ce coup.

// --- Le goban, aux proportions réelles (en mètres) ---
const LARGEUR = 0.454;           // de gauche à droite
const PROFONDEUR = 0.424;        // d'avant en arrière
const EPAISSEUR = 0.12;
const HAUTEUR_PIEDS = 0.085;
const Y_DESSUS = HAUTEUR_PIEDS + EPAISSEUR;
const ECART_X = 0.022;           // l'écart entre deux lignes
const ECART_Z = 0.0225;          // (un peu plus long dans la profondeur, comme un vrai goban)

// --- Les pierres (22 mm de diamètre, 9 mm d'épaisseur) ---
const RAYON_PIERRE = 0.0107;
const APLATI = 0.42;             // une sphère aplatie : la forme bombée des deux côtés
const Y_PIERRE = Y_DESSUS + RAYON_PIERRE * APLATI;

// Pierres déjà posées : [colonne, ligne, couleur] (n = noire, b = blanche), de 0 à 18
const PIERRES = [
  [3, 3, 'n'], [15, 15, 'b'], [15, 3, 'n'], [3, 15, 'b'], [2, 5, 'n'],
  [16, 13, 'b'], [13, 2, 'n'], [5, 16, 'b'], [9, 3, 'n'], [15, 9, 'b'],
  [4, 9, 'n'], [9, 15, 'b'], [16, 5, 'b'], [13, 16, 'n'], [10, 13, 'b'],
];
// Le coup 37 : une pierre noire sur la 5e ligne (colonne 4 en comptant depuis 0, donc la 5e)
const COUP_37 = [4, 13];

// --- Les bols (go-ke) ---
const X_BOLS = 0.34;

// --- Animation ---
const DUREE_CYCLE = 9;
const T_APPARITION = [0.5, 1.5]; // la pierre apparaît au-dessus du plateau
const T_POSE = [1.5, 3.5];       // elle descend lentement
const T_EFFACEMENT = [7.6, 8.6]; // puis s'efface
const HAUTEUR_DEPART = 0.07;     // elle part 7 cm au-dessus du plateau

// Position d'une intersection du plateau
const xIntersection = (colonne) => (colonne - 9) * ECART_X;
const zIntersection = (ligne) => (ligne - 9) * ECART_Z;

// Dessine le dessus du goban : le veinage du bois, puis les 19 × 19 lignes et les 9 points
function creerTextureDessus() {
  const taille = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  // Le bois clair de la bibliothèque, étiré pour que les veines suivent la longueur
  ctx.drawImage(texture('boisClair').image, 0, 0, taille, taille);
  ctx.fillStyle = 'rgba(235, 200, 140, 0.25)'; // un ton plus doré (le kaya, bois des gobans)
  ctx.fillRect(0, 0, taille, taille);
  // Les lignes : noires et fines, comme tracées à la laque
  const px = (x) => (x / LARGEUR + 0.5) * taille;
  const pz = (z) => (z / PROFONDEUR + 0.5) * taille;
  ctx.strokeStyle = '#1b1712';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 19; i++) {
    ctx.beginPath();
    ctx.moveTo(px(xIntersection(i)), pz(zIntersection(0)));
    ctx.lineTo(px(xIntersection(i)), pz(zIntersection(18)));
    ctx.moveTo(px(xIntersection(0)), pz(zIntersection(i)));
    ctx.lineTo(px(xIntersection(18)), pz(zIntersection(i)));
    ctx.stroke();
  }
  // Les 9 points de repère (hoshi)
  ctx.fillStyle = '#1b1712';
  for (const c of [3, 9, 15]) {
    for (const l of [3, 9, 15]) {
      ctx.beginPath();
      ctx.arc(px(xIntersection(c)), pz(zIntersection(l)), 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Dessine la gravure de la plaque de verre : du texte blanc dépoli sur fond transparent
function creerTextureGravure() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Une gravure dans le verre : le creux est dépoli (blanc) avec un bord légèrement sombre.
  // On dessine deux fois : l'ombre fine décalée, puis le dépoli.
  for (const [couleur, decalage] of [['rgba(70, 70, 70, 0.45)', 2], ['rgba(250, 250, 250, 0.95)', 0]]) {
    ctx.fillStyle = couleur;
    ctx.font = '600 112px Georgia, serif';
    ctx.fillText('Coup 37', 256 + decalage, 130 + decalage);
    ctx.font = '34px Georgia, serif';
    ctx.fillText('AlphaGo  ·  Séoul  ·  2016', 256 + decalage, 232 + decalage);
    ctx.fillRect(126 + decalage, 186 + decalage, 260, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Profil d'un pied de goban (la forme du fruit du gardénia, comme les vrais pieds)
function creerGeometriePied() {
  const profil = [
    [0, 0], [0.02, 0], [0.028, 0.008], [0.033, 0.025], [0.032, 0.045],
    [0.026, 0.062], [0.02, 0.07], [0.022, 0.078], [0.03, 0.082], [0.03, HAUTEUR_PIEDS], [0, HAUTEUR_PIEDS],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profil, 40);
}

// Profil d'un bol (go-ke) : creux, avec un petit pied et un bord arrondi
function creerGeometrieBol() {
  const profil = [
    [0, 0.006], [0.04, 0.006], [0.042, 0], [0.05, 0.002], [0.06, 0.018], [0.066, 0.04],
    [0.064, 0.06], [0.058, 0.07], [0.054, 0.071], [0.053, 0.066], [0.056, 0.05],
    [0.05, 0.025], [0.035, 0.013], [0, 0.011],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profil, 56);
}

// Profil d'un couvercle : un dôme bas, avec une lèvre qui s'emboîte dans le bol
function creerGeometrieCouvercle() {
  const profil = [
    [0, 0.024], [0.03, 0.022], [0.05, 0.015], [0.059, 0.006], [0.06, 0.001],
    [0.056, 0], [0.052, -0.004], [0.05, -0.004], [0.05, 0.004], [0.03, 0.014], [0, 0.016],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profil, 56);
}

export function creerAlphago() {
  const groupe = new THREE.Group();
  groupe.name = 'alphago';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux ---
  const boisClair = materiau('boisClair');
  const boisBol = copieMateriau('boisSombre', { color: 0xd9b48c }); // bois de mûrier, plus clair, verni
  const ardoise = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.72, metalness: 0 });
  const coquillage = new THREE.MeshPhysicalMaterial({
    color: 0xf6f3ec, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.3, sheenColor: 0xffffff,
  });

  // --- Le goban : un bloc épais aux arêtes adoucies, et le dessus quadrillé ---
  const bloc = new THREE.Mesh(new RoundedBoxGeometry(LARGEUR, EPAISSEUR, PROFONDEUR, 4, 0.004), boisClair);
  bloc.position.y = HAUTEUR_PIEDS + EPAISSEUR / 2;
  contenu.add(bloc);
  const dessus = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR - 0.006, PROFONDEUR - 0.006),
    new THREE.MeshPhysicalMaterial({ map: creerTextureDessus(), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 })
  );
  dessus.rotation.x = -Math.PI / 2;
  dessus.position.y = Y_DESSUS + 0.0004;
  contenu.add(dessus);

  // Les quatre pieds
  const geometriePied = creerGeometriePied();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pied = new THREE.Mesh(geometriePied, boisClair);
      pied.position.set(sx * (LARGEUR / 2 - 0.065), 0, sz * (PROFONDEUR / 2 - 0.065));
      contenu.add(pied);
    }
  }

  // --- Les pierres déjà jouées ---
  const geometriePierre = new THREE.SphereGeometry(RAYON_PIERRE, 32, 16);
  for (const [colonne, ligne, couleur] of PIERRES) {
    const pierre = new THREE.Mesh(geometriePierre, couleur === 'n' ? ardoise : coquillage);
    pierre.scale.y = APLATI;
    pierre.position.set(xIntersection(colonne), Y_PIERRE, zIntersection(ligne));
    contenu.add(pierre);
  }

  // --- Les deux bols : à gauche les noires (fermé), à droite les blanches (ouvert) ---
  const geometrieBol = creerGeometrieBol();
  const geometrieCouvercle = creerGeometrieCouvercle();
  const bolNoir = new THREE.Mesh(geometrieBol, boisBol);
  bolNoir.position.set(-X_BOLS, 0, -0.06);
  contenu.add(bolNoir);
  const couvercleNoir = new THREE.Mesh(geometrieCouvercle, boisBol);
  couvercleNoir.position.set(-X_BOLS, 0.071, -0.06);
  contenu.add(couvercleNoir);

  const bolBlanc = new THREE.Mesh(geometrieBol, boisBol);
  bolBlanc.position.set(X_BOLS, 0, -0.06);
  contenu.add(bolBlanc);
  // Des pierres blanches dans le bol ouvert, en petit tas
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4;
    const r = k === 0 ? 0 : 0.016 + (k % 3) * 0.009;
    const pierre = new THREE.Mesh(geometriePierre, coquillage);
    pierre.scale.y = APLATI;
    pierre.position.set(X_BOLS + Math.cos(a) * r, 0.056 + (k === 0 ? 0.004 : 0), -0.06 + Math.sin(a) * r);
    pierre.rotation.set((k % 3) * 0.15, 0, (k % 2) * 0.12);
    contenu.add(pierre);
  }
  // Son couvercle retourné à côté, avec deux pierres noires capturées dedans
  const couvercleBlanc = new THREE.Mesh(geometrieCouvercle, boisBol);
  couvercleBlanc.rotation.x = Math.PI;
  couvercleBlanc.position.set(X_BOLS + 0.005, 0.024, 0.1);
  contenu.add(couvercleBlanc);
  for (const [dx, dz] of [[-0.012, 0.004], [0.011, -0.006]]) {
    const capturee = new THREE.Mesh(geometriePierre, ardoise);
    capturee.scale.y = APLATI;
    capturee.position.set(X_BOLS + 0.005 + dx, 0.013, 0.1 + dz);
    contenu.add(capturee);
  }

  // --- La plaque de verre gravée "Coup 37", sur un petit support en laiton ---
  const plaque = new THREE.Group();
  plaque.position.set(-0.13, 0, PROFONDEUR / 2 + 0.06); // devant le goban
  plaque.rotation.y = 0.15; // légèrement tournée vers le visiteur
  contenu.add(plaque);
  const verre = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.094, 0.008, 3, 0.002), materiau('verre'));
  verre.position.y = 0.014 + 0.047;
  verre.rotation.x = -0.18; // légèrement inclinée vers l'arrière
  plaque.add(verre);
  const gravure = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.0875),
    new THREE.MeshStandardMaterial({ map: creerTextureGravure(), transparent: true, roughness: 0.6, depthWrite: false })
  );
  gravure.position.z = 0.0042;
  verre.add(gravure);
  const socle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.016, 0.03, 2, 0.004), materiau('laiton'));
  socle.position.y = 0.008;
  plaque.add(socle);

  // --- La pierre noire du coup 37 (son propre matériau, pour apparaître et s'effacer) ---
  const pierreJouee = new THREE.Mesh(geometriePierre, copieMateriau('plastiqueMat', {
    color: 0x1d1e20, roughness: 0.72, transparent: true, opacity: 0,
  }));
  pierreJouee.name = 'pierre-jouee';
  pierreJouee.scale.y = APLATI;
  pierreJouee.position.set(xIntersection(COUP_37[0]), Y_PIERRE, zIntersection(COUP_37[1]));
  contenu.add(pierreJouee);

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Avancement de 0 à 1 entre deux instants (0 avant, 1 après)
function entre(t, debut, fin) {
  return Math.min(Math.max((t - debut) / (fin - debut), 0), 1);
}

// Animation (toutes les 9 s) : la pierre noire du coup 37 apparaît au-dessus du plateau,
// descend lentement se poser sur la 5e ligne, reste un moment, puis s'efface.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const pierre = objet.getObjectByName('pierre-jouee');
  if (!pierre) return;
  const descente = entre(t, T_POSE[0], T_POSE[1]);
  const douce = descente * descente * (3 - 2 * descente); // démarre et s'arrête en douceur
  pierre.position.y = Y_PIERRE + HAUTEUR_DEPART * (1 - douce);
  pierre.material.opacity = entre(t, T_APPARITION[0], T_APPARITION[1]) * (1 - entre(t, T_EFFACEMENT[0], T_EFFACEMENT[1]));
  pierre.visible = pierre.material.opacity > 0.001;
}
