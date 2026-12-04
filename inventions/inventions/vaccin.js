import * as THREE from 'three';

// Le vaccin universel contre le cancer, 2037 : la première grande victoire de la Renaissance.
// Une seule injection protège contre la plupart des cancers.
//
// Une seringue dorée (liquide doré lumineux) dans une sphère-bouclier bleu clair :
// le système immunitaire, avec ses cellules blanches. À côté, le flacon du vaccin.
// De temps en temps, une cellule malade (grise) touche le bouclier et se dissout en lumière.
// Uniquement des formes de base. Couleurs : blanc, or, bleu clair.

// --- Le bouclier (en mètres) ---
const RAYON_BOUCLIER = 0.3;
const Y_CENTRE = RAYON_BOUCLIER + 0.03;  // le bas du bouclier est juste au-dessus du sol
const NOMBRE_ANNEAUX = 5;                // les "latitudes" lumineuses du bouclier
const NOMBRE_CELLULES = 8;               // les cellules blanches à l'intérieur

// --- La seringue (de bas en haut, aiguille vers le haut) ---
const RAYON_CORPS = 0.028;
const HAUTEUR_CORPS = 0.25;
const LONGUEUR_TIGE = 0.07;
const LONGUEUR_AIGUILLE = 0.1;
const Y_SERINGUE = Y_CENTRE - 0.235;     // bas du bouton du piston : la seringue est centrée dans le bouclier

// --- Le flacon ---
const X_FLACON = RAYON_BOUCLIER + 0.08;
const RAYON_FLACON = 0.05;
const HAUTEUR_FLACON = 0.13;

// --- La cellule malade et sa dissolution ---
const DUREE_CYCLE = 5;
const T_APPROCHE = [0.5, 2.5];   // la cellule grise s'approche du bouclier
const T_DISSOLUTION = [2.5, 3.6]; // elle se dissout en particules de lumière
const DISTANCE_DEPART = 0.45;    // distance de départ (depuis le centre du bouclier)
const RAYON_MALADE = 0.025;
const NOMBRE_PARTICULES = 12;
// Les directions d'arrivée (une par cycle, à tour de rôle) : [angle autour, hauteur].
// Elles viennent d'en haut en biais : la cellule reste au-dessus du bouclier et ne
// sort pas du cube de 1 m.
const ARRIVEES = [[0.5, 0.85], [2.6, 0.8], [4.3, 0.9], [5.7, 0.8]];

// Petit générateur de hasard "fixe" : les cellules sont toujours au même endroit
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Avancement de 0 à 1 entre deux instants (0 avant, 1 après)
function entre(t, [debut, fin]) {
  return Math.min(Math.max((t - debut) / (fin - debut), 0), 1);
}

// Direction d'arrivée de la cellule malade pour un cycle donné, écrite dans "cible"
// (pas de new : appelée aussi par animer)
function directionArrivee(numeroCycle, cible) {
  const [angle, elevation] = ARRIVEES[numeroCycle % ARRIVEES.length];
  return cible.set(
    Math.cos(elevation) * Math.cos(angle),
    Math.sin(elevation),
    Math.cos(elevation) * Math.sin(angle)
  );
}

