import * as THREE from 'three';

const ROMAINS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const TOUR = Math.PI * 2;

/**
 * Texture laiton avec les chiffres romains, pensée pour une RingGeometry
 * (ses UV sont planaires : le bord extérieur de l'anneau touche le bord du canvas).
 */
function texturePlateau(rayonChiffres) {
  const taille = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(512, 512, 300, 512, 512, 512);
  g.addColorStop(0, '#8a6424');
  g.addColorStop(0.7, '#c99a45');
  g.addColorStop(1, '#a87a30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, taille, taille);
  ctx.fillStyle = '#3a2810';
  ctx.font = '600 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rho = rayonChiffres * 512;
  ROMAINS.forEach((chiffre, i) => {
    const a = (i / 12) * TOUR;
    ctx.save();
    ctx.translate(512 + rho * Math.sin(a), 512 - rho * Math.cos(a));
    ctx.rotate(a);
    ctx.fillText(chiffre, 0, 0);
    ctx.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Astrolabe de trois anneaux autour de l'horloge.
 * `rayon` = rayon du plus grand anneau ; `vitesse` divise les rotations (mouvement réduit).
 */
export function creerAstrolabe({ rayon, vitesse = 1 }) {
  const groupe = new THREE.Group();

  // Anneau 1 : plateau en laiton gravé de chiffres romains.
  const r1Ext = rayon * 0.84;
  const r1Int = rayon * 0.71;
  const laiton = new THREE.MeshStandardMaterial({
    map: texturePlateau((r1Ext + r1Int) / 2 / r1Ext),
    metalness: 1,
    roughness: 0.35,
    side: THREE.DoubleSide,
    fog: false,
  });
  const anneau1 = new THREE.Group();
  anneau1.add(new THREE.Mesh(new THREE.RingGeometry(r1Int, r1Ext, 128, 1), laiton));
  const bordure = new THREE.MeshStandardMaterial({ color: 0xc99a45, metalness: 1, roughness: 0.3, fog: false });
  for (const r of [r1Int, r1Ext]) anneau1.add(new THREE.Mesh(new THREE.TorusGeometry(r, rayon * 0.008, 8, 160), bordure));
  groupe.add(anneau1);

  // Anneau 2 : fin anneau hologramme cyan, incliné, qui précesse autour de la verticale.
  const holo = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.25, 1.6, 2.2), // > 1 : seuil de bloom
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const pivot2 = new THREE.Group();
  const anneau2 = new THREE.Group();
  anneau2.add(new THREE.Mesh(new THREE.TorusGeometry(rayon * 0.9, rayon * 0.005, 6, 220), holo));
  for (let i = 0; i < 3; i++) {
    // trois nœuds lumineux pour que la rotation se voie
    const a = (i / 3) * TOUR;
    const noeud = new THREE.Mesh(new THREE.SphereGeometry(rayon * 0.014, 12, 8), holo);
    noeud.position.set(Math.cos(a) * rayon * 0.9, Math.sin(a) * rayon * 0.9, 0);
    anneau2.add(noeud);
  }
  anneau2.rotation.x = 1.15;
  anneau2.rotation.z = 0.35;
  pivot2.add(anneau2);
  groupe.add(pivot2);

  // Anneau 3 : pointillés dorés (un sur cinq plus gros) qui tournent dans le sens inverse des aiguilles.
  const nbPoints = 96;
  const or = new THREE.MeshStandardMaterial({ color: 0xe7b85a, metalness: 0.8, roughness: 0.3, emissive: 0x6b4a10, fog: false });
  const points = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), or, nbPoints);
  const m = new THREE.Matrix4();
  for (let i = 0; i < nbPoints; i++) {
    const a = (i / nbPoints) * TOUR;
    const s = rayon * (i % 5 === 0 ? 0.013 : 0.007);
    m.compose(
      new THREE.Vector3(Math.cos(a) * rayon, Math.sin(a) * rayon, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(s, s, s),
    );
    points.setMatrixAt(i, m);
  }
  const anneau3 = new THREE.Group();
  anneau3.add(points);
  groupe.add(anneau3);

  // Une révolution toutes les 60 à 120 s.
  const omega1 = TOUR / 110;
  const omega2 = TOUR / 75;
  const omega3 = TOUR / 90;

  return {
    groupe,
    /** Éléments qui brillent (bloom). */
    lumineux: [pivot2],
    /** Éléments à masquer en noir dans la passe de bloom. */
    opaques: [anneau1, anneau3],
    update(dt) {
      anneau1.rotation.z -= omega1 * dt * vitesse; // sens horaire
      pivot2.rotation.y += omega2 * dt * vitesse; // autre axe
      anneau3.rotation.z += omega3 * dt * vitesse; // sens inverse des aiguilles
    },
  };
}
