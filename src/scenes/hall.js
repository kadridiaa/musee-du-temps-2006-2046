import * as THREE from 'three';
import { SALLES } from '../data/salles.js';
import { faceSalle } from '../core/toiles.js';

const HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';
const LARGEUR = 14;
const PROFONDEUR = 10;
const HAUTEUR = 4.6;
const Y_CUBE = 1.85;

export async function creerHall(ctx) {
  const { ressources, reduireMouvement } = ctx;
  const ciel = await ressources.hdri(HDRI);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x15120f);
  scene.environment = ressources.environnement(ciel);
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 1.8, 6.8);
  camera.lookAt(0, 1.55, 0);

  // La pièce : sol en marbre, murs en plâtre, plafond.
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR, PROFONDEUR),
    ressources.materiau('Marble012', { repetition: [4, 3], roughness: 0.25 }),
  );
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);

  const platre = ressources.materiau('Plaster001', { repetition: [4, 1.5], color: 0xefe7da });
  const murs = [
    { l: LARGEUR, pos: [0, HAUTEUR / 2, -PROFONDEUR / 2], rot: 0 },
    { l: PROFONDEUR, pos: [-LARGEUR / 2, HAUTEUR / 2, 0], rot: Math.PI / 2 },
    { l: PROFONDEUR, pos: [LARGEUR / 2, HAUTEUR / 2, 0], rot: -Math.PI / 2 },
    { l: LARGEUR, pos: [0, HAUTEUR / 2, PROFONDEUR / 2], rot: Math.PI },
  ];
  for (const m of murs) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m.l, HAUTEUR), platre);
    mesh.position.set(...m.pos);
    mesh.rotation.y = m.rot;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const plafond = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGEUR, PROFONDEUR),
    new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.9 }),
  );
  plafond.rotation.x = Math.PI / 2;
  plafond.position.y = HAUTEUR;
  scene.add(plafond);

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a3026, 0.6));
  const lumiere = new THREE.DirectionalLight(0xfff0dc, 1.6);
  lumiere.position.set(3, HAUTEUR - 0.2, 4);
  lumiere.castShadow = true;
  lumiere.shadow.mapSize.set(1024, 1024);
  Object.assign(lumiere.shadow.camera, { left: -7, right: 7, top: 5, bottom: -3, near: 0.5, far: 15 });
  lumiere.shadow.normalBias = 0.02;
  scene.add(lumiere);

  // Les 4 cubes d'époque, chacun sur un socle, avec un halo de sa couleur.
  const socleMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.4 });
  const cubes = SALLES.map((salle, i) => {
    const x = (i - 1.5) * 2.2;
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1, 32), socleMat);
    socle.position.set(x, 0.5, 0);
    socle.castShadow = socle.receiveShadow = true;
    scene.add(socle);

    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.95),
      new THREE.MeshPhysicalMaterial({
        map: faceSalle(salle),
        roughness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        emissive: salle.couleur,
        emissiveIntensity: 0.08,
      }),
    );
    cube.position.set(x, Y_CUBE, 0);
    cube.rotation.y = Math.PI / 5;
    cube.castShadow = true;
    cube.userData.salle = salle;
    scene.add(cube);

    const halo = new THREE.PointLight(salle.couleur, 2.5, 3.2, 1.6);
    halo.position.set(x, Y_CUBE - 0.9, 0.6);
    scene.add(halo);
    return cube;
  });

  let survole = null;

  function mettreEnAvant(cube) {
    survole = cube;
    for (const c of cubes) c.material.emissiveIntensity = c === cube ? 0.35 : 0.08;
  }

  function choisir(salle) {
    ctx.annoncer(`Salle ${salle.numero} · ${salle.nom} : ouverture prochaine.`);
  }

  const toucher = (raycaster) => raycaster.intersectObjects(cubes, false)[0]?.object ?? null;

  return {
    nom: 'hall',
    scene,
    camera,

    entrer() {
      mettreEnAvant(null);
    },

    update(dt, t) {
      cubes.forEach((c, i) => {
        const echelle = THREE.MathUtils.damp(c.scale.x, c === survole ? 1.12 : 1, 10, dt);
        c.scale.setScalar(echelle);
        if (reduireMouvement) return;
        c.rotation.y += dt * 0.35;
        c.position.y = Y_CUBE + Math.sin(t * 1.2 + i) * 0.08;
      });
    },

    survol(raycaster) {
      const cube = toucher(raycaster);
      mettreEnAvant(cube);
      return cube !== null;
    },

    clic(raycaster) {
      const cube = toucher(raycaster);
      if (cube) choisir(cube.userData.salle);
    },

    /** Pour la navigation au clavier depuis la liste HTML. */
    mettreEnAvantSalle(numero) {
      mettreEnAvant(cubes.find((c) => c.userData.salle.numero === numero) ?? null);
    },
    choisir,
  };
}
