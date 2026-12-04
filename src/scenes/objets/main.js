import * as THREE from 'three';

export const URL_MAIN = '/assets/models/main/main.glb';

// Repères mesurés sur le modèle « Hand Sculpture » (repère de gltf.scene, pose d'origine) :
// main verticale, avant-bras de y = 0 à 0.14, poignet vers y = 0.15, doigts recourbés
// jusqu'à y = 0.607 (côté paume vers −X).
const POIGNET_Y = 0.15;
const HAUT_Y = 0.607;

/** Pose réglable de la main sous le musée (pose d'origine du modèle, main verticale). */
export const POSE_MAIN = {
  hauteur: 0.42, // hauteur poignet → bout des doigts / largeur du musée : une petite main discrète
  lacet: 25, // degrés autour de la verticale : vue de trois-quarts face caméra
  roulis: 0, // degrés : légère inclinaison latérale
  etirement: 2, // l'avant-bras du modèle est très court : on le prolonge vers le bas, il s'efface en fondu
  enfoncement: 0.005, // marge sous le parvis, en hauteurs de musée
};

/** Prolonge l'avant-bras tout droit vers le bas (sous le poignet), sans toucher à la main. */
function prolongerAvantBras(racine, etirement) {
  racine.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  racine.traverse((o) => {
    if (!o.isMesh) return;
    const M = o.matrixWorld.clone();
    const Minv = M.clone().invert();
    const pos = o.geometry.attributes.position;
    const nouvelles = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(M);
      if (p.y < POIGNET_Y) p.y = POIGNET_Y - (POIGNET_Y - p.y) * etirement;
      p.applyMatrix4(Minv).toArray(nouvelles, i * 3);
    }
    o.geometry.setAttribute('position', new THREE.BufferAttribute(nouvelles, 3));
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}

/**
 * Crée la main en marbre, verticale sous le musée (boîte `boiteMusee`, parvis à y = 0) :
 * les doigts et le pouce montent vers le musée et le tiennent par en dessous.
 * Le calage vertical se fait par lancer de rayons sous l'emprise du parvis : le bout
 * de doigt le plus haut touche le dessous du parvis, donc aucun doigt ne traverse le bâtiment.
 */
export function creerMain(gltf, boiteMusee, pose = POSE_MAIN) {
  const modele = gltf.scene;
  modele.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true; // ombre douce du musée sur les doigts
    const m = o.material;
    // Garde le marbre (couleur, normales), en atténuant la brillance.
    m.roughnessMap = null;
    m.roughness = 0.35;
    m.metalness = 0;
    if ('clearcoat' in m) {
      m.clearcoat = 0.08;
      m.clearcoatRoughness = 0.5;
    }
    m.needsUpdate = true;
  });
  prolongerAvantBras(modele, pose.etirement);

  // Fondu du bas de la main : sous le poignet, l'avant-bras devient transparent
  // et se perd dans la mer de nuages (en coordonnées monde, mises à jour par appliquer()).
  const fondu = { haut: { value: 0 }, bas: { value: -1 } };
  modele.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    m.transparent = true;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uFonduHaut = fondu.haut;
      shader.uniforms.uFonduBas = fondu.bas;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
varying float vYMonde;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
vYMonde = (modelMatrix * vec4(transformed, 1.0)).y;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uFonduHaut;
uniform float uFonduBas;
varying float vYMonde;`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
gl_FragColor.a *= smoothstep(uFonduBas, uFonduHaut, vYMonde);`);
    };
  });

  const pivot = new THREE.Group(); // orientation + échelle
  pivot.add(modele);
  const main = new THREE.Group(); // position
  main.add(pivot);
  const taille = boiteMusee.getSize(new THREE.Vector3());
  const centreMusee = boiteMusee.getCenter(new THREE.Vector3());

  // Centre du « bout des doigts » (sommets dans les 15 % du haut), pour le centrer sous le musée.
  function centreDuSommet() {
    const somme = new THREE.Vector3();
    const v = new THREE.Vector3();
    let n = 0;
    modele.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      const versScene = new THREE.Matrix4().copy(modele.matrixWorld).invert().multiply(o.matrixWorld);
      for (let i = 0; i < pos.count; i += 2) {
        v.fromBufferAttribute(pos, i).applyMatrix4(versScene);
        if (v.y > HAUT_Y - (HAUT_Y - POIGNET_Y) * 0.15) {
          somme.add(v.applyMatrix4(modele.matrixWorld));
          n++;
        }
      }
    });
    return somme.divideScalar(Math.max(1, n));
  }

  function appliquer(p) {
    pivot.rotation.set(0, THREE.MathUtils.degToRad(p.lacet), THREE.MathUtils.degToRad(p.roulis));
    pivot.scale.setScalar((taille.x * p.hauteur) / (HAUT_Y - POIGNET_Y));
    main.position.set(0, 0, 0);
    main.updateMatrixWorld(true);

    // Bout des doigts centré sous le musée.
    const sommet = centreDuSommet();
    main.position.x = centreMusee.x - sommet.x;
    main.position.z = centreMusee.z - sommet.z;
    main.updateMatrixWorld(true);

    // Calage vertical : rayons descendants sous l'emprise du parvis (grille 15 × 15).
    const rc = new THREE.Raycaster();
    const bas = new THREE.Vector3(0, -1, 0);
    let haut = -Infinity;
    for (let i = 0; i <= 14; i++) {
      for (let j = 0; j <= 14; j++) {
        const x = THREE.MathUtils.lerp(boiteMusee.min.x, boiteMusee.max.x, i / 14);
        const z = THREE.MathUtils.lerp(boiteMusee.min.z, boiteMusee.max.z, j / 14);
        rc.set(new THREE.Vector3(x, 1000, z), bas);
        const touche = rc.intersectObject(pivot, true)[0];
        if (touche) haut = Math.max(haut, touche.point.y);
      }
    }
    if (haut > -Infinity) main.position.y = boiteMusee.min.y - haut - p.enfoncement * taille.y;
    main.updateMatrixWorld(true);

    // Fondu : opaque au poignet, invisible un peu plus bas.
    const poignet = new THREE.Vector3(0, POIGNET_Y, 0).applyMatrix4(modele.matrixWorld).y;
    const hauteurMain = taille.x * p.hauteur;
    fondu.haut.value = poignet + hauteurMain * 0.1;
    fondu.bas.value = poignet - hauteurMain * 0.45;
    return new THREE.Box3().setFromObject(pivot);
  }

  let boite = appliquer(pose);
  return {
    groupe: main,
    get boite() {
      return boite;
    },
    /** Hauteur du poignet dans le repère du groupe parent (là où la main sort des nuages). */
    poignet() {
      return new THREE.Vector3(0, POIGNET_Y, 0).applyMatrix4(modele.matrixWorld);
    },
    /** Outil de réglage : change la pose (hors prolongement de l'avant-bras) et renvoie la nouvelle boîte. */
    poser(p) {
      boite = appliquer({ ...pose, ...p });
      return boite;
    },
  };
}
