import * as THREE from 'three';

// La première centrale à fusion reliée au réseau, 2041 : la première centrale française
// qui produit de l'électricité grâce à la fusion nucléaire, la même réaction que dans le Soleil.
//
// Présentée comme une maquette de musée sur un socle en bois : un tokamak (anneau en acier
// entouré de bobines en cuivre), ouvert sur le devant pour montrer le plasma rose-violet,
// un pylône électrique miniature relié par un câble, et une plaque en laiton gravée.
// Matériaux sobres (acier, cuivre, laiton, verre) : le plasma est la seule touche lumineuse.
// Uniquement des formes de base.
//
// Le socle fait partie de la maquette (c'est elle qui est exposée) : exception voulue à la
// règle "pas de socle".

// --- Le socle (en mètres) ---
const LARGEUR_SOCLE = 0.9;
const PROFONDEUR_SOCLE = 0.64;
const HAUTEUR_SOCLE = 0.03;

// --- Le tokamak ---
const X_TOKAMAK = -0.14;
const GRAND_RAYON = 0.19;        // rayon de l'anneau (du centre au milieu du tube)
const RAYON_TUBE = 0.065;        // épaisseur du tube
const Y_TOKAMAK = HAUTEUR_SOCLE + 0.035 + RAYON_TUBE; // posé sur de petits pieds
const OUVERTURE = 0.9;           // largeur de la découpe sur le devant (radians)
const NOMBRE_BOBINES = 12;
const NOMBRE_ECLATS = 6;         // les zones plus brillantes qui tournent dans le plasma

// --- Le pylône ---
const X_PYLONE = 0.33;
const HAUTEUR_PYLONE = 0.36;
const Y_BRAS = 0.3;              // hauteur du bras qui porte le câble

// --- Le câble ---
const SEGMENTS_CABLE = 14;
const AFFAISSEMENT = 0.035;      // le câble pend un peu au milieu

// --- Animation ---
const DUREE_IMPULSION = 3;       // une impulsion toutes les 3 s
const T_TRAJET = [0.3, 1.6];     // elle parcourt le câble pendant ce moment

// Point du câble à l'avancement u (0 = tokamak, 1 = pylône), écrit dans "cible"
// (pas de new : appelée aussi par animer)
const DEPART_CABLE = { x: X_TOKAMAK + GRAND_RAYON + RAYON_TUBE + 0.03, y: Y_TOKAMAK + 0.01, z: 0.04 };
const ARRIVEE_CABLE = { x: X_PYLONE - 0.09, y: HAUTEUR_SOCLE + Y_BRAS - 0.022, z: 0 };
function pointCable(u, cible) {
  return cible.set(
    DEPART_CABLE.x + (ARRIVEE_CABLE.x - DEPART_CABLE.x) * u,
    DEPART_CABLE.y + (ARRIVEE_CABLE.y - DEPART_CABLE.y) * u - AFFAISSEMENT * Math.sin(Math.PI * u),
    DEPART_CABLE.z + (ARRIVEE_CABLE.z - DEPART_CABLE.z) * u
  );
}

// Ajoute un cylindre fin entre deux points A et B
function ajouterBarre(parent, a, b, rayon, materiau) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, direction.length(), 8), materiau);
  barre.position.copy(a).add(b).multiplyScalar(0.5);
  barre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(barre);
}

