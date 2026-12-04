import * as THREE from 'three';

// L'horloge du musée : ce n'est pas une invention, c'est l'anomalie principale du défi
// "Bug dans la matrice". Elle a l'air d'une horloge de parquet parfaitement normale
// (style comtoise), mais ses aiguilles tournent À L'ENVERS. Un visiteur pressé ne voit rien,
// un visiteur attentif remarque la trotteuse qui recule seconde après seconde.
//
// Boîtier en bois sombre verni (des boîtes, avec des moulures en escalier pour adoucir les
// angles), cadran crème à chiffres romains cerclé d'or (comme l'horloge de la façade),
// trois aiguilles dorées, et une porte vitrée qui laisse voir le balancier.
//
// Exception demandée : l'objet fait jusqu'à 2,2 m de haut (hauteurMax: 2.2 dans liste.js).
// Uniquement des formes de base.

// --- Les étages du boîtier, de bas en haut (en mètres) ---
const HAUT_SOCLE = 0.12;
const BAS_FUT = 0.55;             // le fût : la partie haute et étroite, avec la porte vitrée
const HAUT_FUT = 1.5;
const BAS_TETE = 1.53;            // la tête : la partie qui porte le cadran
const HAUT_TETE = 2.03;
const LARGEUR_FUT = 0.44;
const PROFONDEUR_FUT = 0.3;
const EPAISSEUR_PLANCHE = 0.02;

// --- La porte vitrée (l'ouverture dans la façade du fût) ---
const PORTE = { largeur: 0.3, bas: 0.68, haut: 1.38 };

// --- Le cadran ---
const Y_CADRAN = 1.78;
const RAYON_CADRAN = 0.19;
const Z_CADRAN = 0.17 + 0.004;    // juste devant la tête (profonde de 0,34 m)

// --- Le balancier ---
const Y_PIVOT = 1.47;
const LONGUEUR_BALANCIER = 0.69;  // du pivot au centre de la lentille
const RAYON_LENTILLE = 0.072;
const AMPLITUDE = 0.085;          // en radians : la lentille reste dans la porte vitrée

// --- L'heure de départ : 10 h 10 min 30 s (la pose classique des horloges en vitrine) ---
const HEURE_DEPART = 10 * 3600 + 10 * 60 + 30;

// Ajoute une boîte au parent : taille [largeur, hauteur, profondeur], position du centre
function ajouterBoite(parent, taille, position, materiau) {
  const boite = new THREE.Mesh(new THREE.BoxGeometry(...taille), materiau);
  boite.position.set(...position);
  parent.add(boite);
  return boite;
}

// Dessine le cadran : émail crème, cercle des minutes, chiffres romains
function creerTextureCadran() {
  const taille = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  const c = taille / 2;
  // L'émail crème, un peu plus clair au centre
  const email = ctx.createRadialGradient(c * 0.9, c * 0.85, 40, c, c, c);
  email.addColorStop(0, '#fbf5e6');
  email.addColorStop(0.8, '#f1e7cf');
  email.addColorStop(1, '#e4d6b6');
  ctx.fillStyle = email;
  ctx.fillRect(0, 0, taille, taille);
  ctx.strokeStyle = '#2b2118';
  ctx.fillStyle = '#2b2118';
  // Le cercle des minutes : deux filets et 60 petits traits
  const rExt = c * 0.93;
  const rInt = c * 0.86;
  ctx.lineWidth = 3;
  for (const r of [rExt, rInt]) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    ctx.lineWidth = k % 5 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(a) * rInt, c - Math.cos(a) * rInt);
    ctx.lineTo(c + Math.sin(a) * rExt, c - Math.cos(a) * rExt);
    ctx.stroke();
  }
  // Les chiffres romains, tournés vers le centre comme sur l'horloge de la façade
  const chiffres = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.font = 'bold 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rChiffres = c * 0.7;
  chiffres.forEach((texte, k) => {
    const a = (k / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.sin(a) * rChiffres, c - Math.cos(a) * rChiffres);
    ctx.rotate(a);
    ctx.fillText(texte, 0, 0);
    ctx.restore();
  });
  // Un fin filet doré autour du centre, et le nom de l'horloger (discret, tout est "normal")
  ctx.strokeStyle = '#b8913f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5a4a36';
  ctx.font = 'italic 38px Georgia, serif';
  ctx.fillText('Morez', c, c + c * 0.22);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Le dessin est posé sur le dessus d'un cylindre couché : on le tourne pour que XII soit en haut
  texture.center.set(0.5, 0.5);
  texture.rotation = Math.PI / 2;
  return texture;
}

