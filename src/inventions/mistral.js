import * as THREE from 'three';

// Création de Mistral AI, 2023 : une start-up française d'intelligence artificielle.
// Une puce d'IA qui flotte, entourée de rubans de vent (le mistral) aux couleurs chaudes,
// sur une petite base bleue avec un liseré bleu-blanc-rouge. Uniquement des formes de base,
// sans reproduire le logo de l'entreprise.

// --- Dimensions (en mètres) ---
const RAYON_BASE = 0.28;
const HAUTEUR_BASE = 0.03;
const COTE_PUCE = 0.22;
const EPAISSEUR_PUCE = 0.04;
const Y_PUCE = 0.42;          // hauteur du centre de la puce

// Les rubans de vent : rayon, hauteur, largeur, inclinaison, longueur de chaque arc,
// couleur et vitesse de rotation (en radians par seconde).
// Chaque ruban est fait de deux arcs face à face (deux "bourrasques") : l'objet reste
// ainsi équilibré, centré sur son axe, quel que soit l'angle.
const RUBANS = [
  { rayon: 0.23, y: 0.3, largeur: 0.03, inclinaison: 0.2, arc: 0.7 * Math.PI, couleur: 0xffd23f, vitesse: 0.9 },
  { rayon: 0.27, y: 0.45, largeur: 0.035, inclinaison: -0.25, arc: 0.6 * Math.PI, couleur: 0xff8c1a, vitesse: 0.6 },
  { rayon: 0.31, y: 0.6, largeur: 0.03, inclinaison: 0.15, arc: 0.65 * Math.PI, couleur: 0xe63946, vitesse: 0.4 },
];
const PARTICULES_PAR_RUBAN = 6;

