import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const HAUTEUR_YEUX = 1.6;
const MARGE_MURS = 0.35; // la caméra reste à cette distance des murs, du sol et du plafond

/**
 * Prépare une pièce (modèle .glb) : mise à l'échelle (`echelle` = 0.01 pour un modèle en
 * centimètres), centrage en x/z, sol à y = 0. Renvoie sa boîte et le volume où la caméra
 * a le droit d'aller.
 */
export function preparerPiece(modele, echelle = 1) {
  modele.scale.setScalar(echelle);
  modele.position.set(0, 0, 0);
  modele.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(modele);
  const centre = boite.getCenter(new THREE.Vector3());
  modele.position.set(-centre.x, -boite.min.y, -centre.z);
  modele.updateMatrixWorld(true);
  modele.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = false;
  });
  boite.setFromObject(modele);
  const volume = boite.clone().expandByScalar(-MARGE_MURS);
  return { boite, volume };
}

/** OrbitControls d'intérieur : pas de déplacement latéral, zoom et angle vertical bornés. */
export function creerControlesPiece(camera, element, { minDistance = 1, maxDistance = 5 } = {}) {
  const c = new OrbitControls(camera, element);
  c.enableDamping = true;
  c.dampingFactor = 0.08;
  c.enablePan = false;
  c.rotateSpeed = 0.5;
  c.minDistance = minDistance;
  c.maxDistance = maxDistance;
  c.minPolarAngle = THREE.MathUtils.degToRad(55); // pas de vue plongeante sur le plafond
  c.maxPolarAngle = THREE.MathUtils.degToRad(100); // ni par-dessous le sol
  c.enabled = false;
  return c;
}

/** Ramène la caméra dans la pièce si les contrôles l'ont fait sortir. */
export function garderDansPiece(camera, controles, volume) {
  if (volume.containsPoint(camera.position)) return;
  volume.clampPoint(camera.position, camera.position);
  camera.lookAt(controles.target);
}

/** Lumières d'intérieur douces + reflets de l'HDRI. */
export function eclairerPiece(scene, boite, environnement) {
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a3026, 1.0));
  const lumiere = new THREE.DirectionalLight(0xfff0dc, 1.2);
  lumiere.position.set(2, boite.max.y, 3);
  scene.add(lumiere);
  if (environnement) {
    scene.environment = environnement;
    scene.environmentIntensity = 0.5;
  }
}

/** Libère géométries, matériaux et textures d'une scène (sauf l'environnement partagé). */
export function libererScene(scene) {
  const environnement = scene.environment;
  scene.traverse((o) => {
    o.geometry?.dispose();
    const materiaux = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of materiaux) {
      for (const v of Object.values(m)) if (v?.isTexture && v !== environnement) v.dispose();
      m.dispose();
    }
  });
  scene.clear();
}
