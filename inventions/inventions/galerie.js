// Page de test : affiche toutes les inventions de liste.js côte à côte, dans une salle
// qui ressemble au musée (marbre blanc, lumière douce, spots chauds).
// Ce fichier sert uniquement à tester les objets, il ne fait pas partie du musée.
//
// Options dans l'adresse (facultatives) :
//   galerie.html?ids=higgs,alphago   → n'affiche que ces objets
//   galerie.html?fond=sombre         → démarre en fond sombre

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { INVENTIONS } from './liste.js';

const ESPACEMENT = 1.6;        // distance entre deux objets (en mètres)
const FORMES_AUTORISEES = [
  'BoxGeometry', 'SphereGeometry', 'CylinderGeometry', 'ConeGeometry',
  'TorusGeometry', 'RingGeometry', 'PlaneGeometry',
  // Formes ajoutées pour le réalisme (voir CLAUDE.md)
  'LatheGeometry', 'TubeGeometry', 'ExtrudeGeometry', 'CapsuleGeometry', 'RoundedBoxGeometry',
];
const TRIANGLES_MAX = 50000;   // par objet, pour rester léger

const parametres = new URLSearchParams(location.search);
const idsChoisis = parametres.get('ids')?.split(',').map((id) => id.trim()).filter(Boolean);
const liste = idsChoisis ? INVENTIONS.filter((inv) => idsChoisis.includes(inv.id)) : INVENTIONS;

// --- Scène, caméra, rendu -------------------------------------------------
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 1.6, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;      // couleurs justes à l'écran
renderer.toneMapping = THREE.ACESFilmicToneMapping;    // rendu "photo" : les zones claires ne brûlent pas
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
// Ombres douces. (PCFSoftShadowMap n'existe plus dans Three.js 0.187 : PCFShadowMap
// est maintenant doux lui-même, et shadow.radius règle le flou.)
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

// Les reflets : une "pièce" virtuelle claire, que le métal et le verre reflètent
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const controles = new OrbitControls(camera, renderer.domElement);
controles.target.set(0, 0.5, 0);
controles.enableDamping = true;
controles.maxPolarAngle = Math.PI / 2 - 0.05; // ne pas passer sous le sol

// --- Éclairage de musée : une lumière d'ambiance douce et trois spots chauds ---
const ambiance = new THREE.HemisphereLight(0xfffaf0, 0xd8d0c0, 1.0);
scene.add(ambiance);
const largeurRangee = Math.max(4, liste.length * ESPACEMENT);
const spots = [];
for (const fraction of [-1 / 3, 0, 1 / 3]) {
  const spot = new THREE.SpotLight(0xffe2b8, 0, 0, 0.62, 0.9, 2); // couleur chaude ; la lumière faiblit avec la distance (comme en vrai)
  spot.position.set(fraction * largeurRangee, 14, 4);
  spot.target.position.set(fraction * largeurRangee, 0, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 5;
  spot.shadow.camera.far = 30;
  spot.shadow.bias = -0.0002;
  spot.shadow.radius = 4;
  scene.add(spot, spot.target);
  spots.push(spot);
}

// --- Le sol : un marbre veiné légèrement brillant (le vernis reflète doucement la salle) ---
function creerTextureMarbre(clair) {
  const taille = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = clair ? '#f1eee8' : '#26262a';
  ctx.fillRect(0, 0, taille, taille);
  // Des veines fines, en courbes douces (un hasard "fixe" pour que ce soit toujours pareil)
  let graine = 7;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  for (let v = 0; v < 26; v++) {
    ctx.strokeStyle = clair
      ? `rgba(150, 145, 140, ${0.08 + hasard() * 0.18})`
      : `rgba(200, 195, 190, ${0.05 + hasard() * 0.12})`;
    ctx.lineWidth = 0.6 + hasard() * 2.2;
    ctx.beginPath();
    let x = hasard() * taille;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < taille) {
      x += (hasard() - 0.5) * 40;
      y += 10 + hasard() * 25;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Les joints entre les dalles (une dalle = la texture entière)
  ctx.strokeStyle = clair ? 'rgba(120, 115, 105, 0.35)' : 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, taille, taille);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(100, 100); // une dalle de 2 m
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}
const texturesSol = { clair: creerTextureMarbre(true), sombre: creerTextureMarbre(false) };
const materiauSol = new THREE.MeshPhysicalMaterial({
  roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.12, // le vernis : un reflet doux
});
const sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), materiauSol);
sol.rotation.x = -Math.PI / 2;
sol.receiveShadow = true;
scene.add(sol);

