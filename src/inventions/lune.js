import * as THREE from 'three';

// La première base lunaire européenne, 2043 : une astronaute française vit et travaille
// dans la première base européenne sur la Lune.
//
// Présentée comme un diorama de musée sur un socle rond : le sol lunaire avec ses cratères,
// la base (un grand dôme relié par un couloir à un petit module), des panneaux solaires,
// l'astronaute, le drapeau européen, et la Terre qui flotte au-dessus.
// Matériaux sobres (régolithe gris, métal blanc, verre, or pour la visière).
// Uniquement des formes de base.
//
// Le socle fait partie du diorama (c'est lui qui est exposé) : exception voulue à la
// règle "pas de socle".

// --- Le socle et le sol (en mètres) ---
const RAYON_SOCLE = 0.45;
const HAUTEUR_SOCLE = 0.04;
const RAYON_SOL = 0.43;
const EPAISSEUR_SOL = 0.035;
const Y_SOL = HAUTEUR_SOCLE + EPAISSEUR_SOL; // le dessus du sol lunaire

// Les cratères : [x, z, rayon]
const CRATERES = [[0.05, 0.33, 0.045], [-0.28, 0.24, 0.035], [0.3, 0.17, 0.04], [-0.33, -0.1, 0.03]];
// Les cailloux : [x, z, taille]
const CAILLOUX = [
  [0.12, 0.27, 0.012], [-0.18, 0.33, 0.009], [0.36, 0.0, 0.014], [-0.05, 0.36, 0.008],
  [0.24, 0.3, 0.01], [-0.38, 0.1, 0.011], [0.0, -0.36, 0.013], [-0.25, -0.32, 0.009],
];
// Des bosses très plates : le sol est légèrement irrégulier. [x, z, rayon]
const BOSSES = [[0.2, 0.05, 0.12], [-0.3, -0.25, 0.1], [0.32, -0.25, 0.08], [-0.12, 0.3, 0.09]];

// --- La base ---
const DOME = { x: -0.12, z: -0.12, rayon: 0.14 };
const MODULE = { x: 0.15, z: -0.14, rayon: 0.085 };

// --- Les panneaux solaires : [x, z] ---
const PANNEAUX = [[0.33, -0.02], [0.15, -0.33]];

// --- L'astronaute ---
const ECHELLE_ASTRONAUTE = 1.5;
const Z_CHEMIN = 0.19;           // elle marche devant la base, le long de x
const AMPLITUDE_MARCHE = 0.16;   // de -16 cm à +16 cm
const VITESSE_MARCHE = 0.4;      // rythme de l'aller-retour

// --- Le drapeau et la Terre ---
const DRAPEAU = { x: -0.3, z: 0.06, hauteur: 0.21 };
const Y_TERRE = 0.82;
const RAYON_TERRE = 0.07;

// Petit générateur de hasard "fixe" : la Terre est toujours dessinée pareil
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Ajoute un cylindre entre deux points A et B
function ajouterBarre(parent, a, b, rayon, materiau, segments = 10) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, direction.length(), segments), materiau);
  barre.position.copy(a).add(b).multiplyScalar(0.5);
  barre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(barre);
  return barre;
}

// Dessine le drapeau européen : fond bleu, cercle de 12 étoiles dorées
function creerTextureDrapeau() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#003399';
  ctx.fillRect(0, 0, 384, 256);
  ctx.fillStyle = '#ffcc00';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cx = 192 + Math.cos(a) * 80;
    const cy = 128 + Math.sin(a) * 80;
    // Une étoile à 5 branches : 10 points, alternativement loin et près du centre
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 14 : 5.6;
      const b = -Math.PI / 2 + (k * Math.PI) / 5;
      ctx.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dessine la Terre "à plat" (elle sera enroulée sur la sphère) : océans, continents, nuages
