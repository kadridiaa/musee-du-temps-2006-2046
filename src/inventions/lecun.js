import * as THREE from 'three';

// Yann LeCun, prix Turing 2019 : les réseaux de neurones convolutifs (comme LeNet).
// Le réseau "lit" un 7 écrit à la main, de gauche à droite :
//   - à gauche : une plaque blanche avec un 7 manuscrit ;
//   - au milieu : 3 couches de "cartes" (de plus en plus petites et nombreuses) ;
//   - à droite : 10 sphères, une par chiffre de 0 à 9. Celle du 7 s'illumine en doré.
// Uniquement des formes de base. De fines tiges posées au sol tiennent chaque élément.

// --- Disposition (en mètres) ---
const HAUTEUR = 0.35;  // hauteur du centre de la plaque et des couches
const X_PLAQUE = -0.41;
const TAILLE_PLAQUE = 0.18;
// Les 3 couches : position x, nombre de cartes, taille d'une carte
const COUCHES = [
  { x: -0.2, nombre: 4, taille: 0.15 },
  { x: 0.02, nombre: 8, taille: 0.1 },
  { x: 0.21, nombre: 12, taille: 0.06 },
];
const ECART_Z = 0.03;   // écart entre deux cartes d'une même couche (en profondeur)
const ECART_X = 0.01;   // décalage en x : les cartes sont en escalier, on les distingue mieux
const X_SORTIE = 0.41;
const ECART_SPHERES = 0.05;
const Y_SPHERE_0 = HAUTEUR + 4.5 * ECART_SPHERES; // la sphère du 0 en haut, celle du 9 en bas
const CHIFFRE_LU = 7;

// --- Animation ---
const DUREE_CYCLE = 4.5;    // secondes pour un cycle complet
const DUREE_TRAJET = 2.6;   // les points de lumière traversent le réseau
const NOMBRE_POINTS = 8;

// Étapes du trajet des points : (x, hauteur du centre, étalement)
const ETAPES = [
  { x: X_PLAQUE, y: HAUTEUR, etalement: 0.07 },
  ...COUCHES.map((c) => ({ x: c.x, y: HAUTEUR, etalement: c.taille * 0.4 })),
  { x: X_SORTIE, y: Y_SPHERE_0 - CHIFFRE_LU * ECART_SPHERES, etalement: 0 },
];

// Petit générateur de hasard "fixe" : donne toujours la même suite de nombres,
// pour que le 7 soit dessiné pareil à chaque fois.
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Dessine un 7 écrit à la main (avec la petite barre, à la française) sur un canvas
function creerTextureSept() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  const hasard = hasardFixe(7);
  ctx.strokeStyle = '#1b2440';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Trace un trait "au stylo" : on avance par petits pas, en tremblant un peu,
  // et l'épaisseur varie comme la pression d'un stylo.
  function trait(points) {
    for (let passage = 0; passage < 2; passage++) {
      for (let i = 0; i < points.length - 1; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[i + 1];
        const pas = 12;
        for (let k = 0; k < pas; k++) {
          const t1 = k / pas;
          const t2 = (k + 1) / pas;
          ctx.lineWidth = 9 + hasard() * 5 - passage * 3;
          ctx.beginPath();
          ctx.moveTo(x1 + (x2 - x1) * t1 + (hasard() - 0.5) * 2.5, y1 + (y2 - y1) * t1 + (hasard() - 0.5) * 2.5);
          ctx.lineTo(x1 + (x2 - x1) * t2 + (hasard() - 0.5) * 2.5, y1 + (y2 - y1) * t2 + (hasard() - 0.5) * 2.5);
          ctx.stroke();
        }
      }
    }
  }

  trait([[62, 70], [120, 62], [190, 58], [182, 78], [150, 130], [122, 190], [108, 214]]); // le 7
  trait([[98, 136], [140, 132], [178, 130]]);                                            // la barre

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Écrit les chiffres 0 à 9 en colonne, en face des sphères
function creerTextureChiffres() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e8e2d0';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) ctx.fillText(String(i), 32, 32 + i * 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Tige fine verticale, du sol (y = 0) jusqu'à la hauteur "haut"
function ajouterTige(parent, x, z, haut, materiau) {
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, haut, 8), materiau);
  tige.position.set(x, haut / 2, z);
  parent.add(tige);
}

