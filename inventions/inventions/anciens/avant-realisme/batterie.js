import * as THREE from 'three';

// La batterie au sodium "1000 km", 2030 : rechargée en 5 minutes, elle a fait tenir les villes
// pendant les pannes de la guerre de l'IA, et annonce la fin de la Fracture.
// Premier objet "plein d'espoir" de la salle 3 : blanc, vert lumineux et argent.
//
// Une grosse pile de verre bleuté, des cristaux de sel qui flottent dedans, une jauge verte
// qui se remplit, et un câble qui apporte l'énergie à une petite maison. Formes de base uniquement.

// --- La pile (en mètres) ---
const X_PILE = -0.15;
const RAYON_PILE = 0.15;
const HAUTEUR_SOCLE = 0.06;     // embout argenté du bas
const HAUTEUR_VERRE = 0.55;     // le corps transparent
const HAUTEUR_CHAPEAU = 0.04;   // embout argenté du haut
const Y_VERRE = HAUTEUR_SOCLE;  // bas du verre
const RAYON_JAUGE = 0.055;
const MARGE_JAUGE = 0.01;       // la jauge s'arrête un peu avant le haut et le bas du verre
const HAUTEUR_JAUGE = HAUTEUR_VERRE - 2 * MARGE_JAUGE;

const NOMBRE_CRISTAUX = 20;

// --- La maison ---
const X_MAISON = 0.3;
const LARGEUR_MAISON = 0.16;
const HAUTEUR_MAISON = 0.12;
const PROFONDEUR_MAISON = 0.14;

// --- Le câble, au sol, du pied de la pile jusqu'à la maison ---
const X_DEBUT_CABLE = X_PILE + RAYON_PILE;
const X_FIN_CABLE = X_MAISON - LARGEUR_MAISON / 2;
const Y_CABLE = 0.01;

// --- Animation (un cycle) ---
const DUREE_CYCLE = 9;
const T_REMPLISSAGE = [0, 5];     // la jauge se remplit en 5 s (clin d'œil aux 5 minutes)
const T_IMPULSION = [5, 5.8];     // l'impulsion court le long du câble
const T_FENETRE = [5.8, 6.1];     // la fenêtre s'allume
const T_VIDAGE = [7, 8.6];        // la jauge redescend
const T_EXTINCTION = [8.4, 8.95]; // la fenêtre s'éteint, juste avant de recommencer

