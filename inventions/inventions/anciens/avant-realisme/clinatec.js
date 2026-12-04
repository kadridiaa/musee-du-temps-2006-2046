import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Exosquelette Clinatec 2019 : un patient tétraplégique commande un exosquelette par la pensée,
// grâce à des implants posés sur le cerveau qui lisent son activité.
//
// Modèle 3D du bras : « Futuristic Cybernetic Arm Prosthetic 3D Model » par emaanrazarizvi,
// licence CC-BY 4.0 (voir inventions/CREDITS.md). Fichier : inventions/modeles/main-robot.glb
// (déjà léger : textures de 1024 px, utilisé tel quel).
// La tête en verre, le cerveau, les implants et le fil sont faits en formes de base.

const URL_MODELE = new URL('./modeles/main-robot.glb', import.meta.url).href;

// --- Disposition (en mètres) ---
const X_BRAS = 0.12;           // le bras est à droite
const HAUTEUR_BRAS = 0.72;
const HAUTEUR_POIGNET = 0.59 * HAUTEUR_BRAS; // l'anneau du poignet (mesuré sur le modèle)
const RAYON_POIGNET = 0.035;
const ROTATION_BRAS = Math.PI / 2;           // tourne le bras : paume vers l'avant

// La tête flotte en haut à gauche : une sphère étirée (ovale), vue de face
const X_TETE = -0.18;
const Y_TETE = 0.8;            // hauteur du centre de la tête
const TETE = { x: 0.075, y: 0.095, z: 0.085 }; // demi-largeur, demi-hauteur, demi-profondeur
const HAUT_COU = Y_TETE - TETE.y + 0.015;      // le cou rentre un peu dans la tête
const HAUTEUR_COU = 0.06;

// --- Le fil : un arc de cercle entre la base du cou (A) et le poignet (B) ---
const A = { x: X_TETE, y: HAUT_COU - HAUTEUR_COU + 0.005 };     // sous le cou
const B = { x: X_BRAS - RAYON_POIGNET, y: HAUTEUR_POIGNET };    // côté gauche du poignet (touche le bras)
const FLECHE = 0.08; // de combien le fil "se courbe" vers l'extérieur

// Calcul du cercle qui passe par A et B avec cette courbure (géométrie de lycée) :
const MX = (A.x + B.x) / 2, MY = (A.y + B.y) / 2;   // milieu de A et B
const CORDE = Math.hypot(B.x - A.x, B.y - A.y);     // distance A-B
// direction perpendiculaire à A-B, côté gauche-bas (le fil se courbe loin de la main)
const NX = (B.y - A.y) / CORDE, NY = -(B.x - A.x) / CORDE;
const RAYON_FIL = (CORDE * CORDE / 4 + FLECHE * FLECHE) / (2 * FLECHE);
const CX = MX - NX * (RAYON_FIL - FLECHE), CY = MY - NY * (RAYON_FIL - FLECHE); // centre du cercle
const ANGLE_A = Math.atan2(A.y - CY, A.x - CX);
let ANGLE_B = Math.atan2(B.y - CY, B.x - CX);
if (ANGLE_B - ANGLE_A > Math.PI) ANGLE_B -= 2 * Math.PI;  // on prend le petit arc
if (ANGLE_A - ANGLE_B > Math.PI) ANGLE_B += 2 * Math.PI;

// --- Animation ---
const DUREE_CYCLE = 3.0;     // une impulsion toutes les 3 secondes
const DUREE_DESCENTE = 1.0;  // temps pour descendre de la tête au poignet
const DUREE_GESTE = 1.0;     // le bras pivote puis revient
const ANGLE_GESTE = 0.3;     // environ 17°
const NOMBRE_IMPULSIONS = 3; // une impulsion = 3 petites lumières qui se suivent

const chargeur = new GLTFLoader();

// Matériaux partagés
const bleuLumineux = new THREE.MeshStandardMaterial({
  color: 0x4fb3ff,
  emissive: 0x1e88ff,
  emissiveIntensity: 1.2,
});