export function creerLecun() {
  const groupe = new THREE.Group();
  groupe.name = 'lecun';

  // "contenu" : tout l'objet. On le décale à la fin pour qu'il soit centré et posé au sol.
  const contenu = new THREE.Group();
  contenu.name = 'contenu';
  groupe.add(contenu);

  const metal = new THREE.MeshStandardMaterial({ color: 0x8a9099, metalness: 0.5, roughness: 0.4 });

  // --- À gauche : la plaque blanche avec le 7 ---
  // Une boîte fine : la face avant (+z, numéro 4) porte le dessin, les autres sont blanches.
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8 });
  const dessin = new THREE.MeshStandardMaterial({ map: creerTextureSept(), roughness: 0.8 });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(TAILLE_PLAQUE, TAILLE_PLAQUE, 0.008),
    [blanc, blanc, blanc, blanc, dessin, blanc]
  );
  plaque.position.set(X_PLAQUE, HAUTEUR, 0);
  contenu.add(plaque);
  ajouterTige(contenu, X_PLAQUE, 0, HAUTEUR - TAILLE_PLAQUE / 2, metal);

  // --- Au milieu : les 3 couches de cartes ---
  const geometrieCarte = new THREE.PlaneGeometry(1, 1); // agrandie par scale
  COUCHES.forEach((couche, c) => {
    // Un matériau par couche : la couche s'éclaire quand les points de lumière la traversent
    const materiau = new THREE.MeshStandardMaterial({
      color: 0x7fb2ff,
      emissive: 0x2a5cff,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false, // les cartes transparentes ne se cachent pas entre elles
    });
    for (let i = 0; i < couche.nombre; i++) {
      const carte = new THREE.Mesh(geometrieCarte, materiau);
      carte.name = `carte-${c}-${i}`;
      carte.scale.set(couche.taille, couche.taille, 1);
      const rang = i - (couche.nombre - 1) / 2; // centré autour de z = 0
      carte.position.set(couche.x + rang * ECART_X, HAUTEUR, -rang * ECART_Z);
      contenu.add(carte);
    }
    materiau.name = 'couche' + c; // animer() retrouve le matériau par la première carte
    ajouterTige(contenu, couche.x, 0, HAUTEUR - couche.taille / 2, metal);
  });

  // --- À droite : les 10 sphères des chiffres ---
  const geometrieSphere = new THREE.SphereGeometry(0.017, 20, 14);
  const sphereNormale = new THREE.MeshStandardMaterial({ color: 0x9fb4d6, roughness: 0.4, metalness: 0.2 });
  for (let i = 0; i < 10; i++) {
    let materiau = sphereNormale;
    if (i === CHIFFRE_LU) {
      materiau = new THREE.MeshStandardMaterial({
        color: 0xd4af37, metalness: 0.6, roughness: 0.3,
        emissive: 0xffc23a, emissiveIntensity: 0.1, // changé par animer()
      });
    }
    const sphere = new THREE.Mesh(geometrieSphere, materiau);
    sphere.name = 'sphere' + i;
    sphere.position.set(X_SORTIE, Y_SPHERE_0 - i * ECART_SPHERES, 0);
    contenu.add(sphere);
  }
  // Tige verticale derrière la colonne de sphères
  ajouterTige(contenu, X_SORTIE, -0.025, Y_SPHERE_0 + 0.02, metal);
  // Les chiffres 0 à 9 écrits à droite des sphères
  const chiffres = new THREE.Mesh(
    new THREE.PlaneGeometry(0.03, 10 * ECART_SPHERES),
    new THREE.MeshBasicMaterial({ map: creerTextureChiffres(), transparent: true })
  );
  chiffres.position.set(X_SORTIE + 0.04, Y_SPHERE_0 - 4.5 * ECART_SPHERES, 0);
  contenu.add(chiffres);

  // --- Les points de lumière dorés ---
  const materiauPoint = new THREE.MeshBasicMaterial({ color: 0xffb800, transparent: true, opacity: 0 });
  materiauPoint.name = 'points';
  const geometriePoint = new THREE.SphereGeometry(0.012, 10, 8);
  const hasard = hasardFixe(42);
  for (let k = 0; k < NOMBRE_POINTS; k++) {
    const point = new THREE.Mesh(geometriePoint, materiauPoint);
    point.name = 'point' + k;
    // Place de ce point dans le "nuage" de points (entre -1 et 1 en hauteur et en profondeur)
    point.userData.dy = hasard() * 2 - 1;
    point.userData.dz = hasard() * 2 - 1;
    contenu.add(point);
  }
  placerPoints(contenu, 0);

  // --- Centrer et poser au sol ---
  const boite = new THREE.Box3().setFromObject(contenu);
  const centre = boite.getCenter(new THREE.Vector3());
  contenu.position.set(-centre.x, -boite.min.y, -centre.z);

  return groupe;
}