export function creerHorloge() {
  const groupe = new THREE.Group();
  groupe.name = 'horloge';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux ---
  const bois = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.32 });          // noyer verni
  const moulure = new THREE.MeshStandardMaterial({ color: 0x5a3622, roughness: 0.3 });        // un peu plus clair
  const interieur = new THREE.MeshStandardMaterial({ color: 0x2a1910, roughness: 0.7 });     // fond du fût, mat
  const laiton = new THREE.MeshStandardMaterial({
    color: 0xe0bd6c, metalness: 0.4, roughness: 0.3, emissive: 0x3a2a08, emissiveIntensity: 0.3,
  });
  const verre = new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false,
  });

  // --- Le socle, avec une moulure sur le dessus ---
  ajouterBoite(contenu, [0.58, HAUT_SOCLE, 0.38], [0, HAUT_SOCLE / 2, 0], bois);
  ajouterBoite(contenu, [0.6, 0.025, 0.4], [0, HAUT_SOCLE + 0.0125, 0], moulure);

  // --- La base : un coffre avec un panneau en relief sur le devant ---
  const basBase = HAUT_SOCLE + 0.025;
  const hautBase = 0.5;
  ajouterBoite(contenu, [0.52, hautBase - basBase, 0.34], [0, (basBase + hautBase) / 2, 0], bois);
  ajouterBoite(contenu, [0.36, 0.22, 0.012], [0, (basBase + hautBase) / 2, 0.17 + 0.006], moulure);
  // Deux moulures en escalier entre la base et le fût
  ajouterBoite(contenu, [0.54, 0.03, 0.36], [0, hautBase + 0.015, 0], moulure);
  ajouterBoite(contenu, [0.48, 0.02, 0.32], [0, hautBase + 0.04, 0], bois);

  // --- Le fût : creux, pour qu'on voie le balancier derrière la vitre ---
  const hFut = HAUT_FUT - BAS_FUT;
  const yFut = (BAS_FUT + HAUT_FUT) / 2;
  const zAvant = PROFONDEUR_FUT / 2 - EPAISSEUR_PLANCHE / 2;
  // Le fond et les deux côtés
  ajouterBoite(contenu, [LARGEUR_FUT, hFut, EPAISSEUR_PLANCHE], [0, yFut, -zAvant], interieur);
  for (const cote of [-1, 1]) {
    ajouterBoite(contenu, [EPAISSEUR_PLANCHE, hFut, PROFONDEUR_FUT], [cote * (LARGEUR_FUT / 2 - EPAISSEUR_PLANCHE / 2), yFut, 0], bois);
  }
  // La façade : deux montants et deux traverses autour de l'ouverture
  const largeurMontant = (LARGEUR_FUT - PORTE.largeur) / 2;
  for (const cote of [-1, 1]) {
    ajouterBoite(contenu, [largeurMontant, hFut, EPAISSEUR_PLANCHE], [cote * (PORTE.largeur / 2 + largeurMontant / 2), yFut, zAvant], bois);
  }
  ajouterBoite(contenu, [PORTE.largeur, HAUT_FUT - PORTE.haut, EPAISSEUR_PLANCHE], [0, (PORTE.haut + HAUT_FUT) / 2, zAvant], bois);
  ajouterBoite(contenu, [PORTE.largeur, PORTE.bas - BAS_FUT, EPAISSEUR_PLANCHE], [0, (BAS_FUT + PORTE.bas) / 2, zAvant], bois);
  // La porte : un cadre en moulure, la vitre, et une petite serrure en laiton
  const zPorte = PROFONDEUR_FUT / 2 + 0.006;
  const hPorte = PORTE.haut - PORTE.bas;
  const yPorte = (PORTE.bas + PORTE.haut) / 2;
  for (const cote of [-1, 1]) {
    ajouterBoite(contenu, [0.022, hPorte + 0.044, 0.012], [cote * (PORTE.largeur / 2 + 0.011), yPorte, zPorte], moulure);
    ajouterBoite(contenu, [PORTE.largeur + 0.044, 0.022, 0.012], [0, yPorte + cote * (hPorte / 2 + 0.011), zPorte], moulure);
  }
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(PORTE.largeur, hPorte), verre);
  vitre.position.set(0, yPorte, zPorte);
  contenu.add(vitre);
  const serrure = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), laiton);
  serrure.rotation.x = Math.PI / 2;
  serrure.position.set(PORTE.largeur / 2 + 0.011, yPorte, zPorte + 0.008);
  contenu.add(serrure);

  // Les deux poids du mécanisme, immobiles au fond, avec leur chaîne
  for (const cote of [-1, 1]) {
    const x = cote * 0.1;
    const poids = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 24), laiton);
    poids.position.set(x, 1.12 - cote * 0.08, -0.08); // pas à la même hauteur, comme une vraie horloge
    contenu.add(poids);
    const chaine = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, HAUT_FUT - poids.position.y - 0.08, 6), laiton);
    chaine.position.set(x, (HAUT_FUT + poids.position.y + 0.08) / 2, -0.08);
    contenu.add(chaine);
  }

  // --- Le balancier : une tige et une lentille dorées, qui oscillent ---
  const balancier = new THREE.Group();
  balancier.name = 'balancier';
  balancier.position.set(0, Y_PIVOT, 0);
  contenu.add(balancier);
  const tige = new THREE.Mesh(new THREE.BoxGeometry(0.012, LONGUEUR_BALANCIER, 0.004), laiton);
  tige.position.y = -LONGUEUR_BALANCIER / 2;
  balancier.add(tige);
  const lentille = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_LENTILLE, RAYON_LENTILLE, 0.012, 48), laiton);
  lentille.rotation.x = Math.PI / 2; // face au visiteur
  lentille.position.y = -LONGUEUR_BALANCIER;
  balancier.add(lentille);
  const ornement = new THREE.Mesh(new THREE.TorusGeometry(RAYON_LENTILLE * 0.65, 0.004, 8, 48), moulure);
  ornement.position.set(0, -LONGUEUR_BALANCIER, 0.007);
  balancier.add(ornement);

  // Moulures entre le fût et la tête
  ajouterBoite(contenu, [0.5, 0.03, 0.34], [0, HAUT_FUT + 0.015, 0], moulure);

  // --- La tête, qui porte le cadran ---
  ajouterBoite(contenu, [0.52, HAUT_TETE - BAS_TETE, 0.34], [0, (BAS_TETE + HAUT_TETE) / 2, 0], bois);
  // Deux fines colonnes aux coins avant, avec des chapiteaux en laiton
  for (const cote of [-1, 1]) {
    const x = cote * 0.235;
    const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, HAUT_TETE - BAS_TETE - 0.04, 16), moulure);
    colonne.position.set(x, (BAS_TETE + HAUT_TETE) / 2, 0.172);
    contenu.add(colonne);
    for (const y of [BAS_TETE + 0.015, HAUT_TETE - 0.015]) {
      const chapiteau = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 16), laiton);
      chapiteau.position.set(x, y, 0.172);
      contenu.add(chapiteau);
    }
  }

  // --- La corniche, en escalier, avec un petit fronton arrondi et des pommeaux ---
  ajouterBoite(contenu, [0.6, 0.04, 0.4], [0, HAUT_TETE + 0.02, 0], moulure);
  ajouterBoite(contenu, [0.56, 0.02, 0.37], [0, HAUT_TETE + 0.05, 0], bois);
  const hautCorniche = HAUT_TETE + 0.06;
  // Le fronton : un demi-cylindre couché (la moitié du haut)
  const fronton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32, 1, false, Math.PI / 2, Math.PI),
    bois
  );
  fronton.rotation.x = Math.PI / 2;
  fronton.position.set(0, hautCorniche, 0.13);
  contenu.add(fronton);
  const pommeauCentre = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), laiton);
  pommeauCentre.position.set(0, hautCorniche + 0.085 + 0.01, 0.13);
  contenu.add(pommeauCentre);
  for (const cote of [-1, 1]) {
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.025, 16), laiton);
    pied.position.set(cote * 0.24, hautCorniche + 0.0125, 0.15);
    contenu.add(pied);
    const boule = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), laiton);
    boule.position.set(cote * 0.24, hautCorniche + 0.045, 0.15);
    contenu.add(boule);
  }

  // --- Le cadran : un disque crème (cylindre très fin, couché face au visiteur) ---
  const cadran = new THREE.Group();
  cadran.position.set(0, Y_CADRAN, Z_CADRAN);
  contenu.add(cadran);
  const textureCadran = creerTextureCadran(); // l'émail est un peu lumineux, pour rester bien clair
  const disque = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_CADRAN, RAYON_CADRAN, 0.006, 64),
    [
      new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.5 }),                        // tranche
      new THREE.MeshStandardMaterial({                                                            // face avant
        map: textureCadran, emissiveMap: textureCadran, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.45,
      }),
      new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.5 }),                        // dos
    ]
  );
  disque.rotation.x = Math.PI / 2; // le dessus du cylindre regarde vers le visiteur
  cadran.add(disque);
  // L'anneau doré autour du cadran
  const lunette = new THREE.Mesh(new THREE.TorusGeometry(RAYON_CADRAN + 0.008, 0.012, 16, 96), laiton);
  lunette.position.z = 0.004;
  cadran.add(lunette);

  // --- Les trois aiguilles dorées, sur le même axe ---
  // Chaque aiguille est un groupe qui pivote au centre du cadran ; elle "pointe" vers le haut (XII).
  const fabriquerAiguille = (nom, longueur, largeur, z, queue) => {
    const pivot = new THREE.Group();
    pivot.name = nom;
    pivot.position.z = z;
    cadran.add(pivot);
    const corps = new THREE.Mesh(new THREE.BoxGeometry(largeur, longueur + queue, 0.0025), laiton);
    corps.position.y = (longueur - queue) / 2;
    pivot.add(corps);
    return pivot;
  };
  const heures = fabriquerAiguille('aiguille-heures', 0.105, 0.011, 0.006, 0.02);
  const minutes = fabriquerAiguille('aiguille-minutes', 0.155, 0.007, 0.0095, 0.025);
  const secondes = fabriquerAiguille('aiguille-secondes', 0.165, 0.0025, 0.013, 0.04);
  // Des pointes en losange pour les heures et les minutes (cônes à 4 faces, aplatis)
  for (const [aiguille, longueur, taille] of [[heures, 0.105, 0.022], [minutes, 0.155, 0.016]]) {
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(taille / 2, taille * 1.6, 4), laiton);
    pointe.scale.z = 0.15;
    pointe.position.y = longueur + taille * 0.6;
    aiguille.add(pointe);
  }
  // Un petit anneau ajouré sur l'aiguille des heures (style ancien)
  const ajour = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 24), laiton);
  ajour.position.y = 0.07;
  heures.add(ajour);
  // Le contrepoids de la trotteuse
  const contrepoids = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 16), laiton);
  contrepoids.rotation.x = Math.PI / 2;
  contrepoids.position.y = -0.035;
  secondes.add(contrepoids);
  // Le moyeu au centre
  const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 16), laiton);
  moyeu.rotation.x = Math.PI / 2;
  moyeu.position.z = 0.009;
  cadran.add(moyeu);

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : le balancier oscille normalement (une seconde par aller), mais l'heure
// affichée RECULE : les aiguilles tournent à l'envers, et la trotteuse recule d'un cran
// à chaque battement du balancier.
export function animer(objet, temps) {
  // 1. Le balancier : il passe au milieu à chaque seconde entière, et touche le bout
  //    de sa course aux demi-secondes (c'est là que l'horloge fait "tic")
  const balancier = objet.getObjectByName('balancier');
  if (balancier) balancier.rotation.z = AMPLITUDE * Math.sin(Math.PI * temps);

  // 2. L'heure affichée remonte le temps
  const heure = HEURE_DEPART - temps;               // en secondes, de façon continue
  const heureCrans = HEURE_DEPART - Math.floor(temps + 0.5); // par sauts d'une seconde, au "tic"

  // Angle d'une aiguille, dans le sens normal d'une horloge : un tour complet = 2π.
  // En Three.js, tourner dans le sens des aiguilles d'une montre = angle négatif ;
  // comme l'heure diminue, les aiguilles tournent dans l'autre sens.
  const secondes = objet.getObjectByName('aiguille-secondes');
  if (secondes) secondes.rotation.z = -((heureCrans % 60) / 60) * Math.PI * 2;
  const minutes = objet.getObjectByName('aiguille-minutes');
  if (minutes) minutes.rotation.z = -((heure % 3600) / 3600) * Math.PI * 2;
  const heures = objet.getObjectByName('aiguille-heures');
  if (heures) heures.rotation.z = -((heure % 43200) / 43200) * Math.PI * 2;
}