function creerTextureTerre() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2d6bb5';
  ctx.fillRect(0, 0, 512, 256);
  const hasard = hasardFixe(2043);
  // Les continents : des taches vertes et beiges faites de plusieurs ellipses
  const continents = [[90, 95], [150, 170], [270, 90], [290, 160], [400, 110], [440, 190]];
  for (const [cx, cy] of continents) {
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = hasard() < 0.7 ? '#5f8f4e' : '#b9a26f';
      ctx.beginPath();
      ctx.ellipse(cx + (hasard() - 0.5) * 50, cy + (hasard() - 0.5) * 34, 12 + hasard() * 22, 8 + hasard() * 14, hasard() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Les calottes polaires
  ctx.fillStyle = '#f4f7fa';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);
  // Les nuages : des traînées blanches ondulées
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineCap = 'round';
  for (let k = 0; k < 16; k++) {
    const y = 30 + hasard() * 196;
    const x = hasard() * 512;
    ctx.lineWidth = 4 + hasard() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let d = 0; d < 120; d += 10) ctx.lineTo(x + d, y + 6 * Math.sin(d * 0.08 + k));
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Ajoute un hublot sur un dôme : verre chaud éclairé de l'intérieur, avec son cadre.
// (angle autour : 0 = vers le visiteur ; élévation : 0 = au ras du sol, π/2 = en haut)
function ajouterHublot(parent, rayonDome, angle, elevation, vitre, cadre) {
  const direction = new THREE.Vector3(
    Math.sin(angle) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(angle) * Math.cos(elevation)
  );
  const verre = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.004, 24), vitre);
  verre.position.copy(direction).multiplyScalar(rayonDome);
  verre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction); // collé contre le dôme
  parent.add(verre);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 24), cadre);
  anneau.position.copy(direction).multiplyScalar(rayonDome + 0.002);
  anneau.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
  parent.add(anneau);
}

// L'astronaute stylisée. Origine : entre ses pieds ; elle regarde vers +z.
function creerAstronaute() {
  const combinaison = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.6 });
  const gris = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.6 });
  const visiere = new THREE.MeshStandardMaterial({
    color: 0xd4a73c, metalness: 0.55, roughness: 0.18, emissive: 0x3a2800, emissiveIntensity: 0.4,
  });

  const astronaute = new THREE.Group();
  astronaute.name = 'astronaute';
  astronaute.scale.setScalar(ECHELLE_ASTRONAUTE);

  // Le corps (tout sauf les jambes) : c'est lui qui rebondit
  const corps = new THREE.Group();
  corps.name = 'astronaute-corps';
  astronaute.add(corps);

  // Les jambes : un pivot à la hanche, la jambe et la botte pendent en dessous
  for (const [cote, nom] of [[-1, 'jambe-droite'], [1, 'jambe-gauche']]) {
    const hanche = new THREE.Group();
    hanche.name = nom;
    hanche.position.set(cote * 0.011, 0.05, 0);
    corps.add(hanche);
    const jambe = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0085, 0.042, 12), combinaison);
    jambe.position.y = -0.021;
    hanche.add(jambe);
    const botte = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.024), gris);
    botte.position.set(0, -0.045, 0.003);
    hanche.add(botte);
  }

  // Le torse, les épaules arrondies, le sac à dos
  const torse = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.052, 16), combinaison);
  torse.position.y = 0.076;
  corps.add(torse);
  const epaules = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 10), combinaison);
  epaules.scale.y = 0.55;
  epaules.position.y = 0.102;
  corps.add(epaules);
  const sac = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 0.02), combinaison);
  sac.position.set(0, 0.083, -0.03);
  corps.add(sac);

  // Les bras : un pivot à l'épaule, le bras et le gant pendent en dessous
  for (const [cote, nom] of [[-1, 'bras-droit'], [1, 'bras-gauche']]) {
    const epaule = new THREE.Group();
    epaule.name = nom;
    epaule.position.set(cote * 0.028, 0.098, 0);
    epaule.rotation.z = cote * 0.15; // un peu écartés du corps (la combinaison est épaisse)
    corps.add(epaule);
    const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.007, 0.042, 12), combinaison);
    bras.position.y = -0.021;
    epaule.add(bras);
    const gant = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), gris);
    gant.position.y = -0.045;
    epaule.add(gant);
  }

  // L'écusson bleu-blanc-rouge, sur l'épaule gauche (3 petites bandes)
  [0x1f4fbf, 0xffffff, 0xd9333f].forEach((couleur, i) => {
    const bande = new THREE.Mesh(
      new THREE.BoxGeometry(0.002, 0.01, 0.0045),
      new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.6 })
    );
    bande.position.set(0.0222, 0.088, 0.0045 - i * 0.0045);
    corps.add(bande);
  });

  // Le casque, et sa visière dorée (un morceau de sphère sur le devant : aucun visage)
  const casque = new THREE.Mesh(new THREE.SphereGeometry(0.021, 24, 16), combinaison);
  casque.position.y = 0.127;
  corps.add(casque);
  const morceauVisiere = new THREE.Mesh(
    new THREE.SphereGeometry(0.0216, 24, 16, Math.PI / 2 - 0.95, 1.9, 0.55, 0.95),
    visiere
  );
  morceauVisiere.position.y = 0.127;
  corps.add(morceauVisiere);

  return astronaute;
}

