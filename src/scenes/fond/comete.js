import * as THREE from 'three';

const NB_TRAINEE = 48;
const DUREE = 2.6;
const alea = (min, max) => min + Math.random() * (max - min);

function spriteTete() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(190,240,255,0.6)');
  g.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Petite comète avec traînée qui traverse le ciel toutes les 20 à 30 s. */
export function creerComete() {
  const groupe = new THREE.Group();

  const positions = new Float32Array(NB_TRAINEE * 3);
  const couleurs = new Float32Array(NB_TRAINEE * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  const trainee = new THREE.Line(
    geo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  trainee.frustumCulled = false;

  const tete = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)),
    new THREE.PointsMaterial({
      map: spriteTete(),
      size: 3,
      color: new THREE.Color(1.6, 1.8, 2.0),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  tete.frustumCulled = false;
  groupe.add(trainee, tete);
  groupe.visible = false;

  let attente = alea(6, 10); // la première arrive assez vite
  let vol = null;
  const historique = [];
  const p = new THREE.Vector3();
  const droite = new THREE.Vector3();
  const haut = new THREE.Vector3();
  const avant = new THREE.Vector3();

  return {
    groupe,
    update(dt, camera) {
      if (!vol) {
        attente -= dt;
        if (attente > 0) return;
        // Trajectoire dans le haut du ciel, calculée par rapport à la vue actuelle.
        camera.matrixWorld.extractBasis(droite, haut, avant);
        avant.negate();
        const sens = Math.random() < 0.5 ? 1 : -1;
        const centre = camera.position.clone().addScaledVector(avant, 160).addScaledVector(haut, alea(45, 65));
        vol = {
          t: 0,
          depart: centre.clone().addScaledVector(droite, -100 * sens).addScaledVector(haut, alea(5, 15)),
          arrivee: centre.clone().addScaledVector(droite, 100 * sens).addScaledVector(haut, -alea(15, 30)),
        };
        historique.length = 0;
        groupe.visible = true;
      }
      vol.t += dt / DUREE;
      const k = Math.min(vol.t, 1);
      p.lerpVectors(vol.depart, vol.arrivee, k);
      if (vol.t <= 1) historique.unshift(p.clone());
      else historique.pop(); // la traînée se résorbe après le passage
      if (historique.length > NB_TRAINEE) historique.length = NB_TRAINEE;

      tete.geometry.attributes.position.setXYZ(0, p.x, p.y, p.z);
      tete.geometry.attributes.position.needsUpdate = true;
      tete.visible = vol.t <= 1;
      for (let i = 0; i < NB_TRAINEE; i++) {
        const h = historique[Math.min(i, historique.length - 1)] ?? p;
        positions.set([h.x, h.y, h.z], i * 3);
        const f = i < historique.length ? (1 - i / NB_TRAINEE) ** 2 : 0;
        couleurs.set([0.7 * f * 1.6, 0.95 * f * 1.6, 1.0 * f * 1.6], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;

      if (vol.t > 1 && historique.length === 0) {
        vol = null;
        groupe.visible = false;
        attente = alea(20, 30);
      }
    },
  };
}