// --- Fond clair (salle du musée) ou fond sombre (salles comme La Chute) ---
const MODES = {
  clair: {
    fond: 0xeeeae2, sol: texturesSol.clair, ambiance: 0.55, reflets: 0.55, spots: 230, texte: 'Fond sombre',
  },
  sombre: {
    fond: 0x101014, sol: texturesSol.sombre, ambiance: 0.08, reflets: 0.2, spots: 320, texte: 'Fond clair musée',
  },
};
const bouton = document.getElementById('bouton-fond');
let modeActuel = parametres.get('fond') === 'sombre' ? 'sombre' : 'clair';
function appliquerMode(nom) {
  modeActuel = nom;
  const mode = MODES[nom];
  scene.background = new THREE.Color(mode.fond);
  scene.fog = new THREE.Fog(mode.fond, 18, 60); // le sol se fond au loin dans le fond
  materiauSol.map = mode.sol;
  materiauSol.needsUpdate = true;
  ambiance.intensity = mode.ambiance;
  scene.environmentIntensity = mode.reflets;
  for (const spot of spots) spot.intensity = mode.spots;
  bouton.textContent = mode.texte;
  document.body.classList.toggle('sombre', nom === 'sombre');
}
bouton.addEventListener('click', () => appliquerMode(modeActuel === 'clair' ? 'sombre' : 'clair'));
appliquerMode(modeActuel);

// --- Étiquette de texte (nom au-dessus de l'objet) ------------------------
function creerEtiquette(texte, couleur = '#e8e2d0') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = couleur;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, canvas.width / 2, canvas.height / 2, canvas.width - 20);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture }));
  sprite.scale.set(1.4, 1.4 * canvas.height / canvas.width, 1);
  return sprite;
}

const TRIANGLES_MAX_GLB = 50000; // limite par modèle .glb, pour rester léger

// Vrai si l'objet fait partie d'un modèle .glb : un de ses parents porte
// userData.modeleGlb (posé par le fichier de l'invention après le chargement).
function dansModeleGlb(objet) {
  for (let o = objet; o; o = o.parent) {
    if (o.userData.modeleGlb) return true;
  }
  return false;
}

// Nombre de triangles d'un maillage
function compterTriangles(mesh) {
  const g = mesh.geometry;
  const n = g.index ? g.index.count : g.attributes.position.count;
  return n / 3;
}

// --- Vérification des règles (voir CLAUDE.md) -----------------------------
// hauteurMax, largeurMax : 1 m par défaut ; un objet peut être plus grand si liste.js le précise
function verifierRegles(objet, hauteurMax = 1, largeurMax = 1) {
  const problemes = [];
  if (!(objet instanceof THREE.Group)) problemes.push('la fonction doit renvoyer un THREE.Group');

  // Formes de base obligatoires, sauf à l'intérieur d'un modèle .glb
  let trianglesGlb = 0;
  objet.traverse((enfant) => {
    if (!enfant.isMesh) return;
    if (dansModeleGlb(enfant)) {
      trianglesGlb += compterTriangles(enfant);
    } else if (!FORMES_AUTORISEES.includes(enfant.geometry.type)) {
      problemes.push(`forme non autorisée : ${enfant.geometry.type}`);
    }
  });
  if (trianglesGlb > TRIANGLES_MAX_GLB) {
    problemes.push(`modèle .glb trop lourd : ${Math.round(trianglesGlb)} triangles (max ${TRIANGLES_MAX_GLB})`);
  }
  // Et l'objet entier (formes + modèle) : 50 000 triangles au maximum
  let trianglesTotal = 0;
  objet.traverse((enfant) => { if (enfant.isMesh) trianglesTotal += compterTriangles(enfant); });
  if (trianglesTotal > TRIANGLES_MAX) {
    problemes.push(`objet trop lourd : ${Math.round(trianglesTotal)} triangles (max ${TRIANGLES_MAX})`);
  }

  const boite = new THREE.Box3().setFromObject(objet);
  if (boite.isEmpty()) return [...problemes, 'objet vide'];
  const taille = boite.getSize(new THREE.Vector3());
  const centre = boite.getCenter(new THREE.Vector3());
  if (Math.max(taille.x, taille.z) > largeurMax + 0.001 || taille.y > hauteurMax + 0.001) {
    problemes.push(`trop grand : ${taille.x.toFixed(2)} × ${taille.y.toFixed(2)} × ${taille.z.toFixed(2)} m `
      + `(max ${largeurMax} m de large et de profondeur, ${hauteurMax} m de haut)`);
  }
  if (Math.abs(boite.min.y) > 0.01) problemes.push(`pas posé au sol (bas à y = ${boite.min.y.toFixed(2)})`);
  if (Math.abs(centre.x) > 0.05 || Math.abs(centre.z) > 0.05) problemes.push("pas centré sur l'origine");
  return problemes;
}

