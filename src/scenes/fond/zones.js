import * as THREE from 'three';

// Zones interdites à l'écran pour les éléments du fond (souvenirs, pages de calendrier).
// Chaque zone est une fonction (camera) → rectangle en coordonnées normalisées {x0, y0, x1, y1}.

const RIEN = { x0: 9, x1: 9, y0: 9, y1: 9 }; // hors écran : n'interdit rien

/**
 * Rectangle écran d'une boîte 3D (ex. le musée entier, parvis compris).
 * `parent` (facultatif) : objet dont la transformation s'applique à la boîte (ex. le groupe qui « respire »).
 */
export function zoneBoite(boite, marge = 0.02, parent = null) {
  const coins = Array.from({ length: 8 }, () => new THREE.Vector3());
  return (camera) => {
    const { min, max } = boite;
    let i = 0;
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          coins[i].set(x, y, z);
          if (parent) coins[i].applyMatrix4(parent.matrixWorld);
          coins[i++].project(camera);
        }
      }
    }
    return {
      x0: Math.min(...coins.map((c) => c.x)) - marge,
      x1: Math.max(...coins.map((c) => c.x)) + marge,
      y0: Math.min(...coins.map((c) => c.y)) - marge,
      y1: Math.max(...coins.map((c) => c.y)) + marge,
    };
  };
}

/** Rectangle écran d'un disque face caméra (ex. l'horloge et son anneau). */
export function zoneDisque(centre, rayon) {
  const droite = new THREE.Vector3();
  const haut = new THREE.Vector3();
  return (camera) => {
    droite.setFromMatrixColumn(camera.matrixWorld, 0);
    haut.setFromMatrixColumn(camera.matrixWorld, 1);
    const c = centre.clone().project(camera);
    const rx = Math.abs(centre.clone().addScaledVector(droite, rayon).project(camera).x - c.x);
    const ry = Math.abs(centre.clone().addScaledVector(haut, rayon).project(camera).y - c.y);
    return c.z > 1 ? RIEN : { x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry };
  };
}

/** Rectangle écran d'un élément HTML (ex. le titre, le bouton « Entrer »). */
export function zoneDom(selecteur, marge = 0.03) {
  return () => {
    const el = document.querySelector(selecteur);
    const r = el?.getBoundingClientRect();
    if (!r || r.width === 0) return RIEN;
    return {
      x0: (r.left / innerWidth) * 2 - 1 - marge,
      x1: (r.right / innerWidth) * 2 - 1 + marge,
      y0: 1 - (r.bottom / innerHeight) * 2 - marge,
      y1: 1 - (r.top / innerHeight) * 2 + marge,
    };
  };
}

/** Écart entre deux rectangles écran (négatif s'ils se chevauchent). */
export function ecart(a, b) {
  return Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1);
}

/** 1 = loin de toute zone, 0 = dans une zone (fondu sur `douceur` en NDC). */
export function facteurAutorise(rect, zones, douceur = 0.08) {
  let f = 1;
  for (const z of zones) f *= THREE.MathUtils.smoothstep(ecart(rect, z), 0, douceur);
  return f;
}
