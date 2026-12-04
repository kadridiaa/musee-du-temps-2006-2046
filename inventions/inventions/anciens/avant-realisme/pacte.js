import * as THREE from 'three';

// Le Pacte de Paris, 2034 : la fin de la guerre civile de l'IA.
// Les IA deviennent publiques et sont contrôlées par des jurys de citoyens.
//
// Un pupitre en bois avec le parchemin du pacte et une plume dorée, un jury de 6 citoyens
// en demi-cercle, une puce d'IA "sous protection" (bulle de verre et anneau doré) et une
// colombe blanche lumineuse au-dessus. Objet de transition vers la salle 4 : blanc, or, bois.
// Uniquement des formes de base.

// --- Le pupitre (en mètres) ---
const Z_PUPITRE = -0.08;          // le pupitre est un peu en arrière, le jury devant
const HAUTEUR_PUPITRE = 0.32;
const INCLINAISON_PLATEAU = 0.3;  // le plateau penche vers le visiteur (radians)

// --- Le parchemin, posé sur le plateau ---
const LARGEUR_PARCHEMIN = 0.2;
const LONGUEUR_PARCHEMIN = 0.24;

// --- Le jury citoyen : 6 silhouettes en demi-cercle devant le pupitre ---
const COULEURS_CITOYENS = [0x6fa8dc, 0xe6a157, 0x8bc48a, 0xd98bb5, 0xb59ce0, 0xe6d36a];
const RAYON_JURY_X = 0.38;
const RAYON_JURY_Z = 0.3;

// --- L'IA protégée et la colombe ---
const Y_IA = 0.57;
const Y_COLOMBE = 0.76;

// --- La signature : une courbe au bas du parchemin (coordonnées du parchemin : x, z) ---
const POINTS_SIGNATURE = 24;

// --- Animation (un cycle) ---
const DUREE_CYCLE = 10;
const T_VOTE = 0.8;               // le 1er citoyen s'allume ; puis un toutes les 0,6 s
const ECART_VOTE = 0.6;
const T_PLUME_ARRIVE = [4.2, 4.6]; // la plume se lève et vient au bas du parchemin
const T_SIGNATURE = [4.6, 6.0];    // elle trace la signature
const T_PLUME_REPART = [6.0, 6.5]; // elle retourne se poser
const T_ANNEAU = [6.0, 6.5];       // l'anneau doré s'illumine
const T_FIN = [9.2, 9.8];          // tout s'éteint, puis on recommence

// Avancement de 0 à 1 entre deux instants (0 avant, 1 après)
function entre(t, [debut, fin]) {
  return Math.min(Math.max((t - debut) / (fin - debut), 0), 1);
}

// Point numéro i de la signature (i de 0 à POINTS_SIGNATURE - 1), dans le repère du parchemin.
// Écrit dans "cible" (pas de new : appelée aussi par animer)
function pointSignature(i, cible) {
  const u = i / (POINTS_SIGNATURE - 1);
  const x = -0.01 + 0.08 * u;
  const z = 0.085 - 0.013 * Math.sin(u * Math.PI * 5) * (1 - 0.5 * u) - 0.01 * u;
  return cible.set(x, 0, z);
}

// Dessine le parchemin : titre, quelques articles, des lignes d'écriture
function creerTextureParchemin() {
  const largeur = 512;
  const hauteur = Math.round((largeur * LONGUEUR_PARCHEMIN) / LARGEUR_PARCHEMIN);
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');

  // Fond beige, un peu plus foncé sur les bords (papier ancien)
  const fond = ctx.createRadialGradient(largeur / 2, hauteur / 2, 80, largeur / 2, hauteur / 2, hauteur * 0.7);
  fond.addColorStop(0, '#f6ecd2');
  fond.addColorStop(1, '#dcc89a');
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, largeur, hauteur);

  ctx.fillStyle = '#4a3420';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('PACTE DE PARIS · 2034', largeur / 2, 70, largeur - 50);
  ctx.fillRect(110, 92, largeur - 220, 3);

  // Deux articles lisibles
  ctx.textAlign = 'left';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('I. Les IA sont un bien public.', 40, 145);
  ctx.fillText('II. Des jurys de citoyens les contrôlent.', 40, 185, largeur - 80);

  // Puis des lignes d'écriture "illisibles" (des vagues fines)
  ctx.strokeStyle = 'rgba(74, 52, 32, 0.55)';
  ctx.lineWidth = 3;
  for (let ligne = 0; ligne < 6; ligne++) {
    const y = 235 + ligne * 34;
    const fin = largeur - 40 - (ligne % 3) * 50;
    ctx.beginPath();
    ctx.moveTo(40, y);
    for (let x = 40; x <= fin; x += 6) ctx.lineTo(x, y + 3 * Math.sin(x * 0.35 + ligne));
    ctx.stroke();
  }

  // Une petite ligne pour la signature, en bas à droite
  ctx.fillRect(250, hauteur - 70, 210, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// La plume dorée. Son origine est la pointe ; le tuyau monte le long de l'axe y.
function creerPlume(or) {
  const plume = new THREE.Group();
  plume.name = 'plume';
  const tuyau = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.15, 8), or);
  tuyau.rotation.x = Math.PI;        // la pointe du cône vers le bas
  tuyau.position.y = 0.075;          // la pointe est à l'origine
  plume.add(tuyau);
  const barbes = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), or);
  barbes.scale.set(0.014, 0.055, 0.003); // une feuille allongée et plate
  barbes.position.y = 0.095;
  plume.add(barbes);
  return plume;
}