// Petit générateur de hasard "fixe" : les cristaux sont toujours au même endroit
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Dessine l'étiquette : fond blanc, texte vert foncé, petit liseré vert
function creerTextureEtiquette() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f7f2';
  ctx.fillRect(0, 0, 768, 256);
  ctx.fillStyle = '#2fd16a';
  ctx.fillRect(0, 0, 768, 22);   // bandes vertes en haut et en bas
  ctx.fillRect(0, 234, 768, 22);
  ctx.fillStyle = '#0f5a2c';
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Na · 1000 km · 5 min', 384, 132, 720);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerBatterie() {
  const groupe = new THREE.Group();
  groupe.name = 'batterie';

  // "contenu" : tout l'objet, décalé à la fin pour être centré et posé au sol
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  // Argent clair : peu "métallique", sinon il reflète le musée sombre et paraît gris foncé
  const argent = new THREE.MeshStandardMaterial({ color: 0xeef1f4, metalness: 0.35, roughness: 0.3 });

  // --- La pile : un groupe centré sur l'axe de la pile ---
  const pile = new THREE.Group();
  pile.position.x = X_PILE;
  contenu.add(pile);

  // Embout du bas
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_PILE + 0.005, RAYON_PILE + 0.005, HAUTEUR_SOCLE, 48), argent);
  socle.position.y = HAUTEUR_SOCLE / 2;
  pile.add(socle);

  // Le corps en verre bleuté, transparent
  const verre = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_PILE, RAYON_PILE, HAUTEUR_VERRE, 48, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xd6ecff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false, // on voit bien ce qu'il y a à l'intérieur
    })
  );
  verre.position.y = Y_VERRE + HAUTEUR_VERRE / 2;
  pile.add(verre);

  // Embout du haut, et la borne "+"
  const chapeau = new THREE.Mesh(new THREE.CylinderGeometry(RAYON_PILE + 0.005, RAYON_PILE + 0.005, HAUTEUR_CHAPEAU, 48), argent);
  chapeau.position.y = Y_VERRE + HAUTEUR_VERRE + HAUTEUR_CHAPEAU / 2;
  pile.add(chapeau);
  const borne = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 32), argent);
  borne.position.y = Y_VERRE + HAUTEUR_VERRE + HAUTEUR_CHAPEAU + 0.02;
  pile.add(borne);
  // Le signe "+" gravé en vert sur la borne : deux petites barres croisées
  const vertVif = new THREE.MeshStandardMaterial({ color: 0x2fd16a, emissive: 0x2fd16a, emissiveIntensity: 1 });
  for (const angle of [0, Math.PI / 2]) {
    const barre = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.004, 0.012), vertVif);
    barre.position.y = borne.position.y + 0.021;
    barre.rotation.y = angle;
    pile.add(barre);
  }

  // Le tube de la jauge : un cylindre fin et pâle (montre jusqu'où la jauge peut monter)
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_JAUGE + 0.004, RAYON_JAUGE + 0.004, HAUTEUR_JAUGE, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })
  );
  tube.position.y = Y_VERRE + MARGE_JAUGE + HAUTEUR_JAUGE / 2;
  pile.add(tube);

  // La jauge verte : sa géométrie part de y = 0 et monte de 1 m ; animer() règle sa hauteur (scale.y)
  const geometrieJauge = new THREE.CylinderGeometry(RAYON_JAUGE, RAYON_JAUGE, 1, 32);
  geometrieJauge.translate(0, 0.5, 0);
  const jauge = new THREE.Mesh(
    geometrieJauge,
    new THREE.MeshStandardMaterial({
      color: 0x3dff7a, emissive: 0x22ff66, emissiveIntensity: 1, transparent: true, opacity: 0.85,
    })
  );
  jauge.name = 'jauge';
  jauge.position.y = Y_VERRE + MARGE_JAUGE;
  pile.add(jauge);

  // Les cristaux de sel : petites boîtes et octaèdres blancs, autour de la jauge.
  // Un octaèdre = une sphère avec seulement 4 tranches et 2 étages !
  const geometrieCube = new THREE.BoxGeometry(1, 1, 1);
  const geometrieOctaedre = new THREE.SphereGeometry(0.7, 4, 2);
  const sel = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xe8fff0, emissiveIntensity: 0.5, roughness: 0.3, flatShading: true,
  });
  sel.name = 'sel';
  const hasard = hasardFixe(2030);
  for (let k = 0; k < NOMBRE_CRISTAUX; k++) {
    const cristal = new THREE.Mesh(k % 2 === 0 ? geometrieCube : geometrieOctaedre, sel);
    cristal.name = 'cristal' + k;
    const angle = (k / NOMBRE_CRISTAUX) * Math.PI * 2 * 3 + hasard();   // en spirale autour de la jauge
    const rayon = RAYON_JAUGE + 0.03 + hasard() * 0.04;
    const y = Y_VERRE + 0.05 + (k / (NOMBRE_CRISTAUX - 1)) * (HAUTEUR_VERRE - 0.1);
    cristal.position.set(Math.cos(angle) * rayon, y, Math.sin(angle) * rayon);
    cristal.scale.setScalar(0.016 + hasard() * 0.012);
    cristal.rotation.set(hasard() * 3, hasard() * 3, 0);
    cristal.userData = { y, phase: hasard() * Math.PI * 2, vitesse: 0.3 + hasard() * 0.5 };
    pile.add(cristal);
  }

  // L'étiquette, collée sur le côté avant : un morceau de cylindre un peu plus grand que le verre
  const texture = creerTextureEtiquette();
  const arc = 1.7; // en radians : l'étiquette fait environ un quart du tour
  const etiquette = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_PILE + 0.002, RAYON_PILE + 0.002, 0.085, 48, 1, true, -arc / 2, arc),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 })
  );
  etiquette.position.y = Y_VERRE + 0.08;
  pile.add(etiquette);

  // --- Le câble lumineux, au sol, jusqu'à la maison ---
  const longueurCable = X_FIN_CABLE - X_DEBUT_CABLE;
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, longueurCable, 12),
    new THREE.MeshStandardMaterial({ color: 0x9fe8b8, emissive: 0x2fd16a, emissiveIntensity: 0.5, roughness: 0.4 })
  );
  cable.name = 'cable';
  cable.rotation.z = Math.PI / 2; // couché le long de l'axe x
  cable.position.set((X_DEBUT_CABLE + X_FIN_CABLE) / 2, Y_CABLE, 0);
  contenu.add(cable);

  // L'impulsion : une petite boule très lumineuse qui court le long du câble
  const impulsion = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xc8ffd8, transparent: true, opacity: 0 })
  );
  impulsion.name = 'impulsion';
  impulsion.position.set(X_DEBUT_CABLE, Y_CABLE + 0.006, 0);
  contenu.add(impulsion);

  // --- La petite maison : boîte blanche, toit en prisme argenté ---
  const maison = new THREE.Group();
  maison.position.x = X_MAISON;
  contenu.add(maison);
  const murs = new THREE.Mesh(
    new THREE.BoxGeometry(LARGEUR_MAISON, HAUTEUR_MAISON, PROFONDEUR_MAISON),
    new THREE.MeshStandardMaterial({ color: 0xf2f4f0, roughness: 0.7 })
  );
  murs.position.y = HAUTEUR_MAISON / 2;
  maison.add(murs);

  // Le toit : un cylindre à 3 côtés = un prisme triangulaire, couché le long de z, pointe en haut
  const rayonToit = 0.095;
  const toit = new THREE.Mesh(new THREE.CylinderGeometry(rayonToit, rayonToit, PROFONDEUR_MAISON + 0.02, 3), argent);
  toit.rotation.x = -Math.PI / 2;                  // l'arête pointe vers le haut
  toit.position.y = HAUTEUR_MAISON + rayonToit / 2; // le bas du triangle repose sur les murs
  maison.add(toit);

  // La porte et la fenêtre (sur l'avant)
  const porte = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.06, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x8fa3b0, roughness: 0.6 })
  );
  porte.position.set(-0.04, 0.03, PROFONDEUR_MAISON / 2 + 0.002);
  maison.add(porte);
  const fenetre = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.04, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x3a4048, emissive: 0xfff1b8, emissiveIntensity: 0 })
  );
  fenetre.name = 'fenetre';
  fenetre.position.set(0.035, 0.07, PROFONDEUR_MAISON / 2 + 0.002);
  maison.add(fenetre);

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