// --- Chargement des inventions --------------------------------------------
const objetsAnimes = []; // { objet, animer }

async function chargerInventions() {
  if (liste.length === 0) {
    const message = document.getElementById('message');
    message.innerHTML = 'Galerie vide : aucune invention pour l\'instant.<br>'
      + 'Crée <code>inventions/&lt;id&gt;.js</code> puis ajoute-le dans <code>inventions/liste.js</code>.';
    message.style.display = 'flex';
    return;
  }

  const debut = -((liste.length - 1) * ESPACEMENT) / 2;

  for (const [i, inv] of liste.entries()) {
    const x = debut + i * ESPACEMENT;
    try {
      const module = await import(inv.fichier);
      const creer = module[inv.fonction];
      if (typeof creer !== 'function') throw new Error(`fonction ${inv.fonction}() introuvable`);

      const objet = creer();
      // Objet avec un modèle .glb : creerXxx() renvoie le groupe tout de suite,
      // le modèle arrive après. On attend la fin du chargement avant de vérifier.
      if (objet.userData.chargement) await objet.userData.chargement;
      const hauteurMax = inv.hauteurMax ?? 1;
      const problemes = verifierRegles(objet, hauteurMax, inv.largeurMax ?? 1);
      objet.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      objet.position.x = x;
      scene.add(objet);
      if (typeof module.animer === 'function') objetsAnimes.push({ objet, animer: module.animer });

      const titre = inv.annee ? `${inv.annee} · ${inv.nom}` : inv.nom;
      const etiquette = creerEtiquette(titre);
      etiquette.position.set(x, hauteurMax + 0.35, 0); // au-dessus de l'objet
      scene.add(etiquette);

      if (problemes.length) {
        console.warn(`[${inv.id}] règles non respectées :\n- ${problemes.join('\n- ')}`);
        const alerte = creerEtiquette('⚠ voir la console (F12)', '#ff6b6b');
        alerte.position.set(x, hauteurMax + 0.6, 0);
        scene.add(alerte);
      }
    } catch (erreur) {
      console.error(`[${inv.id}] impossible de charger ${inv.fichier} :`, erreur);
      const alerte = creerEtiquette(`✖ ${inv.nom} : erreur (F12)`, '#ff6b6b');
      alerte.position.set(x, 0.5, 0);
      scene.add(alerte);
    }
  }

  // Recule la caméra pour voir toute la rangée.
  camera.position.set(0, 1.9, Math.max(4, liste.length * ESPACEMENT * 0.6));
  controles.target.set(0, 0.6, 0);
}

// --- Boucle d'animation ---------------------------------------------------
const chrono = new THREE.Timer();

function boucle() {
  chrono.update();
  const temps = chrono.getElapsed(); // secondes depuis le début
  for (const { objet, animer } of objetsAnimes) animer(objet, temps);
  controles.update();
  renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

chargerInventions();
boucle();
