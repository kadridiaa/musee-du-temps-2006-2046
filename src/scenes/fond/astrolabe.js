import * as THREE from 'three';

const TOUR = Math.PI * 2;

/**
 * Un seul anneau doré fin autour de l'horloge, avec 12 petites graduations
 * pour que sa rotation très lente (une révolution en 100 s) reste perceptible.
 */
export function creerAstrolabe({ rayon, vitesse = 1 }) {
  const groupe = new THREE.Group();
  const or = new THREE.MeshStandardMaterial({ color: 0xd9a74a, metalness: 1, roughness: 0.3, fog: false });

  const anneau = new THREE.Group();
  anneau.add(new THREE.Mesh(new THREE.TorusGeometry(rayon, rayon * 0.008, 8, 200), or));
  const graduation = new THREE.BoxGeometry(rayon * 0.012, rayon * 0.05, rayon * 0.012);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TOUR;
    const g = new THREE.Mesh(graduation, or);
    g.position.set(Math.sin(a) * rayon, Math.cos(a) * rayon, 0);
    g.rotation.z = -a;
    anneau.add(g);
  }
  groupe.add(anneau);

  const omega = TOUR / 100;
  return {
    groupe,
    lumineux: [],
    opaques: [anneau],
    update(dt) {
      anneau.rotation.z += omega * dt * vitesse; // sens inverse des aiguilles
    },
  };
}