// Animation : la jauge se remplit en 5 s, une impulsion court jusqu'à la maison,
// la fenêtre s'allume, puis la jauge redescend ; les cristaux tournent lentement.
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;

  // 1. La jauge : monte, reste pleine, redescend (adoucie au début et à la fin)
  const montee = entre(t, T_REMPLISSAGE);
  const descente = entre(t, T_VIDAGE);
  const niveau = montee * (1 - descente * descente * (3 - 2 * descente));
  const jauge = objet.getObjectByName('jauge');
  if (jauge) {
    jauge.scale.y = Math.max(0.001, niveau * HAUTEUR_JAUGE); // jamais 0 (taille nulle interdite)
    // Elle brille un peu plus quand elle est pleine
    jauge.material.emissiveIntensity = 0.8 + 0.8 * niveau + (niveau >= 1 ? 0.3 * Math.sin(temps * 6) : 0);
  }

  // 2. L'impulsion le long du câble, et le câble qui s'illumine sur son passage
  const avance = entre(t, T_IMPULSION);
  const enCourse = t >= T_IMPULSION[0] && t < T_IMPULSION[1];
  const impulsion = objet.getObjectByName('impulsion');
  if (impulsion) {
    impulsion.position.x = X_DEBUT_CABLE + avance * (X_FIN_CABLE - X_DEBUT_CABLE);
    impulsion.material.opacity = enCourse ? 1 : 0;
  }
  const cable = objet.getObjectByName('cable');
  if (cable) cable.material.emissiveIntensity = enCourse ? 1.6 : 0.4 + 0.2 * niveau;

  // 3. La fenêtre de la maison : s'allume à l'arrivée de l'impulsion, s'éteint à la fin du cycle
  const fenetre = objet.getObjectByName('fenetre');
  if (fenetre) {
    const lumiere = entre(t, T_FENETRE) * (1 - entre(t, T_EXTINCTION));
    fenetre.material.emissiveIntensity = 2 * lumiere;
  }

  // 4. Les cristaux : tournent lentement, flottent un peu, et brillent doucement
  for (let k = 0; k < NOMBRE_CRISTAUX; k++) {
    const cristal = objet.getObjectByName('cristal' + k);
    if (!cristal) continue;
    const d = cristal.userData;
    cristal.rotation.y = d.phase + temps * d.vitesse;
    cristal.rotation.z = d.phase * 0.5 + temps * d.vitesse * 0.6;
    cristal.position.y = d.y + 0.008 * Math.sin(temps * 1.2 + d.phase);
    if (k === 0) cristal.material.emissiveIntensity = 0.4 + 0.25 * Math.sin(temps * 1.5) + 0.4 * niveau;
  }
}
