import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const URL_MODELE = '/assets/models/salle1/exhibition_room.glb';
const URL_HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';
const HAUTEUR = 3.3;

export async function creerSalle1(ctx) {
  const { ressources } = ctx;
  const [gltf, ciel] = await Promise.all([ressources.glb(URL_MODELE), ressources.hdri(URL_HDRI)]);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x171513);
  scene.environment = ressources.environnement(ciel);
  scene.environmentIntensity = 0.45;

  const modele = gltf.scene;
  const boite = new THREE.Box3().setFromObject(modele);
  const taille = boite.getSize(new THREE.Vector3());
  modele.scale.setScalar(HAUTEUR / taille.y);
  modele.updateMatrixWorld(true);
  boite.setFromObject(modele);
  const centre = boite.getCenter(new THREE.Vector3());
  modele.position.set(-centre.x, -boite.min.y, -centre.z);
  modele.traverse((objet) => {
    if (objet.isMesh) objet.castShadow = objet.receiveShadow = false;
  });
  scene.add(modele);

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x39332c, 1.1));
  const lumiere = new THREE.DirectionalLight(0xffead2, 1.25);
  lumiere.position.set(-2, 4.5, 3);
  scene.add(lumiere);

  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 100);
  camera.position.set(0, 1.6, 5.2);
  const controles = new OrbitControls(camera, ctx.renderer.domElement);
  controles.target.set(0, 1.5, 0);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.enablePan = false;
  controles.maxPolarAngle = Math.PI * 0.6;
  controles.enabled = false;
  controles.update();

  return {
    nom: 'salle1',
    scene,
    camera,
    entrer() {
      controles.enabled = true;
      controles.update();
    },
    quitter() {
      controles.enabled = false;
    },
    update(_dt) {
      controles.update();
    },
  };
}