// Dessine la plaque gravée : laiton brossé et lettres sombres en creux
function creerTexturePlaque() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const fond = ctx.createLinearGradient(0, 0, 512, 128);
  fond.addColorStop(0, '#c9a659');
  fond.addColorStop(0.5, '#e3c57d');
  fond.addColorStop(1, '#b8954a');
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, 512, 128);
  // Des fines rayures horizontales : l'aspect "brossé"
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 0; y < 128; y += 3) ctx.fillRect(0, y, 512, 1);
  // Un filet gravé tout autour
  ctx.strokeStyle = '#6e5320';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 108);
  // Le texte gravé : une ombre claire décalée d'un pixel donne l'effet "en creux"
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 240, 200, 0.6)';
  ctx.fillText('FUSION · 2041', 257, 67, 420);
  ctx.fillStyle = '#4a3612';
  ctx.fillText('FUSION · 2041', 256, 66, 420);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerFusion() {
  const groupe = new THREE.Group();
  groupe.name = 'fusion';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // --- Matériaux sobres ---
  const noyer = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.6 });
  const acierBrosse = new THREE.MeshStandardMaterial({
    color: 0xd3d7dc, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide, // on voit l'intérieur par la découpe
  });
  const acierSombre = new THREE.MeshStandardMaterial({ color: 0x7d838a, metalness: 0.6, roughness: 0.4 });
  const cuivre = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.55, roughness: 0.35 });
  const acierGalva = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.5, roughness: 0.45 });
  const verre = new THREE.MeshStandardMaterial({ color: 0x9fc7c2, roughness: 0.1, transparent: true, opacity: 0.8 });

  // --- Le socle de la maquette ---
  const socle = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_SOCLE, HAUTEUR_SOCLE, PROFONDEUR_SOCLE), noyer);
  socle.position.y = HAUTEUR_SOCLE / 2;
  contenu.add(socle);

  // --- Le tokamak ---
  const tokamak = new THREE.Group();
  tokamak.position.set(X_TOKAMAK, Y_TOKAMAK, 0);
  contenu.add(tokamak);

  // 4 petits pieds en acier sous l'anneau
  for (let k = 0; k < 4; k++) {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.04, 16), acierSombre);
    pied.position.set(Math.cos(angle) * GRAND_RAYON, -RAYON_TUBE - 0.015, Math.sin(angle) * GRAND_RAYON);
    tokamak.add(pied);
  }

  // L'anneau en acier, avec une découpe sur le devant pour voir le plasma.
  // Un tore partiel (arc) est dessiné dans le plan XY ; on le couche à plat (rotation x),
  // et on le tourne sur lui-même (rotation z) pour que la découpe soit face au visiteur (+z).
  const anneau = new THREE.Mesh(
    new THREE.TorusGeometry(GRAND_RAYON, RAYON_TUBE, 32, 96, Math.PI * 2 - OUVERTURE),
    acierBrosse
  );
  anneau.rotation.x = -Math.PI / 2;
  anneau.rotation.z = -Math.PI / 2 + OUVERTURE / 2;
  tokamak.add(anneau);

  // Le solénoïde central : une colonne en acier au milieu de l'anneau
  const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2 * RAYON_TUBE + 0.04, 32), acierSombre);
  tokamak.add(colonne);
  const chapeau = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.012, 32), cuivre);
  chapeau.position.y = RAYON_TUBE + 0.026;
  tokamak.add(chapeau);

  // Les bobines magnétiques : des anneaux de cuivre verticaux qui entourent le tube,
  // régulièrement espacés comme les rayons d'une roue (sauf devant la découpe)
  for (let k = 0; k < NOMBRE_BOBINES; k++) {
    const phi = (k / NOMBRE_BOBINES) * Math.PI * 2;
    // Écart d'angle avec le devant (+z, angle π/2) : on saute les bobines dans la découpe
    const ecart = Math.abs(Math.atan2(Math.sin(phi - Math.PI / 2), Math.cos(phi - Math.PI / 2)));
    if (ecart < OUVERTURE / 2 + 0.05) continue;
    const bobine = new THREE.Mesh(new THREE.TorusGeometry(RAYON_TUBE + 0.012, 0.0075, 12, 40), cuivre);
    bobine.position.set(Math.cos(phi) * GRAND_RAYON, 0, Math.sin(phi) * GRAND_RAYON);
    bobine.rotation.y = -phi; // l'anneau entoure le tube (son axe suit le tour du tokamak)
    tokamak.add(bobine);
    // Un fin rayon d'acier relie chaque bobine à la colonne centrale (comme une roue)
    ajouterBarre(
      tokamak,
      new THREE.Vector3(Math.cos(phi) * 0.05, RAYON_TUBE + 0.02, Math.sin(phi) * 0.05),
      new THREE.Vector3(Math.cos(phi) * (GRAND_RAYON - RAYON_TUBE - 0.016), RAYON_TUBE + 0.02, Math.sin(phi) * (GRAND_RAYON - RAYON_TUBE - 0.016)),
      0.004,
      acierSombre
    );
  }

  // --- Le plasma : un tore fin rose-violet à l'intérieur (seule lumière de l'objet) ---
  const plasma = new THREE.Mesh(
    new THREE.TorusGeometry(GRAND_RAYON, 0.02, 20, 96),
    new THREE.MeshStandardMaterial({ color: 0xd9a8f0, emissive: 0xb45ce6, emissiveIntensity: 1 })
  );
  plasma.name = 'plasma';
  plasma.rotation.x = -Math.PI / 2;
  tokamak.add(plasma);
  // Des zones plus brillantes qui font le tour : on voit le plasma tourner par la découpe.
  // (Le tore lui-même ne tourne pas : un anneau qui tourne sur lui-même a toujours le même aspect.)
  const geometrieEclat = new THREE.SphereGeometry(0.024, 16, 12);
  for (let k = 0; k < NOMBRE_ECLATS; k++) {
    const eclat = new THREE.Mesh(
      geometrieEclat,
      new THREE.MeshBasicMaterial({
        color: 0xffc4f4, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    eclat.name = 'eclat' + k;
    eclat.scale.set(1, 0.8, 1);
    tokamak.add(eclat);
  }

  // Le boîtier de sortie, sur le côté droit du tokamak, d'où part le câble
  const boitier = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.05), acierSombre);
  boitier.position.set(DEPART_CABLE.x - X_TOKAMAK - 0.012, DEPART_CABLE.y - Y_TOKAMAK - 0.01, DEPART_CABLE.z);
  tokamak.add(boitier);

  // --- Le pylône électrique miniature (treillis de fins cylindres) ---
  const pylone = new THREE.Group();
  pylone.position.set(X_PYLONE, HAUTEUR_SOCLE, 0);
  contenu.add(pylone);
  // Position d'un pied à la hauteur y : il se resserre en montant
  const coins = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const pointPied = (coin, y) => {
    const demi = 0.05 + (0.014 - 0.05) * (y / HAUTEUR_PYLONE);
    return new THREE.Vector3(coin[0] * demi, y, coin[1] * demi);
  };
  // Les 4 pieds
  for (const coin of coins) ajouterBarre(pylone, pointPied(coin, 0), pointPied(coin, HAUTEUR_PYLONE), 0.0028, acierGalva);
  // Les étages : un carré horizontal et une diagonale sur chaque face
  const niveaux = [0, 0.09, 0.18, 0.27, HAUTEUR_PYLONE];
  for (let n = 0; n < niveaux.length - 1; n++) {
    const y1 = niveaux[n];
    const y2 = niveaux[n + 1];
    for (let c = 0; c < 4; c++) {
      const a = coins[c];
      const b = coins[(c + 1) % 4];
      if (n > 0) ajouterBarre(pylone, pointPied(a, y1), pointPied(b, y1), 0.0018, acierGalva);
      ajouterBarre(pylone, pointPied(a, y1), pointPied(b, y2), 0.0016, acierGalva); // diagonale
    }
  }
  // Les bras qui portent les câbles, avec des isolateurs en verre qui pendent
  for (const [yBras, demiLongueur] of [[Y_BRAS, 0.09], [HAUTEUR_PYLONE - 0.01, 0.065]]) {
    ajouterBarre(pylone, new THREE.Vector3(-demiLongueur, yBras, 0), new THREE.Vector3(demiLongueur, yBras, 0), 0.003, acierGalva);
    for (const sens of [-1, 1]) {
      const isolateur = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 12), verre);
      isolateur.position.set(sens * demiLongueur, yBras - 0.011, 0);
      pylone.add(isolateur);
    }
  }
  // La pointe du pylône
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.03, 4), acierGalva);
  pointe.position.y = HAUTEUR_PYLONE + 0.015;
  pointe.rotation.y = Math.PI / 4;
  pylone.add(pointe);

  // --- Le câble : des petits morceaux droits qui suivent la courbe (il pend un peu) ---
  const gaine = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6 });
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i < SEGMENTS_CABLE; i++) {
    pointCable(i / SEGMENTS_CABLE, a);
    pointCable((i + 1) / SEGMENTS_CABLE, b);
    ajouterBarre(contenu, a.clone(), b.clone(), 0.0035, gaine);
  }
  // L'impulsion : une petite lueur chaude qui suit le câble
  const impulsion = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: 0 })
  );
  impulsion.name = 'impulsion';
  contenu.add(impulsion);

  // --- La plaque gravée, au pied, légèrement inclinée vers le visiteur ---
  const texturePlaque = creerTexturePlaque();
  const laiton = new THREE.MeshStandardMaterial({ color: 0xc9a659, metalness: 0.5, roughness: 0.35 });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.05, 0.006),
    [laiton, laiton, laiton, laiton, new THREE.MeshStandardMaterial({ map: texturePlaque, metalness: 0.4, roughness: 0.35 }), laiton]
  );
  plaque.position.set(0.1, HAUTEUR_SOCLE + 0.02, PROFONDEUR_SOCLE / 2 - 0.05);
  plaque.rotation.x = -0.6; // inclinée comme un pupitre
  contenu.add(plaque);
  // Ses deux petits supports, cachés derrière la plaque
  for (const sens of [-1, 1]) {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.02), laiton);
    support.position.set(0.1 + sens * 0.08, HAUTEUR_SOCLE + 0.015, PROFONDEUR_SOCLE / 2 - 0.068);
    contenu.add(support);
  }

  animer(groupe, 0); // met tout en place pour le départ

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Animation : le plasma scintille et tourne lentement ; une impulsion part régulièrement
// du tokamak et suit le câble jusqu'au pylône.
export function animer(objet, temps) {
  // 1. Le plasma scintille doucement (deux rythmes mélangés)
  const plasma = objet.getObjectByName('plasma');
  if (plasma) plasma.material.emissiveIntensity = 1 + 0.2 * Math.sin(temps * 3.1) + 0.12 * Math.sin(temps * 7.3);

  // Les zones brillantes font le tour de l'anneau, lentement
  for (let k = 0; k < NOMBRE_ECLATS; k++) {
    const eclat = objet.getObjectByName('eclat' + k);
    if (!eclat) continue;
    const angle = temps * 0.6 + (k / NOMBRE_ECLATS) * Math.PI * 2;
    eclat.position.set(Math.cos(angle) * GRAND_RAYON, 0, Math.sin(angle) * GRAND_RAYON);
    eclat.material.opacity = 0.25 + 0.15 * Math.sin(temps * 4 + k * 1.7);
  }

  // 2. L'impulsion : apparaît au boîtier, suit le câble, s'efface en arrivant au pylône
  const impulsion = objet.getObjectByName('impulsion');
  if (impulsion) {
    const t = temps % DUREE_IMPULSION;
    const u = Math.min(Math.max((t - T_TRAJET[0]) / (T_TRAJET[1] - T_TRAJET[0]), 0), 1);
    pointCable(u, impulsion.position);
    const enRoute = t >= T_TRAJET[0] && t < T_TRAJET[1];
    impulsion.material.opacity = enRoute ? Math.min(1, u * 6, (1 - u) * 6) : 0;
  }
}
