import * as THREE from 'three';

// L'horloge du musée : ce n'est pas une invention, c'est l'anomalie principale du défi
// "Bug dans la matrice". C'est la jumelle de la grande horloge ronde de la façade :
// dehors, celle de la façade tourne normalement ; dedans, celle-ci tourne À L'ENVERS.
// Au chargement elle affiche l'heure réelle, puis la trotteuse recule seconde par seconde.
// Un visiteur pressé ne voit rien, un visiteur attentif le remarque.
//
// creerHorloge()                    : aiguilles à l'envers (l'anomalie)
// creerHorloge({ normale: true })   : aiguilles dans le bon sens (pour comparer, ou pour la façade)
//
// Cadran blanc nacré à chiffres arabes, large anneau doré à chiffres romains gravés,
// deux cercles lumineux bleu clair en orbite, un cercle de points dorés, sur un pied en laiton.
// Exception demandée : 1,4 m de diamètre (largeurMax: 1.6 avec les orbites) et 2,2 m de haut
// (hauteurMax: 2.2) dans liste.js. Uniquement des formes de base.
// L'ancienne horloge de parquet est gardée dans anciens/horloge-parquet.js.

// --- Les dimensions (en mètres) ---
const Y_CENTRE = 1.41;            // centre du cadran
const RAYON_CADRAN = 0.47;        // le disque blanc nacré
const RAYON_ANNEAU = 0.65;        // le bord extérieur de l'anneau doré (1,3 m, environ 1,4 m avec la moulure)
const EPAISSEUR_ANNEAU = 0.07;    // l'anneau est plus épais que le cadran : le cadran est en retrait
const RAYON_POINTS = 0.7;         // le cercle de points dorés
const NOMBRE_POINTS = 48;
const RAYON_SOCLE = 0.3;
const HAUTEUR_SOCLE = 0.05;

// --- Les deux cercles lumineux en orbite : rayon, inclinaison, vitesse, angle de départ ---
const ORBITES = [
  { rayon: 0.73, inclinaison: 0.38, vitesse: 0.18, depart: 0.4 },
  { rayon: 0.765, inclinaison: -0.3, vitesse: -0.12, depart: 2.3 },
];
// Chaque cercle est fait de 36 petits arcs : la galerie mesure chaque pièce par la boîte qui
// l'entoure, et la boîte d'un anneau entier grossirait dans les diagonales en tournant.
const ARCS_PAR_ORBITE = 36;

// Taille des dessins (en pixels)
const PIXELS = 1024;

// Dessine le cadran nacré : chiffres arabes noirs, graduations, petit logo doré sous le 12
function creerTextureCadran() {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS;
  canvas.height = PIXELS;
  const ctx = canvas.getContext('2d');
  const c = PIXELS / 2;
  // La nacre : un blanc légèrement irisé (reflets rosés, bleutés et verts très doux)
  ctx.fillStyle = '#f8f6f1';
  ctx.fillRect(0, 0, PIXELS, PIXELS);
  for (const [x, y, couleur] of [
    [0.32, 0.3, 'rgba(255, 228, 236, 0.55)'],
    [0.7, 0.68, 'rgba(222, 236, 255, 0.55)'],
    [0.7, 0.3, 'rgba(240, 250, 236, 0.4)'],
  ]) {
    const reflet = ctx.createRadialGradient(x * PIXELS, y * PIXELS, 0, x * PIXELS, y * PIXELS, PIXELS * 0.45);
    reflet.addColorStop(0, couleur);
    reflet.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = reflet;
    ctx.fillRect(0, 0, PIXELS, PIXELS);
  }
  // Les 60 graduations des minutes, près du bord
  ctx.strokeStyle = '#1d1d1f';
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const longue = k % 5 === 0;
    const r1 = c * 0.96;
    const r2 = c * (longue ? 0.87 : 0.92);
    ctx.lineWidth = longue ? 8 : 3;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1);
    ctx.lineTo(c + Math.sin(a) * r2, c - Math.cos(a) * r2);
    ctx.stroke();
  }
  // Les chiffres arabes, bien droits
  ctx.fillStyle = '#1d1d1f';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    ctx.fillText(String(h), c + Math.sin(a) * c * 0.72, c - Math.cos(a) * c * 0.72 + 4);
  }
  // Le petit logo doré sous le 12 : un sablier dans un cercle
  const ly = c - c * 0.4;
  ctx.strokeStyle = '#b8913f';
  ctx.fillStyle = '#c9a24e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, ly, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c - 16, ly - 22);
  ctx.lineTo(c + 16, ly - 22);
  ctx.lineTo(c, ly);
  ctx.lineTo(c + 16, ly + 22);
  ctx.lineTo(c - 16, ly + 22);
  ctx.lineTo(c, ly);
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Le dessin est posé sur le dessus d'un cylindre couché : on le tourne pour que 12 soit en haut
  texture.center.set(0.5, 0.5);
  texture.rotation = Math.PI / 2;
  return texture;
}

