import * as THREE from 'three';

// Découverte du boson de Higgs au CERN, 2012.
// Un détecteur de particules stylisé, vu de face : anneaux concentriques, aimants en rayons,
// et un point de collision au centre. Toutes les 4 secondes, deux particules se percutent
// au centre et une gerbe de traits lumineux jaillit. Uniquement des formes de base.

// --- Dimensions (en mètres) ---
const RAYON_EXTERIEUR = 0.44;
const EPAISSEUR_EXTERIEURE = 0.02;
const Y_CENTRE = RAYON_EXTERIEUR + EPAISSEUR_EXTERIEURE; // le bas du grand anneau touche le sol

// Les anneaux : [rayon, épaisseur, couleur]
const ANNEAUX = [
  [0.06, 0.008, 0x9aa3ad],
  [0.12, 0.012, 0x2f6fd6],
  [0.2, 0.01, 0x9aa3ad],
  [0.28, 0.016, 0x2f6fd6],
  [0.36, 0.012, 0x9aa3ad],
  [RAYON_EXTERIEUR, EPAISSEUR_EXTERIEURE, 0x2f6fd6],
];
const NOMBRE_AIMANTS = 12;

// --- Animation ---
const DUREE_CYCLE = 4;
const T_COLLISION = 1.0;      // les particules arrivent au centre à cet instant
const DEPART_PARTICULES = 0.46; // elles partent de x = ±0,46
const DUREE_POUSSEE = 0.5;    // les traits s'allongent
const DUREE_EFFACEMENT = 1.0; // puis s'effacent
const NOMBRE_TRAITS = 28;

// Petit générateur de hasard "fixe" : la gerbe a toujours la même forme
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function creerHiggs() {
  const groupe = new THREE.Group();
  groupe.name = 'higgs';

  // "detecteur" : tout est rangé autour du centre du détecteur
  const detecteur = new THREE.Group();
  detecteur.name = 'detecteur';
  detecteur.position.y = Y_CENTRE;
  groupe.add(detecteur);

  // --- Les anneaux concentriques (tores, face au visiteur) ---
  for (const [rayon, epaisseur, couleur] of ANNEAUX) {
    const anneau = new THREE.Mesh(
      new THREE.TorusGeometry(rayon, epaisseur, 12, 96),
      new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.5, roughness: 0.35 })
    );
    detecteur.add(anneau);
  }

  // --- Les aimants : boîtes fines en rayons, entre deux anneaux ---
  const materiauAimant = new THREE.MeshStandardMaterial({ color: 0xa23a48, metalness: 0.4, roughness: 0.4 });
  const geometrieAimant = new THREE.BoxGeometry(0.06, 0.022, 0.04);
  for (let i = 0; i < NOMBRE_AIMANTS; i++) {
    const angle = (i / NOMBRE_AIMANTS) * Math.PI * 2;
    for (const rayon of [0.24, 0.4]) {
      const aimant = new THREE.Mesh(geometrieAimant, materiauAimant);
      aimant.position.set(Math.cos(angle) * rayon, Math.sin(angle) * rayon, 0);
      aimant.rotation.z = angle; // la longueur de la boîte pointe vers le centre
      detecteur.add(aimant);
    }
  }

  // --- Le tube où circulent les particules (de gauche à droite) ---
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 2 * DEPART_PARTICULES, 12),
    new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.6, roughness: 0.3 })
  );
  tube.rotation.z = Math.PI / 2; // couché le long de l'axe x
  detecteur.add(tube);

  // --- Le point de collision, au centre ---
  const collision = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 1 })
  );
  collision.name = 'collision';
  detecteur.add(collision);

  // --- Les deux particules qui arrivent de chaque côté ---
  const materiauParticule = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 1 });
  for (const nom of ['particule-gauche', 'particule-droite']) {
    const particule = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), materiauParticule);
    particule.name = nom;
    detecteur.add(particule);
  }

  // --- La gerbe : des traits lumineux jaunes, orange et verts ---
  // Un matériau par couleur (ils s'effacent tous ensemble)
  const couleurs = [0xffe14d, 0xff9f1c, 0x7ee36b];
  const materiauxTraits = couleurs.map((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false });
    m.name = 'trait-couleur' + i;
    return m;
  });
  const geometrieTrait = new THREE.CylinderGeometry(0.004, 0.004, 1, 6);
  geometrieTrait.translate(0, 0.5, 0); // le trait part de son origine et s'étend vers le haut (+y)
  const hasard = hasardFixe(2012);
  const haut = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < NOMBRE_TRAITS; k++) {
    // Direction au hasard, surtout dans le plan du détecteur (pour bien se voir de face)
    const angle = hasard() * Math.PI * 2;
    const direction = new THREE.Vector3(Math.cos(angle), Math.sin(angle), (hasard() - 0.5) * 0.8).normalize();
    const trait = new THREE.Mesh(geometrieTrait, materiauxTraits[k % 3]);
    trait.name = 'trait' + k;
    trait.quaternion.setFromUnitVectors(haut, direction); // le trait pointe dans sa direction
    trait.userData.longueur = 0.2 + hasard() * 0.2;        // entre 20 et 40 cm
    detecteur.add(trait);
  }

  animer(groupe, 0); // met tout en place pour le départ
  return groupe;
}

// Animation : deux particules arrivent, se percutent au centre, une gerbe jaillit puis s'efface
export function animer(objet, temps) {
  const t = temps % DUREE_CYCLE;
  const apres = t - T_COLLISION; // temps depuis la collision (négatif avant)

  // 1. Les particules : de x = ±0,46 jusqu'au centre, puis elles disparaissent
  const avance = Math.min(t / T_COLLISION, 1);
  const x = DEPART_PARTICULES * (1 - avance * avance); // accélèrent en approchant
  const gauche = objet.getObjectByName('particule-gauche');
  const droite = objet.getObjectByName('particule-droite');
  if (gauche && droite) {
    gauche.position.x = -x;
    droite.position.x = x;
    gauche.material.opacity = apres < 0 ? 1 : 0;
  }

  // 2. Le point de collision : un flash au moment du choc
  const collision = objet.getObjectByName('collision');
  if (collision) {
    const flash = apres >= 0 ? Math.exp(-apres * 4) : 0;
    collision.material.emissiveIntensity = 1 + 6 * flash;
    const taille = 1 + 2 * flash;
    collision.scale.set(taille, taille, taille);
  }

  // 3. La gerbe : les traits s'allongent vite, puis s'effacent
  const pousse = apres < 0 ? 0 : Math.min(apres / DUREE_POUSSEE, 1);
  const efface = apres < DUREE_POUSSEE ? 0 : Math.min((apres - DUREE_POUSSEE) / DUREE_EFFACEMENT, 1);
  const opacite = apres < 0 ? 0 : 1 - efface;
  for (let k = 0; k < NOMBRE_TRAITS; k++) {
    const trait = objet.getObjectByName('trait' + k);
    if (!trait) continue;
    // Un trait de longueur 0 est invisible : on garde un minimum pour éviter un "scale" nul
    trait.scale.y = Math.max(0.001, trait.userData.longueur * (1 - (1 - pousse) ** 3));
  }
  for (let i = 0; i < 3; i++) {
    const trait = objet.getObjectByName('trait' + i); // trait0, trait1, trait2 : un par couleur
    if (trait) trait.material.opacity = opacite;
  }
}
