import * as THREE from 'three';

// AlphaGo bat le champion du monde de go, 2016.
// Un plateau de go avec quelques pierres, et au-dessus un petit réseau de neurones lumineux.
// Le réseau "réfléchit" (des impulsions le parcourent), puis une pierre blanche descend
// et se pose sur le plateau. Uniquement des formes de base.

// --- Le plateau (en mètres) ---
const COTE_PLATEAU = 0.6;
const EPAISSEUR_PLATEAU = 0.08;
const MARGE = 0.03;                                   // bord du plateau avant la première ligne
const ECART_LIGNES = (COTE_PLATEAU - 2 * MARGE) / 18; // 19 lignes → 18 intervalles (3 cm)
const RAYON_PIERRE = 0.014;
const APLATI = 0.45;                                  // les pierres sont des sphères aplaties

// Pierres déjà posées : [colonne, ligne, couleur] (n = noire, b = blanche), de 0 à 18
const PIERRES = [
  [3, 3, 'n'], [15, 15, 'b'], [15, 3, 'n'], [3, 15, 'b'], [2, 5, 'n'],
  [16, 13, 'b'], [13, 2, 'n'], [5, 16, 'b'], [9, 3, 'n'], [15, 9, 'b'],
  [4, 9, 'n'], [9, 15, 'b'], [10, 10, 'n'], [11, 9, 'b'], [16, 5, 'n'],
];
// Intersections libres où la pierre blanche animée vient se poser, à tour de rôle
const CIBLES = [[9, 9], [12, 6], [6, 12], [12, 12], [6, 6], [10, 4]];

// --- Le réseau de neurones (au-dessus du plateau, face au visiteur) ---
const COUCHES = [3, 4, 4, 1];             // nombre de neurones par couche, de gauche à droite
const X_COUCHES = [-0.22, -0.075, 0.075, 0.22];
const Y_RESEAU = 0.74;                    // hauteur du centre du réseau
const ECART_NEURONES = 0.07;
const RAYON_NEURONE = 0.018;

// --- Animation (un cycle) ---
const DUREE_CYCLE = 4.5;
const DUREE_PASSAGE = 0.45;               // temps pour passer d'une couche à la suivante
const FIN_RESEAU = (COUCHES.length - 1) * DUREE_PASSAGE; // 1,35 s
const T_POSE = FIN_RESEAU + 0.75;         // la pierre touche le plateau
const T_DISPARAIT = [3.3, 3.6];           // la pierre s'efface
const Y_DEPART_PIERRE = 0.62;             // la pierre part juste sous le réseau

// Position (x, z) d'une intersection du plateau
function xIntersection(colonne) { return -COTE_PLATEAU / 2 + MARGE + colonne * ECART_LIGNES; }
function zIntersection(ligne) { return -COTE_PLATEAU / 2 + MARGE + ligne * ECART_LIGNES; }
// Hauteur du centre d'une pierre posée
const Y_PIERRE_POSEE = EPAISSEUR_PLATEAU + RAYON_PIERRE * APLATI;

// Position d'un neurone (couche c, numéro i)
function positionNeurone(c, i) {
  const y = Y_RESEAU + (i - (COUCHES[c] - 1) / 2) * ECART_NEURONES;
  return new THREE.Vector3(X_COUCHES[c], y, 0);
}