// Ajoute un "contour lumineux" à un matériau : sa surface brille quand on la voit
// de biais, c'est-à-dire sur les bords (effet "Fresnel"). Ce n'est pas une vraie lumière :
// on ajoute quelques lignes au programme qui calcule la couleur de chaque pixel (le "shader").
//   couleur : couleur du contour ; force : intensité ; finesse : plus c'est grand, plus le contour est fin
//   opaciteBord (facultatif) : pour le verre, rend les bords moins transparents que le centre
function ajouterContourLumineux(materiau, couleur, force, finesse, opaciteBord = 0) {
  materiau.onBeforeCompile = (shader) => {
    shader.uniforms.couleurContour = { value: new THREE.Color(couleur) };
    shader.uniforms.forceContour = { value: force };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 couleurContour;
        uniform float forceContour;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // 1 sur les bords (surface vue de biais), 0 au centre (surface vue de face)
        float bord = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), ${finesse.toFixed(1)});
        totalEmissiveRadiance += couleurContour * forceContour * bord;
        diffuseColor.a = max(diffuseColor.a, bord * ${opaciteBord.toFixed(2)});`);
  };
  // Un programme différent par réglage (sinon Three.js réutiliserait le mauvais)
  materiau.customProgramCacheKey = () => `contour-${couleur}-${force}-${finesse}-${opaciteBord}`;
}

export function creerClinatec() {
  const groupe = new THREE.Group();
  groupe.name = 'clinatec';

  // --- La tête : une silhouette en verre bleuté, avec le cerveau visible dedans ---
  const tete = new THREE.Group();
  tete.position.set(X_TETE, Y_TETE, 0);
  groupe.add(tete);

  const verre = new THREE.MeshStandardMaterial({
    color: 0x9fd2ff,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.15,      // très transparent au centre…
    depthWrite: false,  // … et ne cache pas ce qui est derrière lui
  });
  ajouterContourLumineux(verre, 0x6fc8ff, 2.5, 2.0, 0.75); // … mais bords lumineux et plus opaques

  const crane = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), verre);
  crane.scale.set(TETE.x, TETE.y, TETE.z); // sphère étirée en ovale
  tete.add(crane);

  const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, HAUTEUR_COU, 32, 1, true), verre);
  cou.position.y = HAUT_COU - HAUTEUR_COU / 2 - Y_TETE;
  tete.add(cou);

  // Le cerveau : deux hémisphères ovales rosés, côte à côte avec une fente au milieu,
  // couverts de "plis" qui se croisent dans plusieurs directions (comme une noix).
  const materiauCerveau = new THREE.MeshStandardMaterial({
    color: 0xe9b3c3,
    roughness: 0.6,
    emissive: 0x7a2a4a,
    emissiveIntensity: 0.3, // se voit bien à travers le verre
  });
  const materiauPlis = new THREE.MeshStandardMaterial({ color: 0xc27891, roughness: 0.7 });
  const geometrieHemisphere = new THREE.SphereGeometry(1, 32, 20);
  const geometriePli = new THREE.TorusGeometry(1, 0.05, 6, 48);
  // Orientation des plis : chaque anneau fait le tour de l'hémisphère dans un plan différent.
  // (Un anneau de rayon 1 posé sur une sphère de rayon 1 reste collé à sa surface,
  //  même une fois l'hémisphère aplati par scale.)
  const directionsPlis = [[1, 0, 0], [0.7, 0.7, 0], [0.7, -0.4, 0.6], [0.5, 0.3, -0.8], [0.2, 1, 0.3]];
  const axeAnneau = new THREE.Vector3(0, 0, 1); // un tore est "à plat" face à l'axe z
  for (const cote of [-1, 1]) {
    const hemisphere = new THREE.Mesh(geometrieHemisphere, materiauCerveau);
    hemisphere.scale.set(0.03, 0.036, 0.056);
    hemisphere.position.set(cote * 0.031, 0.022, 0);
    tete.add(hemisphere);

    for (const [x, y, z] of directionsPlis) {
      const pli = new THREE.Mesh(geometriePli, materiauPlis);
      pli.quaternion.setFromUnitVectors(axeAnneau, new THREE.Vector3(cote * x, y, z).normalize());
      hemisphere.add(pli);
    }
  }

  // Les deux implants : petits disques dorés posés sur le dessus du crâne
  const materiauImplant = new THREE.MeshStandardMaterial({
    color: 0xd4af37, metalness: 0.7, roughness: 0.3,
    emissive: 0xffc23a, emissiveIntensity: 0.2, // flash quand une impulsion part (animer)
  });
  const geometrieImplant = new THREE.CylinderGeometry(0.016, 0.016, 0.006, 24);
  for (const cote of [-1, 1]) {
    const angle = cote * 0.4; // écart par rapport au sommet de la tête
    // point de la surface de l'ovale, et sa pente (pour coucher le disque dessus)
    const x = Math.sin(angle) * TETE.x;
    const y = Math.cos(angle) * TETE.y;
    const pente = Math.atan2(x / (TETE.x * TETE.x), y / (TETE.y * TETE.y));
    const implant = new THREE.Mesh(geometrieImplant, materiauImplant);
    implant.name = cote < 0 ? 'implant-gauche' : 'implant-droit';
    implant.position.set(x, y, 0);
    implant.rotation.z = -pente;
    tete.add(implant);
  }

  // --- Le fil lumineux bleu (un morceau de tore = un arc de cercle) ---
  const debut = Math.min(ANGLE_A, ANGLE_B);
  const fil = new THREE.Mesh(
    new THREE.TorusGeometry(RAYON_FIL, 0.004, 8, 64, Math.abs(ANGLE_B - ANGLE_A)),
    bleuLumineux
  );
  fil.position.set(CX, CY, 0);
  fil.rotation.z = debut; // le tore commence à l'angle 0 : on le tourne jusqu'au bon départ
  groupe.add(fil);

  // --- Les impulsions : petites lumières qui descendent le long du fil ---
  const geometrieImpulsion = new THREE.SphereGeometry(0.011, 12, 8);
  const materiauImpulsion = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0 });
  for (let k = 0; k < NOMBRE_IMPULSIONS; k++) {
    const impulsion = new THREE.Mesh(geometrieImpulsion, materiauImpulsion);
    impulsion.name = 'impulsion' + k;
    const taille = 1 - k * 0.25; // les suivantes sont plus petites
    impulsion.scale.set(taille, taille, taille);
    groupe.add(impulsion);
  }

  // --- Le bras : pivot au sol sous le bras. Il tourne autour de l'axe vertical. ---
  const pivot = new THREE.Group();
  pivot.name = 'bras';
  pivot.position.x = X_BRAS;
  groupe.add(pivot);

  placerImpulsions(groupe, 0);

  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-bras';
      conteneur.userData.modeleGlb = 'modeles/main-robot.glb'; // signale à la galerie un modèle .glb

      const orientation = new THREE.Group();
      orientation.rotation.y = ROTATION_BRAS; // paume vers l'avant
      orientation.add(gltf.scene);
      conteneur.add(orientation);

      // Léger contour bleuté sur le bras, pour qu'il ressorte sur le fond sombre
      gltf.scene.traverse((m) => {
        if (m.isMesh) ajouterContourLumineux(m.material, 0x4fb3ff, 0.9, 3.0);
      });

      // Mesurer, redimensionner, centrer sous le pivot et poser au sol
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());
      const echelle = HAUTEUR_BRAS / taille.y;
      conteneur.scale.setScalar(echelle);
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      pivot.add(conteneur);
      return groupe;
    })
    .catch((erreur) => {
      console.error(`[clinatec] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  return groupe;
}

