import * as THREE from 'three';

// Le Sceau de vérité, 2032 : la réponse à la Grande Confusion de 2027.
// Chaque photo et vidéo porte désormais une preuve infalsifiable que tout le monde peut vérifier.
//
// Un cadre photo doré (un paysage), un grand sceau de cire rouge frappé d'un œil doré,
// et une fine chaîne dorée qui fait le tour du cadre (la "chaîne de preuves" qui le protège).
// Un rayon de lumière contrôle la photo, le sceau s'illumine et "AUTHENTIQUE" apparaît.
// Uniquement des formes de base. Couleurs : or, rouge cire, blanc.

// --- Le cadre (en mètres) ---
const LARGEUR_CADRE = 0.46;
const HAUTEUR_CADRE = 0.36;
const BORDURE = 0.03;
const EPAISSEUR_CADRE = 0.025;
const LARGEUR_PHOTO = LARGEUR_CADRE - 2 * BORDURE;
const HAUTEUR_PHOTO = HAUTEUR_CADRE - 2 * BORDURE;
const Y_CADRE = HAUTEUR_CADRE / 2; // le cadre est posé sur son bord du bas

// --- Le sceau ---
const RAYON_SCEAU = 0.095;
const EPAISSEUR_SCEAU = 0.022;
const NOMBRE_GOUTTES = 11;         // les gouttes de cire qui rendent le bord irrégulier

// --- La chaîne autour du cadre ---
const RAYON_CHAINON = 0.01;
const ECART_CHAINONS = 0.026;      // distance entre deux maillons (ils se chevauchent)

// Tout l'objet est agrandi de 20 % (les mesures ci-dessus sont avant agrandissement)
const ECHELLE = 1.2;

// --- Le panneau "AUTHENTIQUE" ---
const Y_PANNEAU = HAUTEUR_CADRE + 0.07;

// --- Animation (un cycle) ---
const DUREE_CYCLE = 7;
const T_BALAYAGE = [0.5, 2.5];     // le rayon descend sur la photo
const T_SCEAU = [2.6, 3.1];        // le sceau s'illumine
const T_COCHE = [3.0, 3.4];        // la coche et "AUTHENTIQUE" apparaissent
const T_EXTINCTION = [5.4, 6.2];   // tout s'éteint doucement