// Dessine le dessus du plateau : bois clair + quadrillage 19 × 19 + les 9 points de repère
function creerTextureGoban() {
  const taille = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');

  // Bois clair, avec de légères veines
  ctx.fillStyle = '#e2c48e';
  ctx.fillRect(0, 0, taille, taille);
  for (let i = 0; i < 60; i++) {
    const y = (i / 60) * taille + Math.sin(i * 1.7) * 6;
    ctx.strokeStyle = i % 2 ? 'rgba(160, 110, 50, 0.10)' : 'rgba(255, 240, 210, 0.12)';
    ctx.lineWidth = 3 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(taille * 0.3, y + 8, taille * 0.7, y - 8, taille, y + 4);
    ctx.stroke();
  }

  // Quadrillage noir fin
  const marge = (MARGE / COTE_PLATEAU) * taille;
  const pas = (taille - 2 * marge) / 18;
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 19; i++) {
    const p = marge + i * pas;
    ctx.beginPath(); ctx.moveTo(marge, p); ctx.lineTo(taille - marge, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p, marge); ctx.lineTo(p, taille - marge); ctx.stroke();
  }
  // Les 9 "hoshi" (points de repère)
  ctx.fillStyle = '#1a1a1a';
  for (const a of [3, 9, 15]) {
    for (const b of [3, 9, 15]) {
      ctx.beginPath();
      ctx.arc(marge + a * pas, marge + b * pas, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4; // quadrillage plus net quand on regarde le plateau de biais
  return texture;
}

// Ajoute un cylindre fin entre deux points A et B (pour les liaisons du réseau)
function ajouterLiaison(parent, a, b, materiau) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const liaison = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, direction.length(), 6), materiau);
  liaison.position.copy(a).add(b).multiplyScalar(0.5);
  liaison.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(liaison);
}

export function creerAlphago() {
  const groupe = new THREE.Group();
  groupe.name = 'alphago';

  // --- Le plateau : une boîte plate. Le dessus (face numéro 2) porte le quadrillage. ---
  const bois = new THREE.MeshStandardMaterial({ color: 0xd2ad72, roughness: 0.7 });
  const dessus = new THREE.MeshStandardMaterial({ map: creerTextureGoban(), roughness: 0.6 });
  const plateau = new THREE.Mesh(
    new THREE.BoxGeometry(COTE_PLATEAU, EPAISSEUR_PLATEAU, COTE_PLATEAU),
    [bois, bois, dessus, bois, bois, bois]
  );
  plateau.position.y = EPAISSEUR_PLATEAU / 2;
  groupe.add(plateau);

  // --- Les pierres déjà posées ---
  const geometriePierre = new THREE.SphereGeometry(RAYON_PIERRE, 20, 12);
  const noire = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.3 });
  const blanche = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.3 });
  for (const [colonne, ligne, couleur] of PIERRES) {
    const pierre = new THREE.Mesh(geometriePierre, couleur === 'n' ? noire : blanche);
    pierre.scale.y = APLATI;
    pierre.position.set(xIntersection(colonne), Y_PIERRE_POSEE, zIntersection(ligne));
    groupe.add(pierre);
  }

  // --- Le réseau de neurones lumineux ---
  const geometrieNeurone = new THREE.SphereGeometry(RAYON_NEURONE, 16, 12);
  COUCHES.forEach((nombre, c) => {
    // Un matériau par couche : la couche s'allume quand les impulsions l'atteignent
    const materiau = new THREE.MeshStandardMaterial({
      color: 0x7cc4ff, emissive: 0x2f8cff, emissiveIntensity: 0.4, roughness: 0.3,
    });
    for (let i = 0; i < nombre; i++) {
      const neurone = new THREE.Mesh(geometrieNeurone, materiau);
      neurone.name = `neurone-${c}-${i}`;
      neurone.position.copy(positionNeurone(c, i));
      groupe.add(neurone);
    }
  });

  // Liaisons (traits fins) et impulsions : une impulsion par liaison
  const materiauLiaison = new THREE.MeshBasicMaterial({ color: 0x3d7bd9, transparent: true, opacity: 0.55 });
  const materiauImpulsion = new THREE.MeshBasicMaterial({ color: 0xbfe4ff });
  const geometrieImpulsion = new THREE.SphereGeometry(0.007, 8, 6);
  let numero = 0;
  for (let c = 0; c < COUCHES.length - 1; c++) {
    for (let i = 0; i < COUCHES[c]; i++) {
      for (let j = 0; j < COUCHES[c + 1]; j++) {
        const a = positionNeurone(c, i);
        const b = positionNeurone(c + 1, j);
        ajouterLiaison(groupe, a, b, materiauLiaison);

        const impulsion = new THREE.Mesh(geometrieImpulsion, materiauImpulsion);
        impulsion.name = 'impulsion' + numero++;
        impulsion.userData = { depart: a, arrivee: b, couche: c };
        impulsion.position.copy(a); // cachée au départ, mais déjà sur sa liaison (pas sous le sol)
        impulsion.visible = false;
        groupe.add(impulsion);
      }
    }
  }
  groupe.userData.nombreImpulsions = numero;

  // --- La pierre blanche qui va se poser (son propre matériau, pour s'effacer) ---
  const pierreJouee = new THREE.Mesh(
    geometriePierre,
    new THREE.MeshStandardMaterial({
      color: 0xf4f3ee, roughness: 0.3, transparent: true,
      emissive: 0xbfe4ff, emissiveIntensity: 0,
    })
  );
  pierreJouee.name = 'pierre-jouee';
  pierreJouee.scale.y = APLATI;
  groupe.add(pierreJouee);

  // --- L'éclat de lumière quand elle se pose : un anneau couché qui s'agrandit ---
  const eclat = new THREE.Mesh(
    new THREE.TorusGeometry(RAYON_PIERRE * 1.2, 0.003, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0, depthWrite: false })
  );
  eclat.name = 'eclat';
  eclat.rotation.x = Math.PI / 2;
  groupe.add(eclat);

  animer(groupe, 0); // met tout en place pour le départ
  return groupe;
}