// Place les impulsions sur le fil. tCycle : temps depuis le début du cycle.
function placerImpulsions(objet, tCycle) {
  for (let k = 0; k < NOMBRE_IMPULSIONS; k++) {
    const impulsion = objet.getObjectByName('impulsion' + k);
    if (!impulsion) continue;
    // chaque lumière suit la précédente avec un petit retard
    const u = Math.min(Math.max((tCycle - k * 0.07) / DUREE_DESCENTE, 0), 1); // 0 = tête, 1 = poignet
    const angle = ANGLE_A + (ANGLE_B - ANGLE_A) * u;
    impulsion.position.set(CX + Math.cos(angle) * RAYON_FIL, CY + Math.sin(angle) * RAYON_FIL, 0);
  }
}

// Animation : une impulsion descend de la tête au poignet, puis le bras pivote et revient.
export function animer(objet, temps) {
  const tCycle = temps % DUREE_CYCLE;

  // 1. Les implants flashent quand l'impulsion part
  const implant = objet.getObjectByName('implant-gauche');
  if (implant) implant.material.emissiveIntensity = 0.2 + 3 * Math.max(0, 1 - tCycle / 0.3);

  // 2. L'impulsion descend le long du fil (visible seulement pendant la descente)
  placerImpulsions(objet, tCycle);
  const impulsion = objet.getObjectByName('impulsion0');
  if (impulsion) impulsion.material.opacity = tCycle < DUREE_DESCENTE + 0.15 ? 1 : 0;

  // 3. Le fil s'éclaire un peu au passage de l'impulsion
  const enDescente = tCycle < DUREE_DESCENTE ? 1 : 0;
  bleuLumineux.emissiveIntensity = 1.2 + 0.8 * enDescente;

  // 4. À l'arrivée, le bras pivote puis revient (une "bosse" douce en forme de sinus)
  const bras = objet.getObjectByName('bras');
  if (bras) {
    const g = (tCycle - DUREE_DESCENTE) / DUREE_GESTE; // de 0 à 1 pendant le geste
    bras.rotation.y = g > 0 && g < 1 ? ANGLE_GESTE * Math.sin(Math.PI * g) : 0;
  }
}
