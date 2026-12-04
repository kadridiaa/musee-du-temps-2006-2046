// Page de test : affiche toutes les inventions de liste.js côte à côte.
// Ce fichier sert uniquement à tester les objets, il ne fait pas partie du musée.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { INVENTIONS } from './liste.js';

const ESPACEMENT = 1.6;        // distance entre deux objets (en mètres)
const FORMES_AUTORISEES = [
  'BoxGeometry', 'SphereGeometry', 'CylinderGeometry', 'ConeGeometry',
  'TorusGeometry', 'RingGeometry', 'PlaneGeometry',
];

// --- Scène, caméra, rendu -------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0b0f);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 1.6, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const controles = new OrbitControls(camera, renderer.domElement);
controles.target.set(0, 0.5, 0);
controles.enableDamping = true;
controles.maxPolarAngle = Math.PI / 2 - 0.05; // ne pas passer sous le sol

// --- Éclairage doux -------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x202028, 1.2));
const soleil = new THREE.DirectionalLight(0xffffff, 1.5);
soleil.position.set(3, 6, 4);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
scene.add(soleil);

// --- Sol sombre -----------------------------------------------------------
const sol = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.9 }),
);
sol.rotation.x = -Math.PI / 2;
sol.receiveShadow = true;
scene.add(sol);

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
  if (INVENTIONS.length === 0) {
    const message = document.getElementById('message');
    message.innerHTML = 'Galerie vide : aucune invention pour l\'instant.<br>'
      + 'Crée <code>inventions/&lt;id&gt;.js</code> puis ajoute-le dans <code>inventions/liste.js</code>.';
    message.style.display = 'flex';
    return;
  }

  const debut = -((INVENTIONS.length - 1) * ESPACEMENT) / 2;

  for (const [i, inv] of INVENTIONS.entries()) {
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
  camera.position.set(0, 2, Math.max(4, INVENTIONS.length * ESPACEMENT * 0.6));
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
