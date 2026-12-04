import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Philae 2014 : premier atterrissage d'un robot sur une comète (67P/Tchourioumov-Guérassimenko).
//
// Modèle 3D de la comète : « ESA Rosetta comet » par Steren, licence CC-BY-SA 4.0
// (voir inventions/CREDITS.md). Fichier allégé : inventions/modeles/comete-leger.glb.
// Le robot Philae est fait en formes de base et posé sur la comète.

const URL_MODELE = new URL('./modeles/comete-leger.glb', import.meta.url).href;

// La comète tourne sur elle-même : en largeur, on prend sa diagonale (x, z)
// pour qu'elle tienne dans le cube quel que soit l'angle.
const LARGEUR_COMETE = 0.8;   // diagonale horizontale maximale (m)
const HAUTEUR_COMETE = 0.62;  // hauteur maximale (m) : laisse la place au robot au-dessus
const ECHELLE_ROBOT = 2;      // le robot est agrandi pour bien se voir sur la comète
// Les 3 pieds du robot (avant agrandissement) : à 4,5 cm du centre, tous les 120°
const RAYON_PIEDS = 0.045;
const ANGLES_PIEDS = [0, 1, 2].map((i) => (i / 3) * Math.PI * 2 + Math.PI / 6);

const NOMBRE_POUSSIERES = 24;
const TRAJET_POUSSIERE = 0.08; // distance parcourue par une poussière avant de disparaître (m)
const DUREE_POUSSIERE = 3;     // secondes

const chargeur = new GLTFLoader();