// Courbe douce de 0 à 1 (démarre et s'arrête en douceur)
function douceur(t) {
  return t * t * (3 - 2 * t);
}

// Place les points de lumière pour un temps du cycle.
// Les points vont d'étape en étape (plaque → couche 1 → 2 → 3 → sphère du 7),
// avec une petite pause à chaque couche. Renvoie l'avancement (0 à 4) sur le trajet.
function placerPoints(contenu, tCycle) {
  const segments = ETAPES.length - 1;
  const avancement = Math.min(tCycle / DUREE_TRAJET, 1) * segments; // de 0 à 4
  const n = Math.min(Math.floor(avancement), segments - 1);         // segment en cours
  const local = avancement - n;
  const s = douceur(Math.min(local / 0.7, 1)); // 70 % du temps en mouvement, 30 % de pause

  const a = ETAPES[n];
  const b = ETAPES[n + 1];
  const x = a.x + (b.x - a.x) * s;
  const y = a.y + (b.y - a.y) * s;
  const etalement = a.etalement + (b.etalement - a.etalement) * s;

  for (let k = 0; k < NOMBRE_POINTS; k++) {
    const point = contenu.getObjectByName('point' + k);
    if (!point) continue;
    point.position.set(x, y + point.userData.dy * etalement, point.userData.dz * etalement);
  }
  return avancement;
}

// Animation : les points de lumière traversent le réseau couche par couche,
// puis la sphère du 7 s'allume en doré ; en boucle.
export function animer(objet, temps) {
  const contenu = objet.getObjectByName('contenu');
  if (!contenu) return;
  const tCycle = temps % DUREE_CYCLE;

  const avancement = placerPoints(contenu, tCycle);

  // Points visibles pendant le trajet, ils s'effacent en arrivant sur la sphère
  const point = contenu.getObjectByName('point0');
  if (point) {
    const enRoute = tCycle < DUREE_TRAJET;
    const fin = Math.max(0, (avancement - 3.6) / 0.4); // de 0 à 1 sur la fin du trajet
    point.material.opacity = enRoute ? 0.95 * (1 - fin) : 0;
  }

  // Chaque couche s'éclaire quand les points sont dessus (étapes 1, 2 et 3)
  for (let c = 0; c < COUCHES.length; c++) {
    const carte = contenu.getObjectByName(`carte-${c}-0`);
    if (!carte) continue;
    const proximite = Math.max(0, 1 - Math.abs(avancement - (c + 1)) * 1.5);
    carte.material.emissiveIntensity = 0.2 + 1.3 * proximite;
    carte.material.opacity = 0.22 + 0.25 * proximite;
  }

  // La sphère du 7 s'allume à l'arrivée, puis s'éteint doucement avant le cycle suivant
  const sept = contenu.getObjectByName('sphere' + CHIFFRE_LU);
  if (sept) {
    const depuisArrivee = tCycle - DUREE_TRAJET;
    const lueur = depuisArrivee < 0 ? 0 : Math.exp(-depuisArrivee * 1.5);
    sept.material.emissiveIntensity = 0.1 + 3 * lueur;
    const taille = 1 + 0.4 * lueur;
    sept.scale.set(taille, taille, taille);
  }
}
