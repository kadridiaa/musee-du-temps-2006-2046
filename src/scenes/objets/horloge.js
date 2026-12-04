import * as THREE from 'three';
import { anglesHorloge, rotationAiguille } from '../../logic/horloge.js';

export const URL_HORLOGE = '/assets/models/horloge/wall_clock.glb';

/**
 * Prépare la grande horloge : chaque aiguille est rattachée à un pivot placé au
 * centre du cadran, et on mesure vers où pointe sa pointe au repos.
 * `diametre` en unités de scène ; le cadran regarde vers +Z.
 */
export function creerHorloge(gltf, { diametre, position }) {
  const racine = gltf.scene.clone(true);
  const brut = new THREE.Box3().setFromObject(racine).getSize(new THREE.Vector3());
  racine.scale.setScalar(diametre / Math.max(brut.x, brut.y));
  racine.position.copy(position);
  racine.updateMatrixWorld(true);

  const cadran = racine.getObjectByName('wall_clock');
  const centre = racine.worldToLocal(new THREE.Box3().setFromObject(cadran).getCenter(new THREE.Vector3()));

  const aiguilles = {};
  for (const [cle, nom] of [['heures', 'hours_hand'], ['minutes', 'minute_hand'], ['secondes', 'second_hand']]) {
    const aiguille = racine.getObjectByName(`wall_clock_${nom}`);
    const pivot = new THREE.Object3D();
    pivot.position.set(centre.x, centre.y, 0);
    racine.add(pivot);
    pivot.updateMatrixWorld(true);
    pivot.attach(aiguille);

    // Sommet le plus éloigné du centre = la pointe de l'aiguille.
    const versPivot = new THREE.Matrix4();
    const v = new THREE.Vector3();
    let max = -1;
    let angleRepos = 0;
    aiguille.updateMatrixWorld(true);
    aiguille.traverse((o) => {
      if (!o.isMesh) return;
      versPivot.copy(pivot.matrixWorld).invert().multiply(o.matrixWorld);
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(versPivot);
        const d = v.x * v.x + v.y * v.y;
        if (d > max) {
          max = d;
          angleRepos = Math.atan2(v.y, v.x);
        }
      }
    });
    aiguilles[cle] = { pivot, angleRepos };
  }

  return {
    racine,
    /** L'horloge tourne à l'envers : anomalie n°1 du musée. */
    mettreAJour(date = new Date()) {
      const angles = anglesHorloge(date);
      for (const [cle, { pivot, angleRepos }] of Object.entries(aiguilles)) {
        pivot.rotation.z = rotationAiguille(angles[cle], angleRepos);
      }
    },
  };
}
