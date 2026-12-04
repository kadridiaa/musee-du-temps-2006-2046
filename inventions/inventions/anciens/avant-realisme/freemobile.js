import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Free Mobile 2012 : arrivée du forfait mobile à 2 € par mois.
//
// Modèle 3D : « Low Poly Mobile Phone » par k., licence CC-BY 4.0 (voir inventions/CREDITS.md).
// L'écran d'origine est remplacé par un écran lumineux qui affiche « 2 € ».
// Des ondes réseau (anneaux) sortent du haut du téléphone, en boucle.

// Adresse du modèle, calculée à partir de l'emplacement de CE fichier
const URL_MODELE = new URL('./modeles/smartphone.glb', import.meta.url).href;

// Nom de la pièce "écran" dans le fichier .glb (trouvé en inspectant le modèle)
const NOM_ECRAN = 'Phone_Case_PhoneFace_Mat_0';

// Dans le fichier, le téléphone est penché à 45° (écran tourné vers le haut).
// Une rotation de +45° autour de l'axe x le met debout, écran vers l'avant (+z).
const REDRESSEMENT_X = Math.PI / 4;

// Hauteur du téléphone (en mètres). On laisse de la place au-dessus pour les ondes.
const HAUTEUR_TEL = 0.7;

// Ondes réseau
const NOMBRE_ONDES = 3;
const RAYON_DEPART = 0.03;  // rayon d'une onde quand elle sort du téléphone
const RAYON_FIN = 0.3;      // rayon quand elle a disparu
const MONTEE = 0.2;         // hauteur parcourue au-dessus du téléphone
const DUREE_ONDE = 2.4;     // secondes pour qu'une onde fasse tout son trajet

const chargeur = new GLTFLoader();

// Dessine l'écran "2 €" sur un canvas, transformé en texture.
// Format 1 × 2 (comme l'écran du téléphone).
function creerTextureEcran() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Fond : dégradé bleu nuit
  const degrade = ctx.createLinearGradient(0, 0, 0, canvas.height);
  degrade.addColorStop(0, '#0d2b52');
  degrade.addColorStop(1, '#04101f');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Petites barres de réseau, en haut à droite
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const h = 14 + i * 10;
    ctx.fillRect(400 + i * 20, 70 - h, 12, h);
  }

  // "2 €" en très grand, au centre
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 260px system-ui, sans-serif';
  ctx.fillText('2 €', canvas.width / 2, canvas.height * 0.45);

  // "par mois" en dessous
  ctx.fillStyle = '#9fd4ff';
  ctx.font = '64px system-ui, sans-serif';
  ctx.fillText('par mois', canvas.width / 2, canvas.height * 0.62);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // couleurs fidèles
  return texture;
}

export function creerFreeMobile() {
  const groupe = new THREE.Group();
  groupe.name = 'freemobile';

  // --- Les ondes réseau : créées tout de suite (elles ne dépendent pas du modèle) ---
  const geometrieOnde = new THREE.TorusGeometry(1, 0.04, 8, 64); // rayon 1, agrandi par scale
  for (let k = 0; k < NOMBRE_ONDES; k++) {
    // Un matériau par onde, car chacune a sa propre transparence
    const materiau = new THREE.MeshBasicMaterial({
      color: 0x6fd3ff,
      transparent: true,
      depthWrite: false, // évite que les anneaux transparents se cachent entre eux
    });
    const onde = new THREE.Mesh(geometrieOnde, materiau);
    onde.name = 'onde' + k;
    onde.rotation.x = Math.PI / 2; // anneau couché à l'horizontale
    groupe.add(onde);
  }
  placerOndes(groupe, 0);

  // --- Le téléphone : chargé depuis le fichier .glb ---
  groupe.userData.chargement = chargeur.loadAsync(URL_MODELE)
    .then((gltf) => {
      // conteneur : sert à redimensionner et placer le modèle
      const conteneur = new THREE.Group();
      conteneur.name = 'modele-telephone';
      conteneur.userData.modeleGlb = 'modeles/smartphone.glb'; // signale à la galerie un modèle .glb

      // redressement : met le téléphone debout, écran vers l'avant
      const redressement = new THREE.Group();
      redressement.rotation.x = REDRESSEMENT_X;
      redressement.add(gltf.scene);
      conteneur.add(redressement);
      conteneur.updateMatrixWorld(true); // calcule les positions réelles de toutes les pièces

      // 1. Remplacer l'écran d'origine (noir) par notre écran lumineux "2 €"
      const ecranOrigine = conteneur.getObjectByName(NOM_ECRAN);
      if (ecranOrigine) {
        const boiteEcran = new THREE.Box3().setFromObject(ecranOrigine);
        const tailleEcran = boiteEcran.getSize(new THREE.Vector3());
        const centreEcran = boiteEcran.getCenter(new THREE.Vector3());
        ecranOrigine.removeFromParent();

        const ecran = new THREE.Mesh(
          new THREE.PlaneGeometry(tailleEcran.x, tailleEcran.y),
          // MeshBasicMaterial : ne dépend pas des lumières, l'écran a l'air allumé
          new THREE.MeshBasicMaterial({ map: creerTextureEcran(), toneMapped: false })
        );
        ecran.name = 'ecran';
        // Posé juste devant la place de l'ancien écran
        ecran.position.set(centreEcran.x, centreEcran.y, boiteEcran.max.z + 0.001);
        conteneur.add(ecran);
      } else {
        console.warn(`[freemobile] pièce "${NOM_ECRAN}" introuvable : écran non remplacé`);
      }

      // 2. Redimensionner : le téléphone mesure HAUTEUR_TEL de haut
      const boite = new THREE.Box3().setFromObject(conteneur);
      const taille = boite.getSize(new THREE.Vector3());
      const centre = boite.getCenter(new THREE.Vector3());
      const echelle = HAUTEUR_TEL / taille.y;
      conteneur.scale.setScalar(echelle);

      // 3. Centrer (x = 0, z = 0) et poser au sol (le bas à y = 0)
      conteneur.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle);

      groupe.add(conteneur);
      return groupe;
    })
    .catch((erreur) => {
      console.error(`[freemobile] impossible de charger le modèle ${URL_MODELE} :`, erreur);
      return groupe;
    });

  return groupe;
}

// Place les ondes pour un temps donné.
// Chaque onde suit un cycle : elle sort du haut du téléphone, monte,
// s'agrandit et s'efface, puis recommence. Les ondes sont décalées entre elles.
function placerOndes(objet, temps) {
  for (let k = 0; k < NOMBRE_ONDES; k++) {
    const onde = objet.getObjectByName('onde' + k);
    if (!onde) continue;

    // avancement : de 0 (sortie) à 1 (disparue), puis retour à 0
    const avancement = (temps / DUREE_ONDE + k / NOMBRE_ONDES) % 1;

    const rayon = RAYON_DEPART + avancement * (RAYON_FIN - RAYON_DEPART);
    onde.scale.set(rayon, rayon, rayon);
    onde.position.y = HAUTEUR_TEL + 0.02 + avancement * MONTEE;

    // Apparaît vite au début, puis s'efface doucement
    const apparition = Math.min(1, avancement * 6);
    onde.material.opacity = 0.9 * apparition * (1 - avancement);
  }
}

// Animation : les ondes réseau sortent du haut du téléphone, en boucle
export function animer(objet, temps) {
  placerOndes(objet, temps);
}