// Petit générateur de hasard "fixe" : le sceau a toujours la même forme
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Dessine la photo : un paysage simple (ciel, soleil, collines, chemin)
function creerTexturePhoto() {
  const largeur = 800;
  const hauteur = Math.round((largeur * HAUTEUR_PHOTO) / LARGEUR_PHOTO);
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');

  // Le ciel : dégradé du bleu doux vers un jaune pâle près de l'horizon
  const ciel = ctx.createLinearGradient(0, 0, 0, hauteur * 0.7);
  ciel.addColorStop(0, '#7fb6e6');
  ciel.addColorStop(1, '#f6e7b8');
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, largeur, hauteur);

  // Le soleil
  ctx.fillStyle = '#ffd25a';
  ctx.beginPath();
  ctx.arc(largeur * 0.7, hauteur * 0.36, hauteur * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Les collines : trois couches, de la plus lointaine (claire) à la plus proche (foncée)
  const collines = [
    ['#8fbf7a', 0.58, 0.08],
    ['#5f9e5a', 0.7, 0.1],
    ['#3f7d45', 0.82, 0.08],
  ];
  collines.forEach(([couleur, base, amplitude], i) => {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(0, hauteur);
    for (let x = 0; x <= largeur; x += 10) {
      const y = hauteur * (base - amplitude * Math.sin((x / largeur) * Math.PI * (1.5 + i * 0.7) + i * 1.3));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(largeur, hauteur);
    ctx.closePath();
    ctx.fill();
  });

  // Un petit chemin clair qui serpente vers les collines
  ctx.strokeStyle = '#e9d9a8';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(largeur * 0.35, hauteur);
  ctx.quadraticCurveTo(largeur * 0.5, hauteur * 0.85, largeur * 0.42, hauteur * 0.74);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine la face du sceau : cire rouge, un œil stylisé doré (sans visage), des rayons et un
// cercle de petits points sur le bord
function creerTextureSceau() {
  const taille = 512;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  const c = taille / 2;

  ctx.fillStyle = '#9e1b1f';
  ctx.fillRect(0, 0, taille, taille);

  ctx.strokeStyle = '#f2c04a';
  ctx.fillStyle = '#f2c04a';
  ctx.lineCap = 'round';

  // Le bord : un cercle et une couronne de petits points
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, 215, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * 185, c + Math.sin(a) * 185, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Les rayons autour de l'œil
  ctx.lineWidth = 8;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 125, c + Math.sin(a) * 125);
    ctx.lineTo(c + Math.cos(a) * 160, c + Math.sin(a) * 160);
    ctx.stroke();
  }

  // L'œil : une forme en amande (deux arcs), un iris (cercle) et une pupille pleine
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(c - 110, c);
  ctx.quadraticCurveTo(c, c - 95, c + 110, c);
  ctx.quadraticCurveTo(c, c + 95, c - 110, c);
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, 16, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine le panneau : une coche verte dans un cercle, et le mot "AUTHENTIQUE"
function creerTextureAuthentique() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d1a12';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#3ddc6e';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 756, 180);

  // La coche dans son cercle
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(100, 96, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(70, 98);
  ctx.lineTo(93, 122);
  ctx.lineTo(133, 70);
  ctx.stroke();

  ctx.fillStyle = '#e9fff0';
  ctx.font = 'bold 82px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AUTHENTIQUE', 470, 100, 520);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerSceau() {
  const groupe = new THREE.Group();
  groupe.name = 'sceau';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // Or : pas trop "métallique", sinon il reflète le musée sombre et paraît brun
  const or = new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.45, roughness: 0.35 });

  // --- Le cadre : 4 baguettes dorées autour de la photo ---
  const baguettes = [
    [LARGEUR_CADRE, BORDURE, 0, HAUTEUR_CADRE / 2 - BORDURE / 2],    // haut
    [LARGEUR_CADRE, BORDURE, 0, -HAUTEUR_CADRE / 2 + BORDURE / 2],   // bas
    [BORDURE, HAUTEUR_PHOTO, -LARGEUR_CADRE / 2 + BORDURE / 2, 0],   // gauche
    [BORDURE, HAUTEUR_PHOTO, LARGEUR_CADRE / 2 - BORDURE / 2, 0],    // droite
  ];
  for (const [l, h, x, y] of baguettes) {
    const baguette = new THREE.Mesh(new THREE.BoxGeometry(l, h, EPAISSEUR_CADRE), or);
    baguette.position.set(x, Y_CADRE + y, 0);
    contenu.add(baguette);
  }

  // La photo, un peu en retrait dans le cadre (le paysage sur l'avant, dos sombre)
  const dos = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.8 });
  const texturePhoto = creerTexturePhoto();
  const materiauPhoto = new THREE.MeshStandardMaterial({
    map: texturePhoto,
    emissiveMap: texturePhoto, // la photo brille un peu : on la voit bien dans la pénombre
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });
  const photo = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_PHOTO, HAUTEUR_PHOTO, 0.004),
    [dos, dos, dos, dos, materiauPhoto, dos]
  );
  photo.position.set(0, Y_CADRE, -0.004);
  contenu.add(photo);

  // La béquille derrière le cadre (comme un cadre posé sur une table)
  const bequille = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.27, 0.01), or);
  bequille.position.set(0, 0.12, -0.065);
  bequille.rotation.x = 0.42; // penchée : le haut touche le dos du cadre, le bas est au sol
  contenu.add(bequille);

  // --- Le rayon de contrôle : une fine barre blanche lumineuse et son halo ---
  const rayon = new THREE.Group();
  rayon.name = 'rayon';
  rayon.position.z = EPAISSEUR_CADRE / 2 + 0.004;
  contenu.add(rayon);
  const ligne = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_PHOTO, 0.004, 0.004),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
  );
  ligne.name = 'rayon-ligne';
  rayon.add(ligne);
  const halo = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_PHOTO, 0.035, 0.002),
    new THREE.MeshBasicMaterial({
      color: 0xdff4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    })
  );
  halo.name = 'rayon-halo';
  rayon.add(halo);

  // --- Le sceau de cire : un cylindre aplati, face vers l'avant, en bas à droite du cadre ---
  const sceau = new THREE.Group();
  sceau.position.set(0.15, RAYON_SCEAU + 0.012, EPAISSEUR_CADRE / 2 + EPAISSEUR_SCEAU / 2 + 0.02); // devant la chaîne
  sceau.rotation.z = -0.15; // un peu de travers, comme un vrai sceau
  contenu.add(sceau);

  const cire = new THREE.MeshStandardMaterial({ color: 0xa31d22, roughness: 0.45, emissive: 0xff3020, emissiveIntensity: 0 });
  cire.name = 'cire';
  const textureSceau = creerTextureSceau();
  // Sur la face d'un cylindre, l'image arrive tournée d'un quart de tour : on la redresse
  textureSceau.center.set(0.5, 0.5);
  textureSceau.rotation = Math.PI / 2;
  const faceSceau = new THREE.MeshStandardMaterial({
    map: textureSceau,
    emissiveMap: textureSceau,  // l'œil doré s'illumine (le rouge un peu aussi)
    emissive: 0xffc84a,
    emissiveIntensity: 0.15,
    roughness: 0.4,
  });
  const disque = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_SCEAU, RAYON_SCEAU, EPAISSEUR_SCEAU, 48),
    [cire, faceSceau, cire] // côté, dessus (la face frappée), dessous
  );
  disque.name = 'sceau-disque';
  disque.rotation.x = Math.PI / 2; // couché : le dessus du cylindre regarde vers l'avant (+z)
  sceau.add(disque);

  // Les gouttes de cire tout autour : des sphères écrasées, de tailles différentes
  const hasard = hasardFixe(2032);
  for (let k = 0; k < NOMBRE_GOUTTES; k++) {
    const angle = (k / NOMBRE_GOUTTES) * Math.PI * 2 + hasard() * 0.3;
    const r = 0.016 + hasard() * 0.012;
    const goutte = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), cire);
    goutte.scale.set(r * 1.4, r, EPAISSEUR_SCEAU * 0.4);  // aplatie, comme de la cire coulée
    goutte.position.set(Math.cos(angle) * (RAYON_SCEAU - 0.004), Math.sin(angle) * (RAYON_SCEAU - 0.004), -0.002);
    goutte.rotation.z = angle + Math.PI / 2;               // étirée le long du bord
    sceau.add(goutte);
  }

  // --- Le panneau "AUTHENTIQUE", juste au-dessus du cadre (invisible au départ) ---
  const panneau = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.075, 0.004),
    new THREE.MeshBasicMaterial({ map: creerTextureAuthentique(), transparent: true, opacity: 0 })
  );
  panneau.name = 'authentique';
  panneau.position.set(0, Y_PANNEAU, 0);
  contenu.add(panneau);

  // --- La chaîne dorée qui fait le tour du cadre (une protection) ---
  // Les maillons suivent le milieu des baguettes, sur l'avant du cadre.
  // Un maillon sur deux est "à plat" contre le cadre, l'autre "debout" : ils s'enchaînent
  // comme dans une vraie chaîne.
  const orChaine = new THREE.MeshStandardMaterial({
    color: 0xe2b84e, metalness: 0.45, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.4,
  });
  const geometrieChainon = new THREE.TorusGeometry(RAYON_CHAINON, 0.0028, 8, 20);
  const a = (LARGEUR_CADRE - BORDURE) / 2;   // demi-largeur du tour
  const b = (HAUTEUR_CADRE - BORDURE) / 2;   // demi-hauteur du tour
  const avantCadre = EPAISSEUR_CADRE / 2;
  // Les 4 côtés, dans l'ordre : [départ x, départ y, arrivée x, arrivée y]
  const cotes = [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]];
  let numero = 0;
  for (const [x1, y1, x2, y2] of cotes) {
    const longueur = Math.hypot(x2 - x1, y2 - y1);
    const nombre = Math.round(longueur / ECART_CHAINONS);
    const angle = Math.atan2(y2 - y1, x2 - x1); // direction du côté
    for (let k = 0; k < nombre; k++) {
      const u = k / nombre;
      const debout = numero % 2 === 1;
      const chainon = new THREE.Mesh(geometrieChainon, orChaine);
      chainon.name = numero === 0 ? 'chainon0' : '';
      chainon.scale.set(1.6, 1, 1); // étiré : un maillon ovale
      chainon.position.set(
        x1 + u * (x2 - x1),
        Y_CADRE + y1 + u * (y2 - y1),
        avantCadre + (debout ? 0.013 : 0.005) // le maillon debout dépasse : on l'avance un peu
      );
      // D'abord tourner autour de sa longueur (debout ou à plat), puis l'aligner sur le côté
      chainon.rotation.order = 'ZXY';
      chainon.rotation.x = debout ? Math.PI / 2 : 0;
      chainon.rotation.z = angle;
      contenu.add(chainon);
      numero++;
    }
  }

  // --- Agrandir l'ensemble ---
  contenu.scale.setScalar(ECHELLE);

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

