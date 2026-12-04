import * as THREE from 'three';

// Bibliothèque de matériaux réalistes, partagés par toutes les inventions.
//
// Utilisation dans un fichier d'invention :
//   import { materiau, copieMateriau } from './materiaux.js';
//   const laiton = materiau('laiton');                       // partagé : ne pas le modifier
//   const verre = copieMateriau('verre', { opacity: 0.5 });  // une copie à soi, qu'on peut animer
//
// - materiau(nom) renvoie toujours le MÊME matériau (créé une seule fois) : c'est plus léger.
//   On ne change jamais ses réglages, sinon tous les objets qui l'utilisent changeraient.
// - copieMateriau(nom, reglages) renvoie une copie neuve, avec des réglages en plus
//   (couleur, opacité…). C'est elle qu'on utilise pour un matériau qui s'anime.
//
// Les valeurs (rugosité, métal, vernis, transmission, indice de réfraction) imitent les vraies
// matières. Les reflets viennent de l'environnement du musée (scene.environment) : sans lui,
// les métaux paraissent sombres.
//
// De petites textures sont dessinées en canvas (bois, marbre, métal brossé, grain, relief),
// pour éviter les surfaces parfaitement lisses "de jouet". Elles font 512 px (1024 au maximum).

// --- Hasard "fixe" : les textures sont toujours dessinées pareil ---
function creerHasard(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function creerCanvas(taille) {
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  return canvas;
}

// Transforme un canvas en texture qui se répète
function versTexture(canvas, couleur) {
  const texture = new THREE.CanvasTexture(canvas);
  if (couleur) texture.colorSpace = THREE.SRGBColorSpace; // les textures de couleur sont en sRGB
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// Fabrique une "normal map" (relief) à partir d'une carte de hauteurs en niveaux de gris :
// on regarde la pente entre chaque pixel et ses voisins.
function normaleDepuisHauteur(canvasHauteur, force) {
  const taille = canvasHauteur.width;
  const hauteurs = canvasHauteur.getContext('2d').getImageData(0, 0, taille, taille).data;
  const canvas = creerCanvas(taille);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(taille, taille);
  const h = (x, y) => hauteurs[(((y + taille) % taille) * taille + ((x + taille) % taille)) * 4] / 255;
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * force;
      const dy = (h(x, y + 1) - h(x, y - 1)) * force;
      const longueur = Math.hypot(dx, dy, 1);
      const i = (y * taille + x) * 4;
      image.data[i] = ((-dx / longueur) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((dy / longueur) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((1 / longueur) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return versTexture(canvas, false);
}

// --- Les textures procédurales (créées une seule fois, à la demande) ---
const texturesCreees = {};
function texture(nom) {
  if (!texturesCreees[nom]) texturesCreees[nom] = FABRIQUES_TEXTURES[nom]();
  return texturesCreees[nom];
}

const FABRIQUES_TEXTURES = {
  // Grain fin : de petites taches claires et sombres (rugosité irrégulière)
  grain() {
    const canvas = creerCanvas(256);
    const ctx = canvas.getContext('2d');
    const hasard = creerHasard(11);
    const image = ctx.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 190 + hasard() * 65;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return versTexture(canvas, false);
  },

  // Relief de grain (pour le papier, le plâtre, le carton, le cuir)
  reliefGrain() {
    const canvas = creerCanvas(256);
    const ctx = canvas.getContext('2d');
    const hasard = creerHasard(23);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 2600; k++) {
      const v = Math.floor(90 + hasard() * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(hasard() * 256, hasard() * 256, 0.6 + hasard() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return normaleDepuisHauteur(canvas, 2.5);
  },

  // Métal brossé : de fines rayures dans un seul sens (rugosité)
  brosse() {
    const canvas = creerCanvas(512);
    const ctx = canvas.getContext('2d');
    const hasard = creerHasard(5);
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 1400; k++) {
      const v = Math.floor(110 + hasard() * 110);
      ctx.strokeStyle = `rgba(${v},${v},${v},0.5)`;
      ctx.lineWidth = 0.5 + hasard();
      const y = hasard() * 512;
      const x = hasard() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 80 + hasard() * 300, y + (hasard() - 0.5) * 1.5);
      ctx.stroke();
    }
    return versTexture(canvas, false);
  },

  // Bois : des cernes ondulés (veinage), clair ou sombre
  boisSombre: () => dessinerBois(['#3a2216', '#4b2d1c', '#2e1a10'], 31),
  boisClair: () => dessinerBois(['#c9a77c', '#d8b98f', '#b38d60'], 47),

  // Marbre blanc veiné
  marbre() {
    const canvas = creerCanvas(1024);
    const ctx = canvas.getContext('2d');
    const hasard = creerHasard(71);
    ctx.fillStyle = '#efece6';
    ctx.fillRect(0, 0, 1024, 1024);
    // Un voile irrégulier, puis des veines grises qui serpentent
    for (let k = 0; k < 40; k++) {
      const g = ctx.createRadialGradient(hasard() * 1024, hasard() * 1024, 0, hasard() * 1024, hasard() * 1024, 200 + hasard() * 200);
      g.addColorStop(0, 'rgba(220, 214, 205, 0.25)');
      g.addColorStop(1, 'rgba(220, 214, 205, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);
    }
    for (let v = 0; v < 18; v++) {
      ctx.strokeStyle = `rgba(130, 126, 120, ${0.12 + hasard() * 0.3})`;
      ctx.lineWidth = 0.6 + hasard() * 2.4;
      let x = hasard() * 1024;
      let y = -10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < 1034) {
        x += (hasard() - 0.5) * 36;
        y += 8 + hasard() * 22;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return versTexture(canvas, true);
  },

  // Papier ancien (parchemin) : teinte chaude, taches et bords plus foncés
  parchemin() {
    const canvas = creerCanvas(512);
    const ctx = canvas.getContext('2d');
    const hasard = creerHasard(97);
    ctx.fillStyle = '#eadcb8';
    ctx.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 60; k++) {
      const x = hasard() * 512;
      const y = hasard() * 512;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 20 + hasard() * 70);
      g.addColorStop(0, `rgba(170, 135, 80, ${0.05 + hasard() * 0.08})`);
      g.addColorStop(1, 'rgba(170, 135, 80, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }
    const bord = ctx.createRadialGradient(256, 256, 180, 256, 256, 380);
    bord.addColorStop(0, 'rgba(140, 100, 50, 0)');
    bord.addColorStop(1, 'rgba(140, 100, 50, 0.35)');
    ctx.fillStyle = bord;
    ctx.fillRect(0, 0, 512, 512);
    return versTexture(canvas, true);
  },
};

// Dessine un bois : des cernes (lignes ondulées) de plusieurs teintes
function dessinerBois(teintes, graine) {
  const canvas = creerCanvas(512);
  const ctx = canvas.getContext('2d');
  const hasard = creerHasard(graine);
  ctx.fillStyle = teintes[0];
  ctx.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 90; k++) {
    ctx.strokeStyle = teintes[1 + (k % 2)];
    ctx.globalAlpha = 0.25 + hasard() * 0.45;
    ctx.lineWidth = 1 + hasard() * 4;
    const y0 = hasard() * 512;
    const amplitude = 3 + hasard() * 10;
    const frequence = 0.008 + hasard() * 0.012;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = y0 + Math.sin(x * frequence + k) * amplitude;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return versTexture(canvas, true);
}

// --- Les matériaux ---
// Chaque recette crée un matériau neuf ; materiau() le garde pour le partager.
const RECETTES = {
  // Métaux (metalness 1 : ce sont les reflets de l'environnement qui leur donnent leur aspect)
  laiton: () => new THREE.MeshStandardMaterial({
    color: 0xe2c07a, metalness: 1, roughness: 0.32, roughnessMap: texture('brosse'),
  }),
  orBrosse: () => new THREE.MeshStandardMaterial({
    color: 0xf0cf86, metalness: 1, roughness: 0.28, roughnessMap: texture('brosse'),
  }),
  acierBrosse: () => new THREE.MeshStandardMaterial({
    color: 0xc4c8cc, metalness: 1, roughness: 0.38, roughnessMap: texture('brosse'),
  }),
  chrome: () => new THREE.MeshStandardMaterial({ color: 0xf4f6f8, metalness: 1, roughness: 0.06 }),
  cuivre: () => new THREE.MeshStandardMaterial({
    color: 0xd08a64, metalness: 1, roughness: 0.3, roughnessMap: texture('brosse'),
  }),
  aluminium: () => new THREE.MeshStandardMaterial({
    color: 0xd9dcdf, metalness: 1, roughness: 0.42, roughnessMap: texture('brosse'),
  }),
  titane: () => new THREE.MeshStandardMaterial({
    color: 0xa7a49e, metalness: 1, roughness: 0.34, roughnessMap: texture('brosse'),
  }),

  // Verres et liquides (transmission : la lumière traverse ; ior : la façon dont elle est déviée)
  verre: () => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, ior: 1.5, thickness: 0.004,
    transparent: true, opacity: 1, specularIntensity: 1,
  }),
  verreDepoli: () => new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f6, metalness: 0, roughness: 0.45, transmission: 1, ior: 1.5, thickness: 0.01,
  }),
  verreTeinte: () => new THREE.MeshPhysicalMaterial({
    color: 0xb7c4c0, metalness: 0, roughness: 0.05, transmission: 0.9, ior: 1.5, thickness: 0.004,
    attenuationColor: new THREE.Color(0x7d8f88), attenuationDistance: 0.05,
  }),
  liquide: () => new THREE.MeshPhysicalMaterial({
    color: 0xf2ecdc, metalness: 0, roughness: 0.1, transmission: 0.7, ior: 1.33, thickness: 0.02,
  }),

  // Bois, pierre
  boisSombre: () => new THREE.MeshPhysicalMaterial({
    map: texture('boisSombre'), roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25, // bois verni
  }),
  boisClair: () => new THREE.MeshStandardMaterial({ map: texture('boisClair'), roughness: 0.6 }),
  marbre: () => new THREE.MeshPhysicalMaterial({
    map: texture('marbre'), roughness: 0.28, clearcoat: 0.3, clearcoatRoughness: 0.2,
  }),

  // Céramiques, plâtre, résine
  porcelaine: () => new THREE.MeshPhysicalMaterial({
    color: 0xf7f5f0, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1,
  }),
  platre: () => new THREE.MeshStandardMaterial({
    color: 0xeeebe4, roughness: 0.92, normalMap: texture('reliefGrain'), normalScale: new THREE.Vector2(0.25, 0.25),
  }),
  resine: () => new THREE.MeshPhysicalMaterial({ // translucide et dépolie
    color: 0xf1eee8, roughness: 0.5, transmission: 0.6, ior: 1.5, thickness: 0.15,
    attenuationColor: new THREE.Color(0xe6ddd0), attenuationDistance: 0.3,
  }),
  emailCreme: () => new THREE.MeshPhysicalMaterial({
    color: 0xf3ead6, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08,
  }),

  // Papiers, matières souples
  papier: () => new THREE.MeshStandardMaterial({
    color: 0xf4f1ea, roughness: 0.9, normalMap: texture('reliefGrain'), normalScale: new THREE.Vector2(0.15, 0.15),
  }),
  parchemin: () => new THREE.MeshStandardMaterial({
    map: texture('parchemin'), roughness: 0.85, normalMap: texture('reliefGrain'), normalScale: new THREE.Vector2(0.2, 0.2),
  }),
  carton: () => new THREE.MeshStandardMaterial({
    color: 0xd9d3c5, roughness: 0.95, normalMap: texture('reliefGrain'), normalScale: new THREE.Vector2(0.3, 0.3),
  }),
  cire: () => new THREE.MeshPhysicalMaterial({
    color: 0x7a1c1a, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2,
  }),
  cuir: () => new THREE.MeshStandardMaterial({
    color: 0x5a3b29, roughness: 0.62, normalMap: texture('reliefGrain'), normalScale: new THREE.Vector2(0.5, 0.5),
  }),
  plastiqueMat: () => new THREE.MeshStandardMaterial({
    color: 0x3c3e42, roughness: 0.65, roughnessMap: texture('grain'),
  }),
  caoutchouc: () => new THREE.MeshStandardMaterial({ color: 0x1f2022, roughness: 0.9 }),
};

const materiauxCrees = {};

// Le matériau partagé (créé une seule fois). Ne pas modifier ses réglages.
export function materiau(nom) {
  if (!RECETTES[nom]) throw new Error(`materiaux.js : matériau inconnu "${nom}"`);
  if (!materiauxCrees[nom]) materiauxCrees[nom] = RECETTES[nom]();
  return materiauxCrees[nom];
}

// Une copie à soi, avec des réglages en plus (par exemple { color: 0x8a6fae, opacity: 0.5 })
export function copieMateriau(nom, reglages = {}) {
  const copie = materiau(nom).clone();
  for (const [cle, valeur] of Object.entries(reglages)) {
    if (copie[cle] instanceof THREE.Color) copie[cle].set(valeur);
    else copie[cle] = valeur;
  }
  copie.needsUpdate = true;
  return copie;
}

// Les textures procédurales, pour un objet qui veut les utiliser lui-même
// (par exemple texture('boisClair') sur une forme précise). Partagées : ne pas modifier.
export { texture };

// La liste des noms disponibles
export const NOMS_MATERIAUX = Object.keys(RECETTES);