// Avancement de 0 à 1 entre deux instants (0 avant, 1 après)
function entre(t, debut, fin) {
  return Math.min(Math.max((t - debut) / (fin - debut), 0), 1);
}

// Animation : impulsions dans le réseau, puis une pierre blanche se pose ; en boucle
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const numeroCycle = Math.floor(temps / DUREE_CYCLE);

  // 1. Les impulsions : chaque "étage" de liaisons s'active à son tour
  const nombre = objet.userData.nombreImpulsions || 0;
  for (let k = 0; k < nombre; k++) {
    const impulsion = objet.getObjectByName('impulsion' + k);
    if (!impulsion) continue;
    const { depart, arrivee, couche } = impulsion.userData;
    const u = (t - couche * DUREE_PASSAGE) / DUREE_PASSAGE; // de 0 à 1 pendant son passage
    impulsion.visible = u >= 0 && u <= 1;
    if (impulsion.visible) impulsion.position.lerpVectors(depart, arrivee, u);
  }

  // 2. Chaque couche de neurones s'allume quand les impulsions y arrivent
  for (let c = 0; c < COUCHES.length; c++) {
    const neurone = objet.getObjectByName(`neurone-${c}-0`);
    if (!neurone) continue;
    const ecart = Math.abs(t - c * DUREE_PASSAGE);
    neurone.material.emissiveIntensity = 0.4 + 2.2 * Math.max(0, 1 - ecart / 0.3);
  }

  // 3. La pierre blanche : descend sous le réseau jusqu'à une intersection libre
  const [colonne, ligne] = CIBLES[numeroCycle % CIBLES.length]; // un autre endroit à chaque cycle
  const pierre = objet.getObjectByName('pierre-jouee');
  if (pierre) {
    const descente = entre(t, FIN_RESEAU, T_POSE);
    const chute = descente * descente; // accélère en tombant
    pierre.position.set(
      xIntersection(colonne),
      Y_DEPART_PIERRE + (Y_PIERRE_POSEE - Y_DEPART_PIERRE) * chute,
      zIntersection(ligne)
    );
    // Visible du départ de la descente jusqu'à sa disparition
    const apparition = entre(t, FIN_RESEAU - 0.1, FIN_RESEAU + 0.1);
    pierre.material.opacity = apparition * (1 - entre(t, T_DISPARAIT[0], T_DISPARAIT[1]));
    // Elle brille un instant en se posant
    pierre.material.emissiveIntensity = t >= T_POSE ? 1.5 * Math.max(0, 1 - (t - T_POSE) / 0.6) : 0;
  }

  // 4. L'éclat : un anneau de lumière qui s'agrandit autour de la pierre posée, puis s'efface
  const eclat = objet.getObjectByName('eclat');
  if (eclat) {
    const e = t >= T_POSE ? entre(t, T_POSE, T_POSE + 0.6) : 0;
    eclat.position.set(xIntersection(colonne), EPAISSEUR_PLATEAU + 0.002, zIntersection(ligne));
    const taille = 1 + 3 * e;
    eclat.scale.set(taille, taille, taille);
    eclat.material.opacity = t >= T_POSE && e < 1 ? 1 - e : 0;
  }
}
