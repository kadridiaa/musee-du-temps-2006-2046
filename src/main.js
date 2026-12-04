import './style.css';
import * as THREE from 'three';
import { creerRessources } from './core/ressources.js';
import { AccueilScene } from './scenes/AccueilScene.js';
import { HallScene } from './scenes/HallScene.js';
import { SalleScene } from './scenes/SalleScene.js';
import { SALLES, libelleSalle } from './data/salles.js';

const $ = (sel) => document.querySelector(sel);
const reduireMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
$('#scene').appendChild(renderer.domElement);

const fabriques = {
  accueil: (c) => AccueilScene.creer(c),
  hall: (c) => HallScene.creer(c),
  ...Object.fromEntries(SALLES.map((s) => [`salle${s.numero}`, (c) => SalleScene.creer(c, s)])),
};
const DUREE_FONDU = 600; // ms, fondu au noir entre deux scènes
const scenes = {};
let active = null;
let enTransition = false;

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

let minuterieAnnonce;
function annoncer(texte) {
  const zone = $('#annonce');
  zone.textContent = texte;
  zone.classList.add('visible');
  clearTimeout(minuterieAnnonce);
  minuterieAnnonce = setTimeout(() => zone.classList.remove('visible'), 3500);
}

const ctx = { renderer, reduireMouvement, annoncer, allerA };
ctx.ressources = creerRessources(renderer);
const arreterProgression = ctx.ressources.surProgression((p) => {
  $('#chargement').textContent = `Chargement du musée… ${p} %`;
});

function obtenirScene(nom) {
  scenes[nom] ??= fabriques[nom](ctx);
  return scenes[nom];
}

async function allerA(nom) {
  if (enTransition || active?.nom === nom) return;
  enTransition = true;
  const fondu = $('#fondu');
  if (active) {
    fondu.classList.add('actif');
    await attendre(reduireMouvement ? 50 : DUREE_FONDU);
  }
  const precedente = active;
  const suivante = await obtenirScene(nom);
  precedente?.quitter?.();
  // Une scène qui sait se libérer (l'accueil) est détruite en la quittant, puis recréée au retour.
  if (precedente?.liberer) {
    active = null;
    precedente.liberer();
    delete scenes[precedente.nom];
  }
  const calque = suivante.ui ?? nom; // les 4 salles partagent le calque #ui-salle
  for (const ui of document.querySelectorAll('.ui')) ui.hidden = ui.id !== `ui-${calque}`;
  suivante.entrer?.();
  active = suivante;
  redimensionner();
  fondu.classList.remove('actif');
  renderer.domElement.style.cursor = '';
  $(`#ui-${calque} h1`)?.focus({ preventScroll: true });
  enTransition = false;
}

// Pointeur → raycasting sur la scène active.
const raycaster = new THREE.Raycaster();
const pointeur = new THREE.Vector2();
function viser(evt) {
  pointeur.set((evt.clientX / innerWidth) * 2 - 1, -(evt.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointeur, active.camera);
}
renderer.domElement.addEventListener('pointermove', (evt) => {
  if (!active || enTransition) return;
  viser(evt);
  renderer.domElement.style.cursor = active.survol?.(raycaster) ? 'pointer' : '';
});
// Un glisser (rotation OrbitControls) n'est pas un clic.
const depart = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (evt) => Object.assign(depart, { x: evt.clientX, y: evt.clientY }));
renderer.domElement.addEventListener('click', (evt) => {
  if (!active || enTransition) return;
  if (Math.hypot(evt.clientX - depart.x, evt.clientY - depart.y) > 5) return;
  viser(evt);
  active.clic?.(raycaster);
});

function redimensionner() {
  renderer.setSize(innerWidth, innerHeight);
  for (const promesse of Object.values(scenes)) {
    promesse.then((s) => {
      s.camera.aspect = innerWidth / innerHeight;
      s.camera.updateProjectionMatrix();
      s.redimensionner?.();
    });
  }
}
addEventListener('resize', redimensionner);

// Interface HTML (accessible au clavier et aux lecteurs d'écran).
$('#entrer').addEventListener('click', async () => (await obtenirScene('accueil')).entrerDansLeMusee());
$('#retour').addEventListener('click', () => allerA('accueil'));
$('#retour-salle').addEventListener('click', () => allerA('hall'));
const liste = $('#liste-salles');
for (const salle of SALLES) {
  const li = document.createElement('li');
  const bouton = document.createElement('button');
  bouton.className = 'salle';
  bouton.style.setProperty('--couleur', salle.couleur);
  bouton.innerHTML = `<span class="num">${salle.numero}</span><span>${salle.nom}<small>${salle.debut}–${salle.fin} · ${salle.nature}</small></span>`;
  bouton.setAttribute('aria-label', `${libelleSalle(salle)}, ${salle.nature}`);
  const hall = () => scenes.hall;
  bouton.addEventListener('focus', async () => (await hall())?.mettreEnAvantSalle(salle.numero));
  bouton.addEventListener('mouseenter', async () => (await hall())?.mettreEnAvantSalle(salle.numero));
  bouton.addEventListener('click', async () => (await hall())?.choisir(salle));
  li.append(bouton);
  liste.append(li);
}

// Boucle de rendu.
let precedent = performance.now();
const debut = precedent;
renderer.setAnimationLoop((maintenant) => {
  const dt = Math.min(0.1, (maintenant - precedent) / 1000);
  precedent = maintenant;
  if (!active) return;
  active.update(dt, (maintenant - debut) / 1000);
  if (active.rendre) active.rendre();
  else renderer.render(active.scene, active.camera);
});

try {
  await allerA('accueil');
  $('#chargement').hidden = true;
  arreterProgression();
  obtenirScene('hall').catch(console.error); // préchargement pendant que le visiteur admire l'accueil
  if (import.meta.env.DEV) window.__musee = { scenes, allerA }; // outil de test en développement
} catch (erreur) {
  console.error(erreur);
  $('#chargement').textContent = 'Le musée n’a pas pu se charger. Rechargez la page.';
}