// Dessine l'étiquette du flacon
function creerTextureEtiquette() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#d8ad3c';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 174, 512, 18);
  ctx.fillStyle = '#2a6fb0';
  ctx.font = 'bold 60px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIVERSEL · 2037', 256, 98, 480);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerVaccin() {
  const groupe = new THREE.Group();
  groupe.name = 'vaccin';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // Or : pas trop "métallique", sinon il reflète le musée sombre et paraît brun
  const or = new THREE.MeshStandardMaterial({
    color: 0xe6bb52, metalness: 0.45, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.35,
  });
  const argent = new THREE.MeshStandardMaterial({ color: 0xeef1f4, metalness: 0.4, roughness: 0.25 });
  const verre = new THREE.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false,
  });

  // --- La seringue ---
  const seringue = new THREE.Group();
  seringue.position.y = Y_SERINGUE;
  contenu.add(seringue);
  let y = 0; // on empile les pièces de bas en haut

  // Le bouton du piston
  const bouton = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 32), or);
  bouton.position.y = y + 0.004;
  seringue.add(bouton);
  y += 0.008;
  // La tige du piston
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, LONGUEUR_TIGE, 16), or);
  tige.position.y = y + LONGUEUR_TIGE / 2;
  seringue.add(tige);
  y += LONGUEUR_TIGE;
  // Les ailettes (pour poser les doigts), en bas du corps
  const ailettes = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.032), or);
  ailettes.position.y = y + 0.004;
  seringue.add(ailettes);
  // Le corps en verre
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_CORPS, RAYON_CORPS, HAUTEUR_CORPS, 32), verre);
  corps.position.y = y + HAUTEUR_CORPS / 2;
  seringue.add(corps);
  // Le joint du piston (doré), puis le liquide doré lumineux au-dessus
  const joint = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_CORPS - 0.002, RAYON_CORPS - 0.002, 0.014, 32), or);
  joint.position.y = y + 0.02;
  seringue.add(joint);
  const hauteurLiquide = HAUTEUR_CORPS - 0.04;
  const liquide = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_CORPS - 0.004, RAYON_CORPS - 0.004, hauteurLiquide, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffd36a, emissive: 0xffb92e, emissiveIntensity: 1, transparent: true, opacity: 0.9,
    })
  );
  liquide.name = 'liquide';
  liquide.position.y = y + 0.027 + hauteurLiquide / 2;
  seringue.add(liquide);
  // Des graduations fines sur le verre (petits anneaux)
  const geometrieGraduation = new THREE.TorusGeometry(RAYON_CORPS + 0.0005, 0.0008, 6, 32);
  for (let k = 1; k <= 8; k++) {
    const graduation = new THREE.Mesh(geometrieGraduation, argent);
    graduation.rotation.x = Math.PI / 2;
    graduation.position.y = y + k * (HAUTEUR_CORPS / 9);
    seringue.add(graduation);
  }
  y += HAUTEUR_CORPS;
  // L'embout qui se rétrécit, puis la base de l'aiguille
  const embout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, RAYON_CORPS, 0.025, 32), or);
  embout.position.y = y + 0.0125;
  seringue.add(embout);
  y += 0.025;
  const baseAiguille = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.015, 16), or);
  baseAiguille.position.y = y + 0.0075;
  seringue.add(baseAiguille);
  y += 0.015;
  // L'aiguille fine argentée, avec une pointe
  const aiguille = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, LONGUEUR_AIGUILLE, 8), argent);
  aiguille.position.y = y + LONGUEUR_AIGUILLE / 2;
  seringue.add(aiguille);
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.0016, 0.008, 8), argent);
  pointe.position.y = y + LONGUEUR_AIGUILLE + 0.004;
  seringue.add(pointe);

  // --- Le bouclier : sphère translucide + anneaux lumineux ---
  // La sphère et les anneaux horizontaux ont le même aspect quand ils tournent : ils restent
  // immobiles. Seuls les méridiens et les cellules sont dans "tournant", qui tourne lentement.
  // (Une sphère qui tourne fausserait la mesure de la galerie : sa boîte tournerait avec elle
  // et dépasserait par les coins.)
  const bouclier = new THREE.Group();
  bouclier.position.y = Y_CENTRE;
  contenu.add(bouclier);
  const tournant = new THREE.Group();
  tournant.name = 'bouclier';
  bouclier.add(tournant);
  const enveloppe = new THREE.Mesh(
    new THREE.SphereGeometry(RAYON_BOUCLIER, 48, 32),
    new THREE.MeshStandardMaterial({
      color: 0xbfe6ff, emissive: 0x6cc4ff, emissiveIntensity: 0.15,
      transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false,
    })
  );
  enveloppe.name = 'enveloppe';
  bouclier.add(enveloppe);

  // Les latitudes : des anneaux horizontaux, chacun son matériau (ils s'allument en vague)
  for (let i = 0; i < NOMBRE_ANNEAUX; i++) {
    const latitude = -0.9 + (i / (NOMBRE_ANNEAUX - 1)) * 1.8; // de -0,9 à 0,9 rad
    const rayon = RAYON_BOUCLIER * Math.cos(latitude);
    const anneau = new THREE.Mesh(
      new THREE.TorusGeometry(rayon, 0.0022, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.4, depthWrite: false })
    );
    anneau.name = 'latitude' + i;
    anneau.rotation.x = Math.PI / 2;
    anneau.position.y = RAYON_BOUCLIER * Math.sin(latitude);
    bouclier.add(anneau);
  }
  // Les méridiens : 3 grands cercles verticaux (ils montrent que le bouclier tourne)
  const materiauMeridien = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.25, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const meridien = new THREE.Mesh(new THREE.TorusGeometry(RAYON_BOUCLIER, 0.0018, 8, 96), materiauMeridien);
    meridien.rotation.y = (i * Math.PI) / 3;
    tournant.add(meridien);
  }

  // Les cellules blanches du système immunitaire, qui flottent dans le bouclier
  const hasard = hasardFixe(2037);
  const blanc = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.5 });
  for (let k = 0; k < NOMBRE_CELLULES; k++) {
    const cellule = new THREE.Mesh(new THREE.SphereGeometry(0.012 + hasard() * 0.008, 16, 12), blanc);
    cellule.name = 'cellule' + k;
    // Sur une orbite autour de la seringue, entre la seringue et la paroi
    cellule.userData = {
      rayon: 0.1 + hasard() * 0.12,
      hauteur: (hasard() - 0.5) * 0.3,
      angle: hasard() * Math.PI * 2,
      vitesse: 0.15 + hasard() * 0.2,
    };
    tournant.add(cellule);
  }

  // --- La cellule malade (grise), et ce qui reste quand elle se dissout ---
  // Elles ne tournent pas avec le bouclier : on les range dans "attaque", centré sur le bouclier
  const attaque = new THREE.Group();
  attaque.name = 'attaque';
  attaque.position.y = Y_CENTRE;
  contenu.add(attaque);
  const malade = new THREE.Mesh(
    new THREE.SphereGeometry(RAYON_MALADE, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.9, transparent: true, opacity: 1 })
  );
  malade.name = 'malade';
  attaque.add(malade);
  // L'éclair au point de contact : une petite sphère bleu clair qui grandit et s'efface
  const eclair = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xbfeaff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    })
  );
  eclair.name = 'eclair';
  attaque.add(eclair);
  // Les particules de lumière : chacune part dans sa direction (fixée une fois pour toutes)
  const materiauParticule = new THREE.MeshBasicMaterial({
    color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  materiauParticule.name = 'particules';
  const geometrieParticule = new THREE.SphereGeometry(0.005, 8, 6);
  for (let k = 0; k < NOMBRE_PARTICULES; k++) {
    const particule = new THREE.Mesh(geometrieParticule, materiauParticule);
    particule.name = 'particule' + k;
    particule.userData.direction = new THREE.Vector3(hasard() - 0.5, hasard() - 0.5, hasard() - 0.5).normalize();
    attaque.add(particule);
  }

  // --- Le flacon de vaccin, à côté du bouclier ---
  const flacon = new THREE.Group();
  flacon.position.set(X_FLACON, 0, 0.05);
  contenu.add(flacon);
  const verreFlacon = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_FLACON, RAYON_FLACON, HAUTEUR_FLACON, 32),
    new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false })
  );
  verreFlacon.position.y = HAUTEUR_FLACON / 2;
  flacon.add(verreFlacon);
  const contenuFlacon = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_FLACON - 0.005, RAYON_FLACON - 0.005, HAUTEUR_FLACON * 0.55, 32),
    new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xffb92e, emissiveIntensity: 0.7 })
  );
  contenuFlacon.position.y = 0.004 + HAUTEUR_FLACON * 0.275;
  flacon.add(contenuFlacon);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.015, 32), verre);
  col.position.y = HAUTEUR_FLACON + 0.0075;
  flacon.add(col);
  const bouchon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.028, 32),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  );
  bouchon.position.y = HAUTEUR_FLACON + 0.015 + 0.014;
  flacon.add(bouchon);
  // L'étiquette : un morceau de cylindre, un peu plus grand que le verre, face au visiteur
  const texteEtiquette = creerTextureEtiquette();
  const arc = 1.7; // en radians : seulement la face avant, pour que tout le texte se lise
  const etiquette = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_FLACON + 0.001, RAYON_FLACON + 0.001, 0.05, 32, 1, true, -arc / 2, arc),
    new THREE.MeshStandardMaterial({
      map: texteEtiquette,
      emissiveMap: texteEtiquette, // l'étiquette brille un peu : elle se lit même dans l'ombre
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.6,
    })
  );
  etiquette.position.y = HAUTEUR_FLACON * 0.45;
  flacon.add(etiquette);

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : liquide qui pulse, bouclier qui tourne et s'illumine par vagues,
// cellules blanches qui flottent, et une cellule malade qui se dissout contre le bouclier.
export function animer(objet, temps) {
  // 1. Le liquide doré pulse doucement
  const liquide = objet.getObjectByName('liquide');
  if (liquide) liquide.material.emissiveIntensity = 0.9 + 0.5 * Math.sin(temps * 2);

  // 2. Le bouclier tourne lentement ; une vague de lumière monte d'anneau en anneau
  const bouclier = objet.getObjectByName('bouclier');
  if (bouclier) bouclier.rotation.y = temps * 0.2;
  const t = temps % DUREE_CYCLE;
  const numeroCycle = Math.floor(temps / DUREE_CYCLE);
  // Le flash quand la cellule malade touche le bouclier (de 1 à 0 en une demi-seconde)
  const choc = t >= T_DISSOLUTION[0] ? Math.max(0, 1 - (t - T_DISSOLUTION[0]) / 0.5) : 0;
  for (let i = 0; i < NOMBRE_ANNEAUX; i++) {
    const anneau = objet.getObjectByName('latitude' + i);
    if (!anneau) continue;
    const vague = Math.max(0, Math.sin(temps * 1.6 - i * 0.7)) ** 3; // une bosse qui passe
    anneau.material.opacity = 0.25 + 0.6 * vague + 0.4 * choc;
  }
  const enveloppe = objet.getObjectByName('enveloppe');
  if (enveloppe) enveloppe.material.emissiveIntensity = 0.15 + 0.5 * choc;

  // 3. Les cellules blanches tournent lentement et flottent
  for (let k = 0; k < NOMBRE_CELLULES; k++) {
    const cellule = objet.getObjectByName('cellule' + k);
    if (!cellule) continue;
    const d = cellule.userData;
    const angle = d.angle + temps * d.vitesse;
    cellule.position.set(
      Math.cos(angle) * d.rayon,
      d.hauteur + 0.015 * Math.sin(temps * 1.3 + d.angle),
      Math.sin(angle) * d.rayon
    );
  }

  // 4. La cellule malade : s'approche, touche le bouclier, se dissout en lumière
  const malade = objet.getObjectByName('malade');
  const eclair = objet.getObjectByName('eclair');
  if (!malade || !eclair) return;
  const approche = entre(t, T_APPROCHE);
  const dissolution = entre(t, T_DISSOLUTION);
  const enDissolution = t >= T_DISSOLUTION[0] && t < T_DISSOLUTION[1];
  // Distance au centre : de DISTANCE_DEPART jusqu'à toucher la surface du bouclier
  const contact = RAYON_BOUCLIER + RAYON_MALADE;
  const lente = approche * approche * (3 - 2 * approche); // démarre et arrive en douceur
  const distance = DISTANCE_DEPART + (contact - DISTANCE_DEPART) * lente;
  directionArrivee(numeroCycle, malade.position).multiplyScalar(distance);
  // Elle apparaît au début, puis rétrécit et s'efface en se dissolvant
  malade.material.opacity = Math.min(1, t / 0.4) * (1 - dissolution);
  malade.scale.setScalar(Math.max(0.01, 1 - dissolution));

  // L'éclair, juste sur la surface du bouclier
  directionArrivee(numeroCycle, eclair.position).multiplyScalar(RAYON_BOUCLIER);
  eclair.material.opacity = 0.8 * choc;
  eclair.scale.setScalar(0.5 + 1.5 * (1 - choc));

  // Les particules : partent du point de contact dans toutes les directions et s'éteignent
  const particule0 = objet.getObjectByName('particule0');
  if (particule0) particule0.material.opacity = enDissolution ? 1 - dissolution : 0;
  for (let k = 0; k < NOMBRE_PARTICULES; k++) {
    const particule = objet.getObjectByName('particule' + k);
    if (!particule) continue;
    // Point de départ = point de contact ; elles s'éloignent jusqu'à 7 cm
    directionArrivee(numeroCycle, particule.position).multiplyScalar(contact);
    particule.position.addScaledVector(particule.userData.direction, 0.07 * dissolution);
  }
}
