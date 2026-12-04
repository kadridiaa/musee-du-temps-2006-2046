import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Prix Nobel 2008 : découverte du VIH (virus de l'immunodéficience humaine).
//
// Modèle 3D : « HIV » par 3D_UTPL, licence CC-BY 4.0 (voir inventions/CREDITS.md).
// Fichier allégé : inventions/modeles/hiv-leger.glb (l'original est hiv.glb).
//
// L'ancienne version en formes simples est gardée dans inventions/anciens/vih-formes-simples.js.

// Adresse du modèle, calculée à partir de l'emplacement de CE fichier :
// elle reste juste même si le musée importe vih.js depuis un autre dossier.
const URL_MODELE = new URL('./modeles/hiv-leger.glb', import.meta.url).href;

// Taille visée (en mètres). On garde une marge sous 1 m car la pulsation
// grossit le virus jusqu'à 5 % : 0,9 × 1,05 = 0,945 m, donc toujours < 1 m.
const TAILLE_MAX = 0.9;

// Un seul chargeur, partagé par tous les virus créés
const chargeur = new GLTFLoader();

export function creerVih() {
  const groupe = new THREE.Group();
  groupe.name = 'vih';

  // "virus" : pivot posé au sol (y = 0), au centre. C'est lui qu'on fait tourner
  // et pulser : comme il grossit depuis le sol, le virus reste toujours posé.
  const pivot = new THREE.Group();
  pivot.name = 'virus';
  groupe.add(pivot);

  // Le chargement prend un peu de temps : on renvoie le groupe TOUT DE SUITE
  // (vide au début), et le modèle apparaît dedans dès qu'il est chargé.
  // groupe.userData.chargement est une promesse : on peut l'attendre si on veut
  // savoir quand le modèle est prêt (la galerie s'en sert pour vérifier les règles).
  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      // On range le modèle dans un "conteneur" qu'on peut redimensionner et déplacer
      // sans toucher aux réglages internes du fichier .glb.
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-vih';
      conteneur.userData.modeleGlb = 'modeles/hiv-leger.glb'; // signale à la galerie un modèle .glb
      conteneur.add(gltf.scene);

      // 1. Mesurer le modèle tel qu'il est dans le fichier
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());

      // 2. Redimensionner. Le virus tourne sur lui-même : en largeur, on prend
      //    la diagonale (x, z) pour qu'il tienne dans le cube quel que soit l'angle.
      const encombrement = Math.max(taille.y, Math.hypot(taille.x, taille.z));
      const echelle = TAILLE_MAX / encombrement;
      conteneur.scale.setScalar(echelle);

      // 3. Centrer (x = 0, z = 0) et poser au sol (le bas à y = 0)
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      pivot.add(conteneur);
      return groupe;
    })
    .catch((erreur) => {
      // Si le fichier est introuvable, on l'écrit dans la console (F12) au lieu de planter.
      console.error(`[vih] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  return groupe;
}

// Animation : rotation lente autour de l'axe vertical + légère pulsation.
// Elle marche aussi avant la fin du chargement (le pivot est simplement vide).
export function animer(objet, temps) {
  const virus = objet.getObjectByName('virus');
  if (!virus) return;

  virus.rotation.y = temps * 0.3; // environ un tour toutes les 20 secondes

  // Pulsation douce : la taille oscille entre 1 et 1,05
  const echelle = 1.025 + 0.025 * Math.sin(temps * 2);
  virus.scale.set(echelle, echelle, echelle);
}