export function creerPacte() {
  const groupe = new THREE.Group();
  groupe.name = 'pacte';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  const bois = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.7 });
  const boisClair = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.65 });
  // Or : pas trop "métallique", sinon il reflète le musée sombre et paraît brun
  const or = new THREE.MeshStandardMaterial({
    color: 0xe0b450, metalness: 0.45, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.3,
  });

  // --- Le pupitre : un pied, un corps, et un plateau incliné ---
  const pupitre = new THREE.Group();
  pupitre.position.z = Z_PUPITRE;
  contenu.add(pupitre);

  const pied = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.22), boisClair);
  pied.position.y = 0.015;
  pupitre.add(pied);
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.24, HAUTEUR_PUPITRE - 0.03, 0.16), bois);
  corps.position.y = 0.03 + (HAUTEUR_PUPITRE - 0.03) / 2;
  pupitre.add(corps);

  // Le plateau : tout ce qui est posé dessus est dans ce groupe (et penche avec lui)
  const plateau = new THREE.Group();
  plateau.name = 'plateau';
  plateau.position.y = HAUTEUR_PUPITRE + 0.02;
  plateau.rotation.x = INCLINAISON_PLATEAU;
  pupitre.add(plateau);
  const planche = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.28), boisClair);
  plateau.add(planche);
  const dessus = 0.009; // le dessus de la planche (y local du plateau)

  // --- Le parchemin déroulé : une feuille, et un rouleau en haut et en bas ---
  const texture = creerTextureParchemin();
  const feuille = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR_PARCHEMIN, LONGUEUR_PARCHEMIN),
    new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,   // le parchemin rayonne un peu : c'est l'objet "lumineux" de la salle
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.8,
    })
  );
  feuille.rotation.x = -Math.PI / 2; // couchée sur le plateau, le haut du texte vers le fond
  feuille.position.y = dessus + 0.001;
  plateau.add(feuille);
  const papier = new THREE.MeshStandardMaterial({ color: 0xe8d6a8, roughness: 0.8 });
  for (const sens of [-1, 1]) {
    const rouleau = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, LARGEUR_PARCHEMIN + 0.01, 20), papier);
    rouleau.rotation.z = Math.PI / 2; // couché le long de x
    rouleau.position.set(0, dessus + 0.011, sens * (LONGUEUR_PARCHEMIN / 2 + 0.006));
    plateau.add(rouleau);
  }

  // --- La signature : des petits traits d'encre, révélés un à un pendant que la plume écrit ---
  const encre = new THREE.MeshBasicMaterial({ color: 0x1d2a5a });
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i < POINTS_SIGNATURE - 1; i++) {
    pointSignature(i, a);
    pointSignature(i + 1, b);
    const longueur = a.distanceTo(b);
    const trait = new THREE.Mesh(new THREE.BoxGeometry(longueur + 0.002, 0.001, 0.0025), encre);
    trait.name = 'signature' + i;
    trait.position.set((a.x + b.x) / 2, dessus + 0.0025, (a.z + b.z) / 2);
    trait.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); // le trait suit la courbe
    trait.visible = false;
    plateau.add(trait);
  }

  // --- La plume dorée, posée à côté du parchemin ---
  const plume = creerPlume(or);
  plateau.add(plume);

  // --- Le jury citoyen : cylindre (corps) + sphère (tête), sans visage ---
  COULEURS_CITOYENS.forEach((couleur, i) => {
    const angle = ((15 + i * 30) * Math.PI) / 180; // de 15° à 165° : un demi-cercle devant
    const citoyen = new THREE.Group();
    citoyen.position.set(Math.cos(angle) * RAYON_JURY_X, 0, Z_PUPITRE + Math.sin(angle) * RAYON_JURY_Z);
    contenu.add(citoyen);
    // Un matériau par citoyen : chacun s'allume à son tour
    const materiau = new THREE.MeshStandardMaterial({
      color: couleur, roughness: 0.5, emissive: couleur, emissiveIntensity: 0,
    });
    materiau.color.multiplyScalar(0.4); // sombre tant qu'il n'a pas voté : il s'illumine en votant
    materiau.name = 'citoyen' + i;
    const corpsCitoyen = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.05, 0.13, 24), materiau);
    corpsCitoyen.position.y = 0.065;
    corpsCitoyen.name = 'citoyen' + i;
    citoyen.add(corpsCitoyen);
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.033, 20, 14), materiau);
    tete.position.y = 0.165;
    citoyen.add(tete);
  });

  // --- L'IA devenue publique, "sous protection" : puce, bulle de verre, anneau doré ---
  const ia = new THREE.Group();
  ia.position.set(0, Y_IA, Z_PUPITRE);
  contenu.add(ia);
  const puce = new THREE.Group();
  puce.name = 'puce';
  ia.add(puce);
  const boitier = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.012, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.25 })
  );
  puce.add(boitier);
  const geometriePatte = new THREE.BoxGeometry(0.012, 0.003, 0.006);
  for (let cote = 0; cote < 4; cote++) {
    for (let k = 0; k < 4; k++) {
      const patte = new THREE.Mesh(geometriePatte, or);
      const le_long = -0.0195 + k * 0.013;
      const angle = (cote * Math.PI) / 2;
      patte.position.set(Math.cos(angle) * 0.036 - Math.sin(angle) * le_long, 0, Math.sin(angle) * 0.036 + Math.cos(angle) * le_long);
      patte.rotation.y = -angle;
      puce.add(patte);
    }
  }
  const bulle = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 32, 20),
    new THREE.MeshStandardMaterial({
      color: 0xe8f4ff, emissive: 0x9fd0ff, emissiveIntensity: 0.25,
      transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false,
    })
  );
  ia.add(bulle);
  const anneau = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.006, 12, 64),
    new THREE.MeshStandardMaterial({
      color: 0xe0b450, metalness: 0.45, roughness: 0.3, emissive: 0xffc94a, emissiveIntensity: 0.2,
    })
  );
  anneau.name = 'anneau';
  anneau.rotation.x = Math.PI / 2 - 0.35; // presque à plat, penché vers le visiteur
  ia.add(anneau);

  // --- La colombe blanche et lumineuse, de profil (elle vole vers la droite), ailes en V ---
  const colombe = new THREE.Group();
  colombe.name = 'colombe';
  colombe.position.set(0, Y_COLOMBE, Z_PUPITRE);
  contenu.add(colombe);
  const blanc = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5, side: THREE.DoubleSide,
  });
  const corpsColombe = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), blanc);
  corpsColombe.scale.set(0.055, 0.026, 0.026); // allongée de l'arrière (-x) vers l'avant (+x)
  colombe.add(corpsColombe);
  const teteColombe = new THREE.Mesh(new THREE.SphereGeometry(0.019, 20, 14), blanc);
  teteColombe.position.set(0.05, 0.02, 0);
  colombe.add(teteColombe);
  const bec = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.016, 10), or);
  bec.rotation.z = -Math.PI / 2; // la pointe du cône vers l'avant (+x)
  bec.position.set(0.075, 0.017, 0);
  colombe.add(bec);
  // La queue : un cône à 4 côtés aplati (un éventail), étroit près du corps, large au bout
  const queue = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.06, 4), blanc);
  queue.rotation.z = -Math.PI / 2; // la pointe vers le corps
  queue.scale.set(0.3, 1, 1);      // aplati : un éventail horizontal
  queue.position.set(-0.075, 0.004, 0);
  colombe.add(queue);
  // Les ailes : accrochées sur le dos par un pivot, elles s'étendent sur les côtés (±z)
  // et se relèvent en V ; animer() les fait battre
  for (const [cote, nom] of [[-1, 'aile-gauche'], [1, 'aile-droite']]) {
    const pivot = new THREE.Group();
    pivot.name = nom;
    pivot.userData.cote = cote;
    pivot.position.set(0, 0.015, cote * 0.012);
    colombe.add(pivot);
    // L'aile : une sphère très aplatie = un ovale fin, plus doux qu'un rectangle
    const aile = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), blanc);
    aile.scale.set(0.04, 0.003, 0.065);
    aile.position.z = cote * 0.062;   // s'étend vers l'extérieur depuis le pivot
    pivot.add(aile);
    // Le bout de l'aile, plus étroit et un peu en arrière : une silhouette de plume
    const bout = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), blanc);
    bout.scale.set(0.022, 0.003, 0.04);
    bout.position.set(-0.018, 0, cote * 0.13);
    pivot.add(bout);
  }

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Positions et inclinaisons de la plume : posée à côté du parchemin, ou en train d'écrire
const PLUME_REPOS = { x: 0.125, z: -0.07, rx: Math.PI / 2, rz: 0 };
const PLUME_ECRIT = { rx: 0.45, rz: -0.35 };