export function creerLune() {
  const groupe = new THREE.Group();
  groupe.name = 'lune';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux sobres ---
  const noyer = new THREE.MeshStandardMaterial({ color: 0x5e4431, roughness: 0.6 });
  const regolithe = new THREE.MeshStandardMaterial({ color: 0xbab7b1, roughness: 1, flatShading: true });
  const regolitheSombre = new THREE.MeshStandardMaterial({ color: 0x8e8b85, roughness: 1, flatShading: true });
  const blancPeint = new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.45, metalness: 0.1 });
  const metalGris = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 0.5, roughness: 0.4 });
  const vitreChaude = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb966, emissiveIntensity: 0.6, roughness: 0.2 });

  // --- Le socle rond et le sol lunaire ---
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_SOCLE, RAYON_SOCLE, HAUTEUR_SOCLE, 64), noyer);
  socle.position.y = HAUTEUR_SOCLE / 2;
  contenu.add(socle);
  const sol = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_SOL, RAYON_SOL + 0.005, EPAISSEUR_SOL, 48), regolithe);
  sol.position.y = HAUTEUR_SOCLE + EPAISSEUR_SOL / 2;
  contenu.add(sol);
  // Les bosses : des sphères très aplaties, à moitié enfoncées dans le sol
  for (const [x, z, r] of BOSSES) {
    const bosse = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), regolithe);
    bosse.scale.set(r, 0.012, r);
    bosse.position.set(x, Y_SOL - 0.002, z);
    contenu.add(bosse);
  }
  // Les cratères : un fond plus sombre (disque) et un bourrelet tout autour (tore aplati).
  // On ne peut pas creuser un vrai trou avec des formes de base : le contraste donne l'illusion du creux.
  for (const [x, z, r] of CRATERES) {
    const fond = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.002, 32), regolitheSombre);
    fond.position.set(x, Y_SOL + 0.001, z);
    contenu.add(fond);
    const bord = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 8, 32), regolithe);
    bord.rotation.x = Math.PI / 2;
    bord.scale.z = 0.45; // aplati (après la rotation, l'épaisseur du tore est le long de z local)
    bord.position.set(x, Y_SOL, z);
    contenu.add(bord);
  }
  // Les cailloux : des sphères à très peu de faces, ça fait des pierres anguleuses
  CAILLOUX.forEach(([x, z, t], i) => {
    const caillou = new THREE.Mesh(new THREE.SphereGeometry(t, 5, 4), regolitheSombre);
    caillou.scale.set(1, 0.7, 1.2);
    caillou.rotation.y = i * 1.3;
    caillou.position.set(x, Y_SOL + t * 0.4, z);
    contenu.add(caillou);
  });

  // --- La base : le grand dôme ---
  const dome = new THREE.Group();
  dome.position.set(DOME.x, Y_SOL, DOME.z);
  contenu.add(dome);
  dome.add(new THREE.Mesh(
    new THREE.SphereGeometry(DOME.rayon, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), // demi-sphère
    blancPeint
  ));
  const ceinture = new THREE.Mesh(new THREE.TorusGeometry(DOME.rayon, 0.006, 8, 64), metalGris);
  ceinture.rotation.x = Math.PI / 2;
  ceinture.position.y = 0.004;
  dome.add(ceinture);
  // Le sas d'entrée, vers le visiteur : un cylindre couché, avec une porte ronde
  const sas = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 24), blancPeint);
  sas.rotation.x = Math.PI / 2;
  sas.position.set(0, 0.035, DOME.rayon - 0.01);
  dome.add(sas);
  const porte = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.004, 24), metalGris);
  porte.rotation.x = Math.PI / 2;
  porte.position.set(0, 0.035, DOME.rayon + 0.021);
  dome.add(porte);
  // Les hublots, éclairés de l'intérieur
  ajouterHublot(dome, DOME.rayon, -0.95, 0.45, vitreChaude, metalGris);
  ajouterHublot(dome, DOME.rayon, 0.8, 0.45, vitreChaude, metalGris);
  ajouterHublot(dome, DOME.rayon, -0.25, 0.95, vitreChaude, metalGris);

  // --- Le petit module ---
  const module = new THREE.Group();
  module.position.set(MODULE.x, Y_SOL, MODULE.z);
  contenu.add(module);
  module.add(new THREE.Mesh(
    new THREE.SphereGeometry(MODULE.rayon, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    blancPeint
  ));
  const ceinture2 = new THREE.Mesh(new THREE.TorusGeometry(MODULE.rayon, 0.005, 8, 48), metalGris);
  ceinture2.rotation.x = Math.PI / 2;
  ceinture2.position.y = 0.004;
  module.add(ceinture2);
  ajouterHublot(module, MODULE.rayon, 0.35, 0.55, vitreChaude, metalGris);
  // Une petite antenne sur le module
  ajouterBarre(module, new THREE.Vector3(0, MODULE.rayon - 0.005, 0), new THREE.Vector3(0, MODULE.rayon + 0.06, 0), 0.002, metalGris);
  const parabole = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.012, 20, 1, true), blancPeint);
  parabole.rotation.x = Math.PI; // ouverte vers le haut, comme une coupe
  parabole.position.y = MODULE.rayon + 0.066;
  module.add(parabole);

  // --- Le couloir entre les deux : un cylindre couché, avec des anneaux de renfort ---
  const debut = new THREE.Vector3(DOME.x + DOME.rayon * 0.8, Y_SOL + 0.035, DOME.z);
  const fin = new THREE.Vector3(MODULE.x - MODULE.rayon * 0.7, Y_SOL + 0.035, MODULE.z);
  ajouterBarre(contenu, debut, fin, 0.03, blancPeint, 24);
  const directionCouloir = new THREE.Vector3().subVectors(fin, debut).normalize();
  for (let k = 1; k <= 3; k++) {
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.003, 8, 24), metalGris);
    anneau.position.lerpVectors(debut, fin, k / 4);
    // L'anneau entoure le couloir : son axe (z) suit la direction du couloir
    anneau.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), directionCouloir);
    contenu.add(anneau);
  }

  // --- Les panneaux solaires sur pied ---
  const cellules = new THREE.MeshStandardMaterial({ color: 0x22345a, metalness: 0.3, roughness: 0.25 });
  PANNEAUX.forEach(([x, z], n) => {
    ajouterBarre(contenu, new THREE.Vector3(x, Y_SOL, z), new THREE.Vector3(x, Y_SOL + 0.15, z), 0.004, metalGris);
    const pivot = new THREE.Group();
    pivot.name = 'panneau' + n;
    pivot.position.set(x, Y_SOL + 0.15, z);
    contenu.add(pivot);
    const inclinaison = new THREE.Group();
    inclinaison.rotation.x = 0.6; // penché vers l'avant (vers le "soleil" et vers le visiteur)
    pivot.add(inclinaison);
    const panneau = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.09), cellules);
    inclinaison.add(panneau);
    const cadre = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.003, 0.096), metalGris);
    cadre.position.y = -0.002;
    inclinaison.add(cadre);
    // Les lignes entre les cellules
    for (const xl of [-0.0375, 0, 0.0375]) {
      const ligne = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.0045, 0.09), metalGris);
      ligne.position.x = xl;
      inclinaison.add(ligne);
    }
  });

  // --- Le drapeau européen (pas de vent sur la Lune : une barre le tient déplié) ---
  ajouterBarre(contenu, new THREE.Vector3(DRAPEAU.x, Y_SOL, DRAPEAU.z), new THREE.Vector3(DRAPEAU.x, Y_SOL + DRAPEAU.hauteur, DRAPEAU.z), 0.0025, metalGris);
  ajouterBarre(contenu, new THREE.Vector3(DRAPEAU.x, Y_SOL + DRAPEAU.hauteur - 0.003, DRAPEAU.z), new THREE.Vector3(DRAPEAU.x + 0.1, Y_SOL + DRAPEAU.hauteur - 0.003, DRAPEAU.z), 0.0018, metalGris);
  const texteDrapeau = creerTextureDrapeau();
  const tissu = new THREE.MeshStandardMaterial({ map: texteDrapeau, roughness: 0.8 });
  const drapeau = new THREE.Mesh(
    new THREE.BoxGeometry(0.096, 0.064, 0.002),
    [metalGris, metalGris, metalGris, metalGris, tissu, tissu] // le motif des deux côtés
  );
  drapeau.position.set(DRAPEAU.x + 0.05, Y_SOL + DRAPEAU.hauteur - 0.037, DRAPEAU.z);
  contenu.add(drapeau);

  // --- L'astronaute, devant la base ---
  const astronaute = creerAstronaute();
  astronaute.position.set(0, Y_SOL, Z_CHEMIN);
  contenu.add(astronaute);

  // --- La Terre, qui flotte au-dessus du diorama (axe penché de 23°, comme la vraie) ---
  const axeTerre = new THREE.Group();
  axeTerre.position.y = Y_TERRE;
  axeTerre.rotation.z = 0.41;
  contenu.add(axeTerre);
  const terre = new THREE.Mesh(
    new THREE.SphereGeometry(RAYON_TERRE, 48, 32),
    new THREE.MeshStandardMaterial({ map: creerTextureTerre(), roughness: 0.6 })
  );
  terre.name = 'terre';
  axeTerre.add(terre);

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : la Terre tourne, les panneaux pivotent, l'astronaute fait de petits pas
// lents et rebondissants en aller-retour devant la base.
export function animer(objet, temps) {
  // 1. La Terre tourne lentement sur elle-même
  const terre = objet.getObjectByName('terre');
  if (terre) terre.rotation.y = temps * 0.25;

  // 2. Les panneaux solaires pivotent doucement (ils suivent le soleil)
  for (let n = 0; n < PANNEAUX.length; n++) {
    const panneau = objet.getObjectByName('panneau' + n);
    if (panneau) panneau.rotation.y = 0.35 * Math.sin(temps * 0.3 + n);
  }

  // 3. L'astronaute : aller-retour le long de x
  const astronaute = objet.getObjectByName('astronaute');
  if (!astronaute) return;
  const x = AMPLITUDE_MARCHE * Math.sin(temps * VITESSE_MARCHE);
  const vitesse = Math.cos(temps * VITESSE_MARCHE); // de -1 à 1 (son signe = le sens de la marche)
  astronaute.position.x = x;
  // Elle se tourne dans le sens de la marche ; au demi-tour, elle passe face au visiteur
  astronaute.rotation.y = (Math.PI / 2) * Math.max(-1, Math.min(1, vitesse * 3));

  // Les pas dépendent de la distance parcourue : les jambes bougent seulement quand elle avance
  const pas = x * 45;
  const elan = Math.min(1, Math.abs(vitesse) * 2); // 0 à l'arrêt, 1 en pleine marche
  const corps = objet.getObjectByName('astronaute-corps');
  // Petits bonds lents (gravité lunaire) : elle décolle à chaque pas
  if (corps) corps.position.y = 0.012 * Math.abs(Math.sin(pas)) * elan;
  const balancement = 0.45 * Math.sin(pas) * elan;
  const jambeD = objet.getObjectByName('jambe-droite');
  const jambeG = objet.getObjectByName('jambe-gauche');
  if (jambeD) jambeD.rotation.x = balancement;
  if (jambeG) jambeG.rotation.x = -balancement;
  const brasD = objet.getObjectByName('bras-droit');
  const brasG = objet.getObjectByName('bras-gauche');
  if (brasD) brasD.rotation.x = -balancement * 0.7; // les bras balancent à l'opposé des jambes
  if (brasG) brasG.rotation.x = balancement * 0.7;
}