// Ajoute un "contour lumineux" à un matériau : sa surface brille quand on la voit
// de biais, c'est-à-dire sur les bords (effet "Fresnel"). Ce n'est pas une vraie lumière :
// on ajoute quelques lignes au programme qui calcule la couleur de chaque pixel (le "shader").
// (Même fonction que dans clinatec.js : chaque invention reste un fichier indépendant.)
//   couleur : couleur du contour ; force : intensité ; finesse : plus c'est grand, plus le contour est fin
function ajouterContourLumineux(materiau, couleur, force, finesse) {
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
        totalEmissiveRadiance += couleurContour * forceContour * bord;`);
  };
  // Un programme différent par réglage (sinon Three.js réutiliserait le mauvais)
  materiau.customProgramCacheKey = () => `contour-${couleur}-${force}-${finesse}`;
}

// Matériaux partagés
const roche = new THREE.MeshStandardMaterial({
  color: 0x8b867f,   // gris clair
  roughness: 1,
  flatShading: true, // facettes visibles : aspect rocheux
});
ajouterContourLumineux(roche, 0x6fb8ff, 0.7, 2.5); // léger contour bleuté
const argent = new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.6, roughness: 0.3 });
const metalSombre = new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.5, roughness: 0.5 });
const panneauSolaire = new THREE.MeshStandardMaterial({
  color: 0x2a6cff,
  metalness: 0.3,
  roughness: 0.25,
  emissive: 0x1a4dff,
  emissiveIntensity: 0.9, // bleu vif, bien visible même dans l'ombre
});
const lignesPanneau = new THREE.MeshStandardMaterial({ color: 0x0d1f4d, roughness: 0.6 });

// Ajoute un cylindre fin entre deux points A et B (pour les pattes)
function ajouterBarre(parent, a, b, rayon, materiau) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, direction.length(), 8), materiau);
  barre.position.copy(a).add(b).multiplyScalar(0.5);                      // au milieu de A et B
  barre.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); // orientée de A vers B
  parent.add(barre);
}

// Le robot Philae (dimensions avant agrandissement). Le corps commence à y = 0,05.
// hauteursPieds : hauteur de chacun des 3 pieds (y local) : chaque patte a sa propre
// longueur pour toucher la surface, comme un atterrisseur sur un terrain irrégulier.
function creerRobot(hauteursPieds) {
  const robot = new THREE.Group();
  robot.name = 'robot';

  // Corps : une boîte argentée
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.07), argent);
  corps.position.y = 0.075;
  robot.add(corps);

  // Panneaux solaires bleus de chaque côté, un peu relevés, avec des lignes de cellules
  for (const cote of [-1, 1]) {
    const panneau = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.004, 0.065), panneauSolaire);
    panneau.position.set(cote * 0.077, 0.09, 0);
    panneau.rotation.z = cote * 0.15;
    for (const x of [-0.021, 0, 0.021]) {
      const ligne = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.0045, 0.065), lignesPanneau);
      ligne.position.x = x;
      panneau.add(ligne);
    }
    robot.add(panneau);
  }

  // 3 pattes fines, écartées, qui descendent chacune jusqu'à la surface
  ANGLES_PIEDS.forEach((angle, k) => {
    const haut = new THREE.Vector3(Math.cos(angle) * 0.025, 0.05, Math.sin(angle) * 0.025);
    const pied = new THREE.Vector3(Math.cos(angle) * RAYON_PIEDS, hauteursPieds[k], Math.sin(angle) * RAYON_PIEDS);
    ajouterBarre(robot, haut, pied, 0.003, metalSombre);

    const semelle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.003, 12), metalSombre);
    semelle.position.copy(pied);
    robot.add(semelle);
  });

  // Petite antenne sur le dessus
  ajouterBarre(robot, new THREE.Vector3(-0.02, 0.1, -0.02), new THREE.Vector3(-0.02, 0.15, -0.02), 0.0015, metalSombre);
  const boule = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), metalSombre);
  boule.position.set(-0.02, 0.15, -0.02);
  robot.add(boule);

  // Voyant qui clignote (sa lueur est changée par animer())
  const voyant = new THREE.Mesh(
    new THREE.SphereGeometry(0.006, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 0.2 })
  );
  voyant.name = 'voyant';
  voyant.position.set(0.02, 0.103, 0.02);
  robot.add(voyant);

  return robot;
}

// Hauteur de la surface de la comète au point (x, z), ou null si le point est à côté.
// On lance un "rayon" vertical depuis le ciel et on regarde où il touche la comète.
function hauteurSurface(rayon, comete, x, z, yCiel) {
  rayon.set(new THREE.Vector3(x, yCiel, z), new THREE.Vector3(0, -1, 0));
  const touche = rayon.intersectObject(comete, true)[0];
  return touche ? touche.point.y : null;
}

// Cherche où poser le robot (debout) sur le dessus de la comète.
// On essaie une grille de points ; pour chacun on mesure la surface sous le centre
// ET sous les 3 pieds. On garde l'endroit le plus plat (pattes de longueurs proches),
// en préférant le milieu de la comète. Renvoie la position du robot et la hauteur
// de chaque pied, pour que chaque patte touche la surface.
function trouverSiteAtterrissage(comete, boite) {
  const rayon = new THREE.Raycaster();
  const taille = boite.getSize(new THREE.Vector3());
  const yCiel = boite.max.y + 1;
  const ecartPieds = RAYON_PIEDS * ECHELLE_ROBOT;
  let meilleur = null;

  for (let i = 0; i <= 10; i++) {
    for (let j = 0; j <= 10; j++) {
      // la comète est centrée sur x = 0, z = 0 : on cherche dans la moitié centrale
      const x = (i / 10 - 0.5) * taille.x * 0.5;
      const z = (j / 10 - 0.5) * taille.z * 0.5;
      const yCentre = hauteurSurface(rayon, comete, x, z, yCiel);
      if (yCentre === null || yCentre < boite.min.y + taille.y * 0.7) continue; // tout en haut, bien visible

      const yPieds = ANGLES_PIEDS.map((a) =>
        hauteurSurface(rayon, comete, x + Math.cos(a) * ecartPieds, z + Math.sin(a) * ecartPieds, yCiel));
      if (yPieds.includes(null)) continue; // un pied serait dans le vide

      const ecart = Math.max(...yPieds.map((y) => Math.abs(y - yCentre)));
      const score = ecart + 0.15 * Math.hypot(x, z); // plat d'abord, puis proche du centre
      if (!meilleur || score < meilleur.score) {
        // Le bas du corps (y local 0,05) est 2 cm au-dessus du point le plus haut du terrain
        const yMax = Math.max(yCentre, ...yPieds);
        const yRobot = yMax + 0.02 - 0.05 * ECHELLE_ROBOT;
        // Hauteur de chaque pied dans les coordonnées du robot (il s'enfonce de 6 mm)
        const hauteursPieds = yPieds.map((y) => (y - yRobot) / ECHELLE_ROBOT - 0.003);
        meilleur = { score, position: new THREE.Vector3(x, yRobot, z), hauteursPieds };
      }
    }
  }
  return meilleur;
}

// Choisit au hasard des points de la surface tournés vers le haut, d'où partent les poussières.
function choisirPointsDePoussiere(comete, nombre) {
  const points = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  comete.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const positions = mesh.geometry.attributes.position;
    const normales = mesh.geometry.attributes.normal;
    for (let essai = 0; essai < 2000 && points.length < nombre; essai++) {
      const k = Math.floor(Math.random() * positions.count);
      n.fromBufferAttribute(normales, k).transformDirection(mesh.matrixWorld);
      if (n.y < 0.3) continue; // seulement les surfaces tournées vers le haut
      p.fromBufferAttribute(positions, k).applyMatrix4(mesh.matrixWorld);
      // direction : vers l'extérieur et vers le haut
      const direction = n.clone().add(new THREE.Vector3(0, 1, 0)).normalize();
      points.push({ depart: p.clone(), direction });
    }
  });
  return points;
}

export function creerPhilae() {
  const groupe = new THREE.Group();
  groupe.name = 'philae';

  // "comete" : pivot au sol, au centre. Il tourne sur lui-même avec tout ce qu'il contient :
  // la comète, le robot posé dessus et les poussières.
  const pivot = new THREE.Group();
  pivot.name = 'comete';
  groupe.add(pivot);

  // Les poussières : créées tout de suite, cachées jusqu'au chargement de la comète
  const geometriePoussiere = new THREE.SphereGeometry(0.004, 6, 4);
  for (let k = 0; k < NOMBRE_POUSSIERES; k++) {
    const poussiere = new THREE.Mesh(
      geometriePoussiere,
      new THREE.MeshBasicMaterial({ color: 0xd8d2c4, transparent: true, opacity: 0, depthWrite: false })
    );
    poussiere.name = 'poussiere' + k;
    poussiere.visible = false;
    poussiere.userData.decalage = k / NOMBRE_POUSSIERES; // chaque poussière part à un moment différent
    pivot.add(poussiere);
  }

  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-comete';
      conteneur.userData.modeleGlb = 'modeles/comete-leger.glb'; // signale à la galerie un modèle .glb
      conteneur.add(gltf.scene);

      // Gris sombre, aspect rocheux
      gltf.scene.traverse((m) => { if (m.isMesh) m.material = roche; });

      // 1. Mesurer, redimensionner, centrer et poser au sol
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());
      const echelle = Math.min(
        LARGEUR_COMETE / Math.hypot(taille.x, taille.z),
        HAUTEUR_COMETE / taille.y
      );
      conteneur.scale.setScalar(echelle);
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      // Calcule les positions réelles. Le conteneur n'est pas encore dans le pivot :
      // ses coordonnées sont donc directement celles du pivot (même s'il tourne déjà).
      conteneur.updateMatrixWorld(true);
      const boiteFinale = new THREE.Box3().setFromObject(conteneur);

      // 2. Poser le robot sur un endroit plat du dessus
      const site = trouverSiteAtterrissage(conteneur, boiteFinale);
      if (site) {
        const robot = creerRobot(site.hauteursPieds);
        robot.position.copy(site.position); // debout, les 3 pieds sur la surface
        robot.scale.setScalar(ECHELLE_ROBOT);
        pivot.add(robot);
      } else {
        console.warn('[philae] aucun endroit trouvé pour poser le robot');
      }

      // 3. Placer les points de départ des poussières
      const points = choisirPointsDePoussiere(conteneur, NOMBRE_POUSSIERES);
      points.forEach((pt, k) => {
        const poussiere = pivot.getObjectByName('poussiere' + k);
        poussiere.userData.depart = pt.depart;
        poussiere.userData.direction = pt.direction;
        poussiere.position.copy(pt.depart); // à sa place dès le chargement (pas au point 0, sous le sol)
        poussiere.visible = true;
      });

      pivot.add(conteneur);
      return groupe;
    })
    .catch((erreur) => {
      console.error(`[philae] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  return groupe;
}

// Animation : la comète tourne lentement (avec le robot), le voyant clignote,
// des poussières s'échappent de la surface.
export function animer(objet, temps) {
  const comete = objet.getObjectByName('comete');
  if (!comete) return;
  comete.rotation.y = temps * 0.15; // un tour en environ 40 secondes

  // Voyant : un flash court toutes les 1,2 seconde
  const voyant = objet.getObjectByName('voyant');
  if (voyant) voyant.material.emissiveIntensity = (temps % 1.2) < 0.15 ? 4 : 0.2;

  // Poussières : chacune part de la surface, s'éloigne et s'efface, puis recommence
  for (let k = 0; k < NOMBRE_POUSSIERES; k++) {
    const poussiere = comete.getObjectByName('poussiere' + k);
    if (!poussiere || !poussiere.userData.depart) continue;
    const avancement = (temps / DUREE_POUSSIERE + poussiere.userData.decalage) % 1; // de 0 à 1
    poussiere.position.copy(poussiere.userData.depart)
      .addScaledVector(poussiere.userData.direction, avancement * TRAJET_POUSSIERE);
    poussiere.material.opacity = 0.8 * Math.sin(Math.PI * avancement); // apparaît puis s'efface
  }
}