// Animation : la colombe flotte et bat des ailes ; les citoyens votent un par un ;
// la plume signe le parchemin ; l'anneau autour de l'IA brille ; en boucle.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const fin = 1 - entre(t, T_FIN); // 1 pendant le cycle, descend à 0 à la toute fin

  // 1. La colombe : flotte doucement, bat lentement des ailes
  const colombe = objet.getObjectByName('colombe');
  if (colombe) colombe.position.y = Y_COLOMBE + 0.02 * Math.sin(temps * 1.1);
  // Les ailes restent relevées en V (environ 50°) et battent de ±17° autour
  const leve = 0.85 + 0.3 * Math.sin(temps * 2.6);
  for (const nom of ['aile-gauche', 'aile-droite']) {
    const aile = objet.getObjectByName(nom);
    if (aile) aile.rotation.x = -aile.userData.cote * leve; // chaque aile se relève vers le haut
  }

  // 2. Les citoyens s'illuminent un par un (ils votent), puis s'éteignent ensemble à la fin
  for (let i = 0; i < COULEURS_CITOYENS.length; i++) {
    const citoyen = objet.getObjectByName('citoyen' + i);
    if (!citoyen) continue;
    const debut = T_VOTE + i * ECART_VOTE;
    citoyen.material.emissiveIntensity = 0.75 * entre(t, [debut, debut + 0.3]) * fin;
  }

  // 3. La plume : se lève, trace la signature, retourne se poser
  const plume = objet.getObjectByName('plume');
  const avanceSignature = entre(t, T_SIGNATURE);
  if (plume) {
    // Où est la pointe ? Sur la signature (au point atteint), ou au repos
    const n = Math.min(POINTS_SIGNATURE - 1, Math.floor(avanceSignature * (POINTS_SIGNATURE - 1)));
    pointSignature(n, plume.position);
    const leve = entre(t, T_PLUME_ARRIVE) - entre(t, T_PLUME_REPART); // 0 au repos, 1 en écriture
    const douce = leve * leve * (3 - 2 * leve);
    plume.position.x = PLUME_REPOS.x + (plume.position.x - PLUME_REPOS.x) * douce;
    plume.position.z = PLUME_REPOS.z + (plume.position.z - PLUME_REPOS.z) * douce;
    // Au repos, elle est couchée sur le plateau ; en écriture, la pointe touche le parchemin ;
    // entre les deux, elle fait un petit arc en l'air
    plume.position.y = 0.012 * (1 - douce) + 0.003 * douce + 0.02 * Math.sin(Math.PI * douce);
    plume.rotation.x = PLUME_REPOS.rx + (PLUME_ECRIT.rx - PLUME_REPOS.rx) * douce;
    plume.rotation.z = PLUME_REPOS.rz + (PLUME_ECRIT.rz - PLUME_REPOS.rz) * douce;
  }

  // 4. La signature apparaît trait par trait derrière la plume, puis disparaît à la fin du cycle
  const traitsVisibles = t < T_FIN[0] ? Math.floor(avanceSignature * (POINTS_SIGNATURE - 1)) : 0;
  for (let i = 0; i < POINTS_SIGNATURE - 1; i++) {
    const trait = objet.getObjectByName('signature' + i);
    if (trait) trait.visible = i < traitsVisibles;
  }

  // 5. L'anneau doré autour de l'IA brille une fois le pacte signé ; la puce tourne lentement
  const anneau = objet.getObjectByName('anneau');
  if (anneau) anneau.material.emissiveIntensity = 0.2 + 1.6 * entre(t, T_ANNEAU) * fin;
  const puce = objet.getObjectByName('puce');
  if (puce) puce.rotation.y = temps * 0.5;
}
