import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Cœur artificiel Carmat 2013 : première implantation d'un cœur artificiel total Carmat.
//
// Modèle 3D : « Realistic Human Heart » par neshallads, licence CC-BY 4.0
// (voir inventions/CREDITS.md). Fichier : inventions/modeles/coeur-leger.glb.
// Pour montrer que le cœur est ARTIFICIEL, on ajoute des éléments mécaniques
// en formes de base : deux tubes en métal argenté en haut (à la place de l'aorte),
// un anneau métallique fin autour du cœur et une fine ligne dorée lumineuse.

const URL_MODELE = new URL('./modeles/coeur-leger.glb', import.meta.url).href;

// Dimensions (en mètres)
const HAUTEUR_COEUR = 0.6;    // hauteur du cœur (sans les tubes)
const HAUTEUR_ANNEAU = 0.3;   // l'anneau entoure le cœur à mi-hauteur
const RAYON_ANNEAU = 0.29;    // un peu plus large que le cœur, même quand il bat

// Battement : un cycle par seconde (60 battements par minute)
const DUREE_CYCLE = 1.0;
const AMPLEUR = 0.06;         // le cœur grossit jusqu'à 6 %

const chargeur = new GLTFLoader();

// Matériaux partagés
// Remarque : un métal "pur" (metalness 1) ne fait que refléter son environnement.
// Sans environnement dans la scène, il paraît noir : on garde donc 0,6 pour
// qu'il paraisse argenté avec de simples lumières.
const metal = new THREE.MeshStandardMaterial({
  color: 0xe4e8ec,
  metalness: 0.6,  // aspect métallique
  roughness: 0.25, // poli, brillant
});

// Crée un tube métallique avec une bague au bout, et le range dans "parent".
// (x, z) : position à la base ; inclinaison : penché vers l'extérieur (en radians)
function ajouterTube(parent, x, z, inclinaison, rayon) {
  const LONGUEUR = 0.3;
  const tube = new THREE.Group();
  tube.position.set(x, 0.5, z);   // la base est enfoncée dans le haut du cœur
  tube.rotation.z = inclinaison;

  const corps = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, LONGUEUR, 24), metal);
  corps.position.y = LONGUEUR / 2;   // le cylindre part de la base vers le haut
  tube.add(corps);

  // Bague de raccord au bout du tube
  const bague = new THREE.Mesh(new THREE.TorusGeometry(rayon, rayon * 0.25, 12, 32), metal);
  bague.rotation.x = Math.PI / 2;
  bague.position.y = LONGUEUR - rayon * 0.25;
  tube.add(bague);

  parent.add(tube);
}

export function creerCarmat() {
  const groupe = new THREE.Group();
  groupe.name = 'carmat';

  // "coeur" : pivot posé au sol, au centre. Il grossit depuis le sol à chaque
  // battement, donc le cœur reste posé. Les tubes sont dedans : ils battent avec lui.
  const pivot = new THREE.Group();
  pivot.name = 'coeur';
  groupe.add(pivot);

  // --- Les deux tubes (à la place de l'aorte) ---
  ajouterTube(pivot, -0.05, 0.0, 0.25, 0.035);
  ajouterTube(pivot, 0.06, -0.02, -0.2, 0.03);

  // --- L'anneau métallique fin autour du cœur (immobile) ---
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(RAYON_ANNEAU, 0.01, 12, 96), metal);
  anneau.rotation.x = Math.PI / 2;   // couché à l'horizontale
  anneau.position.y = HAUTEUR_ANNEAU;
  groupe.add(anneau);

  // --- La fine ligne dorée lumineuse, collée sur l'extérieur de l'anneau ---
  const ligne = new THREE.Mesh(
    new THREE.TorusGeometry(RAYON_ANNEAU + 0.012, 0.004, 8, 96),
    new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.6,
      roughness: 0.3,
      emissive: 0xffc23a,
      emissiveIntensity: 0.15, // changé à chaque battement par animer()
    })
  );
  ligne.name = 'ligne-doree';
  ligne.rotation.x = Math.PI / 2;
  ligne.position.y = HAUTEUR_ANNEAU;
  groupe.add(ligne);

  // --- Le cœur : chargé depuis le fichier .glb ---
  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-coeur';
      conteneur.userData.modeleGlb = 'modeles/coeur-leger.glb'; // signale à la galerie un modèle .glb
      conteneur.add(gltf.scene);

      // 1. Mesurer le modèle tel qu'il est dans le fichier
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());

      // 2. Redimensionner : le cœur mesure HAUTEUR_COEUR de haut
      const echelle = HAUTEUR_COEUR / taille.y;
      conteneur.scale.setScalar(echelle);

      // 3. Centrer (x = 0, z = 0) et poser au sol (le bas à y = 0)
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      pivot.add(conteneur);
      return groupe;
    })
    .catch((erreur) => {
      console.error(`[carmat] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  return groupe;
}

// Une "bosse" en cloche : vaut 1 au moment "centre", puis retombe vite à 0.
function bosse(phase, centre, largeur) {
  const d = (phase - centre) / largeur;
  return Math.exp(-d * d);
}

// Animation : battement réaliste "boum-boum… pause".
// Chaque cycle contient deux pulsations rapprochées (la 2e plus faible), puis une pause.
export function animer(objet, temps) {
  const phase = (temps % DUREE_CYCLE) / DUREE_CYCLE; // de 0 à 1, puis recommence
  const battement = bosse(phase, 0.1, 0.05) + 0.6 * bosse(phase, 0.3, 0.06); // entre 0 et 1 environ

  const coeur = objet.getObjectByName('coeur');
  if (coeur) {
    const echelle = 1 + AMPLEUR * battement;
    coeur.scale.set(echelle, echelle, echelle);
  }

  // La ligne dorée s'illumine à chaque pulsation
  const ligne = objet.getObjectByName('ligne-doree');
  if (ligne) ligne.material.emissiveIntensity = 0.15 + 2.85 * battement;
}