// Animation : le rayon contrôle la photo de haut en bas, le sceau s'illumine,
// "AUTHENTIQUE" apparaît, puis tout s'éteint et le contrôle recommence.
// La chaîne brille un peu plus quand la photo est validée.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const extinction = 1 - entre(t, T_EXTINCTION); // 1 = allumé, 0 = éteint

  // 1. Le rayon : descend du haut au bas de la photo, visible seulement pendant le balayage
  const avance = entre(t, T_BALAYAGE);
  const enBalayage = t >= T_BALAYAGE[0] && t < T_BALAYAGE[1];
  const rayon = objet.getObjectByName('rayon');
  if (rayon) rayon.position.y = Y_CADRE + HAUTEUR_PHOTO / 2 - avance * HAUTEUR_PHOTO;
  const ligne = objet.getObjectByName('rayon-ligne');
  const halo = objet.getObjectByName('rayon-halo');
  // Il apparaît et disparaît en douceur aux deux bouts
  const visibilite = enBalayage ? Math.min(1, avance * 8, (1 - avance) * 8) : 0;
  if (ligne) ligne.material.opacity = visibilite;
  if (halo) halo.material.opacity = 0.45 * visibilite;

  // 2. Le sceau s'illumine : l'œil doré brille, la cire rougeoie
  const lumiere = entre(t, T_SCEAU) * extinction;
  const disque = objet.getObjectByName('sceau-disque');
  if (disque) {
    disque.material[1].emissiveIntensity = 0.15 + 1.4 * lumiere;
    disque.material[0].emissiveIntensity = 0.35 * lumiere; // la cire (côté et gouttes)
  }

  // 3. Le panneau "AUTHENTIQUE" : apparaît en grandissant un peu, puis s'efface
  const apparition = entre(t, T_COCHE) * extinction;
  const panneau = objet.getObjectByName('authentique');
  if (panneau) {
    panneau.material.opacity = apparition;
    const taille = 0.85 + 0.15 * apparition;
    panneau.scale.set(taille, taille, 1);
  }

  // 4. La chaîne autour du cadre brille un peu plus quand c'est authentique
  const chainon = objet.getObjectByName('chainon0');
  if (chainon) chainon.material.emissiveIntensity = 0.4 + 0.6 * lumiere;
}