// Petit générateur de hasard "fixe" : le circuit est dessiné pareil à chaque fois
function hasardFixe(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Dessine le dessus de la puce : fond noir, pistes dorées "façon circuit imprimé"
function creerTextureCircuit() {
  const taille = 512;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0b0d';
  ctx.fillRect(0, 0, taille, taille);

  const hasard = hasardFixe(2023);
  ctx.strokeStyle = '#d4a93a';
  ctx.fillStyle = '#d4a93a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  // Le "cœur" de la puce : un carré au centre
  const centre = taille / 2;
  const demiCoeur = 70;
  ctx.strokeRect(centre - demiCoeur, centre - demiCoeur, 2 * demiCoeur, 2 * demiCoeur);
  ctx.strokeRect(centre - demiCoeur + 14, centre - demiCoeur + 14, 2 * demiCoeur - 28, 2 * demiCoeur - 28);

  // Des pistes qui partent du cœur vers les 4 bords, en angles droits, avec une pastille au bout
  for (let cote = 0; cote < 4; cote++) {
    for (let k = 0; k < 7; k++) {
      const decalage = -60 + k * 20;  // position le long du bord du cœur
      // On dessine pour le côté "droit", puis on tourne le dessin pour les 3 autres côtés
      ctx.save();
      ctx.translate(centre, centre);
      ctx.rotate((cote * Math.PI) / 2);
      const coude = demiCoeur + 25 + hasard() * 90;   // où la piste tourne
      const decale = (hasard() - 0.5) * 60;           // de combien elle se décale
      ctx.beginPath();
      ctx.moveTo(demiCoeur, decalage);
      ctx.lineTo(coude, decalage);
      ctx.lineTo(coude + 20, decalage + decale);
      ctx.lineTo(centre - 18, decalage + decale);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(coude + 20, decalage + decale, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function creerMistral() {
  const groupe = new THREE.Group();
  groupe.name = 'mistral';

  // --- La base ronde bleue, avec un fin liseré bleu-blanc-rouge sur le bord ---
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(RAYON_BASE, RAYON_BASE, HAUTEUR_BASE, 64),
    new THREE.MeshStandardMaterial({ color: 0x1d3f8f, metalness: 0.3, roughness: 0.4 })
  );
  base.position.y = HAUTEUR_BASE / 2;
  groupe.add(base);

  // Le liseré : une fine bande tout autour du bord, bleu, blanc, rouge, répétés deux fois
  // (on voit ainsi les trois couleurs de n'importe quel côté).
  // Chaque morceau est une portion de cylindre ouverte (sans dessus ni dessous), dessinée
  // directement à sa place grâce à son angle de départ.
  const couleursFrance = [0x2b5bd7, 0xf4f4f4, 0xe63946];
  const sixieme = (Math.PI * 2) / 6;
  for (let i = 0; i < 6; i++) {
    const bande = new THREE.Mesh(
      new THREE.CylinderGeometry(RAYON_BASE + 0.002, RAYON_BASE + 0.002, 0.014, 24, 1, true, i * sixieme, sixieme),
      new THREE.MeshStandardMaterial({ color: couleursFrance[i % 3], roughness: 0.4, side: THREE.DoubleSide })
    );
    bande.position.y = HAUTEUR_BASE - 0.009; // en haut du bord de la base
    groupe.add(bande);
  }

  // --- La puce d'IA, qui flotte ---
  const puce = new THREE.Group();
  puce.name = 'puce';
  puce.position.y = Y_PUCE;
  puce.rotation.x = 0.35;   // un peu penchée vers le visiteur, pour voir le circuit
  puce.rotation.y = Math.PI / 4;
  groupe.add(puce);

  const noirBrillant = new THREE.MeshStandardMaterial({ color: 0x111114, metalness: 0.4, roughness: 0.15 });
  const texture = creerTextureCircuit();
  const dessus = new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,      // seules les pistes dorées s'allument
    emissive: 0xffc04a,
    emissiveIntensity: 0.3,    // change avec les pulsations (animer)
    metalness: 0.4,
    roughness: 0.2,
  });
  dessus.name = 'circuit';
  const boitier = new THREE.Mesh(
    new THREE.BoxGeometry(COTE_PUCE, EPAISSEUR_PUCE, COTE_PUCE),
    [noirBrillant, noirBrillant, dessus, noirBrillant, noirBrillant, noirBrillant] // face 2 = dessus
  );
  boitier.name = 'boitier';
  puce.add(boitier);

  // Les petites pattes métalliques, 8 sur chaque côté
  const materiauPatte = new THREE.MeshStandardMaterial({ color: 0xc9b37a, metalness: 0.8, roughness: 0.3 });
  const geometriePatte = new THREE.BoxGeometry(0.03, 0.006, 0.012);
  for (let cote = 0; cote < 4; cote++) {
    const angle = (cote * Math.PI) / 2;
    for (let k = 0; k < 8; k++) {
      const le_long = -0.084 + k * 0.024;          // position le long du côté
      const patte = new THREE.Mesh(geometriePatte, materiauPatte);
      // Placée pour le côté "+x", puis tournée vers les autres côtés
      const x = COTE_PUCE / 2 + 0.01;
      patte.position.set(Math.cos(angle) * x - Math.sin(angle) * le_long, -0.008, Math.sin(angle) * x + Math.cos(angle) * le_long);
      patte.rotation.y = -angle;
      puce.add(patte);
    }
  }

  // --- Les rubans de vent : des morceaux de cylindre ouverts (des bandes courbes) ---
  const geometrieParticule = new THREE.SphereGeometry(0.006, 8, 6);
  RUBANS.forEach((r, n) => {
    // "pivot" : incliné, il tourne autour de la puce (animer)
    const pivot = new THREE.Group();
    pivot.name = 'ruban' + n;
    pivot.position.y = r.y;
    pivot.rotation.x = r.inclinaison;
    groupe.add(pivot);

    const materiauRuban = new THREE.MeshStandardMaterial({
      color: r.couleur,
      emissive: r.couleur,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide, // on voit la bande des deux côtés
    });
    // Deux arcs : l'un commence à l'angle 0, l'autre en face (angle π)
    for (const debut of [0, Math.PI]) {
      const ruban = new THREE.Mesh(
        new THREE.CylinderGeometry(r.rayon, r.rayon, r.largeur, 64, 1, true, debut, r.arc),
        materiauRuban
      );
      pivot.add(ruban);
    }

    // Les particules de lumière emportées par ce ruban. Chacune a son propre matériau,
    // car chacune apparaît et s'efface à son propre rythme (opacité différente).
    for (let k = 0; k < PARTICULES_PAR_RUBAN; k++) {
      const materiauParticule = new THREE.MeshBasicMaterial({
        color: 0xfff1c9, transparent: true, opacity: 0.9, depthWrite: false,
      });
      const particule = new THREE.Mesh(geometrieParticule, materiauParticule);
      particule.name = `particule-${n}-${k}`;
      pivot.add(particule);
    }
  });

  animer(groupe, 0); // met tout en place pour le départ
  return groupe;
}

// Animation : les rubans tournent à des vitesses différentes, la puce pulse doucement,
// des particules glissent le long des rubans.
export function animer(objet, temps) {
  // 1. La puce : flotte un peu et s'illumine par pulsations
  const puce = objet.getObjectByName('puce');
  if (puce) puce.position.y = Y_PUCE + 0.01 * Math.sin(temps * 1.3);
  const boitier = objet.getObjectByName('boitier');
  if (boitier) {
    const p = 0.5 + 0.5 * Math.sin(temps * 2.2); // de 0 à 1
    boitier.material[2].emissiveIntensity = 0.3 + 1.6 * p * p;
  }

  // 2. Les rubans tournent, et leurs particules glissent dessus (plus vite que le ruban)
  RUBANS.forEach((r, n) => {
    const pivot = objet.getObjectByName('ruban' + n);
    if (!pivot) return;
    pivot.rotation.y = temps * r.vitesse;

    for (let k = 0; k < PARTICULES_PAR_RUBAN; k++) {
      const particule = pivot.getObjectByName(`particule-${n}-${k}`);
      if (!particule) continue;
      // avancement le long du ruban : de 0 (début de l'arc) à 1 (bout de l'arc), en boucle
      const u = (temps * 0.35 + k / PARTICULES_PAR_RUBAN + n * 0.17) % 1;
      // les particules paires suivent le premier arc, les impaires l'arc d'en face
      const angle = u * r.arc + (k % 2) * Math.PI;
      // même formule que CylinderGeometry : x = rayon · sin(angle), z = rayon · cos(angle)
      const rayon = r.rayon + 0.015 * Math.sin(k * 2.1);
      particule.position.set(Math.sin(angle) * rayon, 0.02 * Math.sin(k * 1.7 + temps * 3), Math.cos(angle) * rayon);
      particule.material.opacity = 0.9 * Math.sin(Math.PI * u); // apparaît puis s'efface au bout
    }
  });
}