// Dessine l'anneau doré : or brossé et chiffres romains gravés en noir.
// Le dessin couvre un carré de la taille du disque extérieur ; seule la couronne est visible.
// Renvoie aussi un dessin "relief" (blanc = surface, gris foncé = creux) pour l'effet gravé.
function creerTexturesAnneau() {
  const echelle = PIXELS / 2 / RAYON_ANNEAU; // pixels par mètre
  const c = PIXELS / 2;
  const chiffres = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const rChiffres = ((RAYON_CADRAN + RAYON_ANNEAU) / 2) * echelle;
  const dessiner = (ctx, fond, encre) => {
    ctx.fillStyle = fond;
    ctx.fillRect(0, 0, PIXELS, PIXELS);
    // Deux filets gravés près des bords
    ctx.strokeStyle = encre;
    ctx.lineWidth = 4;
    for (const r of [RAYON_CADRAN + 0.02, RAYON_ANNEAU - 0.02]) {
      ctx.beginPath();
      ctx.arc(c, c, r * echelle, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Les chiffres romains, tournés vers le centre
    ctx.fillStyle = encre;
    ctx.font = 'bold 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chiffres.forEach((texte, k) => {
      const a = (k / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(c + Math.sin(a) * rChiffres, c - Math.cos(a) * rChiffres);
      ctx.rotate(a);
      ctx.fillText(texte, 0, 0);
      ctx.restore();
    });
  };
  // La couleur : de l'or en dégradé, et l'encre noire
  const canvasCouleur = document.createElement('canvas');
  canvasCouleur.width = PIXELS;
  canvasCouleur.height = PIXELS;
  const ctxCouleur = canvasCouleur.getContext('2d');
  const or = ctxCouleur.createLinearGradient(0, 0, PIXELS, PIXELS);
  or.addColorStop(0, '#f8e4a6');
  or.addColorStop(0.5, '#e6c26e');
  or.addColorStop(1, '#cfa652');
  dessiner(ctxCouleur, or, '#17130c');
  // Le relief : le même dessin en blanc et gris foncé
  const canvasRelief = document.createElement('canvas');
  canvasRelief.width = PIXELS;
  canvasRelief.height = PIXELS;
  dessiner(canvasRelief.getContext('2d'), '#ffffff', '#303030');

  const couleur = new THREE.CanvasTexture(canvasCouleur);
  couleur.colorSpace = THREE.SRGBColorSpace;
  const relief = new THREE.CanvasTexture(canvasRelief);
  return { couleur, relief };
}

export function creerHorloge(options = {}) {
  const normale = options.normale === true;

  const groupe = new THREE.Group();
  groupe.name = 'horloge';
  // L'heure réelle au moment de la création (en secondes depuis minuit),
  // et le sens : +1 = normal, -1 = à l'envers. animer() les relit ici.
  const maintenant = new Date();
  groupe.userData.heureDepart = maintenant.getHours() * 3600 + maintenant.getMinutes() * 60
    + maintenant.getSeconds() + maintenant.getMilliseconds() / 1000;
  groupe.userData.sens = normale ? 1 : -1;

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux ---
  const laiton = new THREE.MeshStandardMaterial({
    color: 0xe3c171, metalness: 0.4, roughness: 0.28, emissive: 0x3a2a08, emissiveIntensity: 0.35,
  });
  const noir = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.4 });
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.4 });
  const marbre = new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.35 });

  // --- Le socle rond en marbre clair et le pied fin en laiton ---
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_SOCLE, RAYON_SOCLE + 0.015, HAUTEUR_SOCLE, 64), marbre);
  socle.position.y = HAUTEUR_SOCLE / 2;
  contenu.add(socle);
  const lisere = new THREE.Mesh(new THREE.TorusGeometry(RAYON_SOCLE + 0.003, 0.008, 8, 64), laiton);
  lisere.rotation.x = Math.PI / 2;
  lisere.position.y = HAUTEUR_SOCLE;
  contenu.add(lisere);
  const basHorloge = Y_CENTRE - RAYON_ANNEAU - 0.015;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.04, basHorloge - HAUTEUR_SOCLE, 24), laiton);
  pied.position.y = HAUTEUR_SOCLE + (basHorloge - HAUTEUR_SOCLE) / 2;
  contenu.add(pied);
  for (const y of [HAUTEUR_SOCLE + 0.02, basHorloge - 0.01]) {
    const bague = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 24), laiton);
    bague.position.y = y;
    contenu.add(bague);
  }

  // --- L'horloge elle-même ---
  const horloge = new THREE.Group();
  horloge.name = 'cadran-complet';
  horloge.position.y = Y_CENTRE;
  contenu.add(horloge);

  // Le cadran nacré, en retrait au fond de l'anneau (un cylindre très fin, couché face au visiteur)
  const nacre = new THREE.MeshStandardMaterial({ color: 0xf4f1ec, roughness: 0.5 });
  const textureCadran = creerTextureCadran();
  const cadran = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_CADRAN, RAYON_CADRAN, 0.01, 96),
    [
      nacre, // la tranche
      new THREE.MeshStandardMaterial({ // la face avant
        map: textureCadran, emissiveMap: textureCadran, emissive: 0xffffff, emissiveIntensity: 0.18, roughness: 0.3,
      }),
      nacre, // le dos
    ]
  );
  cadran.rotation.x = Math.PI / 2;
  horloge.add(cadran);

  // Le large anneau doré : une face avant gravée, une face arrière, et deux bords épais
  const { couleur, relief } = creerTexturesAnneau();
  const faceAnneau = new THREE.Mesh(
    new THREE.RingGeometry(RAYON_CADRAN, RAYON_ANNEAU, 128, 1),
    new THREE.MeshStandardMaterial({
      map: couleur, bumpMap: relief, bumpScale: 3, metalness: 0.4, roughness: 0.3,
      emissive: 0x4a3810, emissiveIntensity: 0.55,
    })
  );
  faceAnneau.position.z = EPAISSEUR_ANNEAU / 2;
  horloge.add(faceAnneau);
  const dosAnneau = new THREE.Mesh(new THREE.RingGeometry(0.02, RAYON_ANNEAU, 96, 1), laiton);
  dosAnneau.rotation.y = Math.PI;
  dosAnneau.position.z = -EPAISSEUR_ANNEAU / 2;
  horloge.add(dosAnneau);
  const laitonDouble = laiton.clone();
  laitonDouble.side = THREE.DoubleSide; // les bords sont des tubes ouverts : on voit leurs deux faces
  for (const r of [RAYON_ANNEAU, RAYON_CADRAN]) {
    // Le bord (cylindre ouvert, couché) qui donne son épaisseur à l'anneau
    const bord = new THREE.Mesh(new THREE.CylinderGeometry(r, r, EPAISSEUR_ANNEAU, 128, 1, true), laitonDouble);
    bord.rotation.x = Math.PI / 2;
    horloge.add(bord);
    // Une moulure arrondie sur le devant
    const moulure = new THREE.Mesh(new THREE.TorusGeometry(r, r === RAYON_ANNEAU ? 0.018 : 0.012, 12, 128), laiton);
    moulure.position.z = EPAISSEUR_ANNEAU / 2;
    horloge.add(moulure);
  }

  // --- Les trois aiguilles : chaque aiguille pivote au centre et pointe vers le 12 au départ ---
  const fabriquerAiguille = (nom, longueur, largeur, queue, z, materiau) => {
    const pivot = new THREE.Group();
    pivot.name = nom;
    pivot.position.z = z;
    horloge.add(pivot);
    const corps = new THREE.Mesh(new THREE.BoxGeometry(largeur, longueur + queue, 0.004), materiau);
    corps.position.y = (longueur - queue) / 2;
    pivot.add(corps);
    return pivot;
  };
  const heures = fabriquerAiguille('aiguille-heures', 0.27, 0.026, 0.06, 0.012, noir);
  const minutes = fabriquerAiguille('aiguille-minutes', 0.39, 0.017, 0.07, 0.018, noir);
  const secondes = fabriquerAiguille('aiguille-secondes', 0.42, 0.006, 0.1, 0.024, rouge);
  // Des pointes effilées pour les heures et les minutes (cônes à 4 faces, aplatis)
  for (const [aiguille, longueur, largeur] of [[heures, 0.27, 0.026], [minutes, 0.39, 0.017]]) {
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(largeur * 0.75, 0.05, 4), noir);
    pointe.scale.z = 0.12;
    pointe.position.y = longueur + 0.025;
    aiguille.add(pointe);
  }
  // Le contrepoids rond de la trotteuse
  const contrepoids = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 24), rouge);
  contrepoids.rotation.x = Math.PI / 2;
  contrepoids.position.y = -0.07;
  secondes.add(contrepoids);
  // Le moyeu doré au centre
  const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 24), laiton);
  moyeu.rotation.x = Math.PI / 2;
  moyeu.position.z = 0.015;
  horloge.add(moyeu);

  // --- Le cercle de petits points lumineux dorés (dans le plan de l'horloge) ---
  const orPoints = new THREE.MeshStandardMaterial({
    color: 0xffe3a0, emissive: 0xf2b84b, emissiveIntensity: 0.9, roughness: 0.3,
  });
  const geometriePoint = new THREE.SphereGeometry(0.012, 10, 8);
  for (let k = 0; k < NOMBRE_POINTS; k++) {
    if (k === NOMBRE_POINTS / 2) continue; // en bas, la place du pied
    const a = (k / NOMBRE_POINTS) * Math.PI * 2;
    const point = new THREE.Mesh(geometriePoint, orPoints);
    point.name = k === 0 ? 'point-dore' : '';
    point.position.set(Math.sin(a) * RAYON_POINTS, Math.cos(a) * RAYON_POINTS, 0);
    horloge.add(point);
  }

  // --- Les deux cercles lumineux bleu clair, en orbite sur des axes inclinés ---
  const bleu = new THREE.MeshStandardMaterial({
    color: 0xcdeaff, emissive: 0x7cc6ff, emissiveIntensity: 0.9, roughness: 0.3, transparent: true, opacity: 0.9,
  });
  const arc = (Math.PI * 2) / ARCS_PAR_ORBITE;
  ORBITES.forEach((orbite, n) => {
    const rotation = new THREE.Group(); // tourne autour de l'axe de l'horloge
    rotation.name = 'orbite' + n;
    horloge.add(rotation);
    const penche = new THREE.Group();   // le cercle est penché par rapport au cadran
    penche.rotation.x = orbite.inclinaison;
    rotation.add(penche);
    const geometrieArc = new THREE.TorusGeometry(orbite.rayon, 0.006, 6, 3, arc);
    for (let k = 0; k < ARCS_PAR_ORBITE; k++) {
      const morceau = new THREE.Mesh(geometrieArc, bleu);
      morceau.rotation.z = k * arc;
      penche.add(morceau);
    }
  });

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : les aiguilles partent de l'heure réelle, puis avancent seconde par seconde
// À L'ENVERS (ou normalement avec { normale: true }) ; les cercles bleus tournent lentement,
// les points dorés scintillent doucement.
export function animer(objet, temps) {
  const depart = objet.userData.heureDepart ?? 0;
  const sens = objet.userData.sens ?? -1;

  // L'heure affichée, en secondes : continue pour les heures et les minutes,
  // par sauts d'une seconde pour la trotteuse
  const heure = depart + sens * temps;
  const heureCrans = sens > 0 ? Math.floor(heure) : Math.ceil(heure);

  // Angle d'une aiguille dans le sens normal d'une horloge : un tour = 2π.
  // En Three.js, tourner dans le sens des aiguilles d'une montre = angle négatif.
  // Quand l'heure diminue (sens = -1), les aiguilles tournent donc dans l'autre sens.
  const secondes = objet.getObjectByName('aiguille-secondes');
  if (secondes) secondes.rotation.z = -((heureCrans % 60) / 60) * Math.PI * 2;
  const minutes = objet.getObjectByName('aiguille-minutes');
  if (minutes) minutes.rotation.z = -((heure % 3600) / 3600) * Math.PI * 2;
  const heures = objet.getObjectByName('aiguille-heures');
  if (heures) heures.rotation.z = -((heure % 43200) / 43200) * Math.PI * 2;

  // Les cercles bleus tournent lentement, chacun dans son sens
  for (let n = 0; n < ORBITES.length; n++) {
    const orbite = objet.getObjectByName('orbite' + n);
    if (orbite) orbite.rotation.z = ORBITES[n].depart + temps * ORBITES[n].vitesse;
  }

  // Les points dorés scintillent très doucement (ils partagent tous le même matériau)
  const point = objet.getObjectByName('point-dore');
  if (point) point.material.emissiveIntensity = 0.8 + 0.2 * Math.sin(temps * 1.5);
}
