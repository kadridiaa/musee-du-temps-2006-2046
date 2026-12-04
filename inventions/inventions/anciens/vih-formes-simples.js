import * as THREE from 'three';

// Prix Nobel 2008 : découverte du VIH (virus de l'immunodéficience humaine).
// Le virus est représenté par une sphère rouge sombre hérissée de petits cônes
// (les protéines de surface qui lui permettent de s'accrocher aux cellules).

// Dimensions (en mètres)
const RAYON_SPHERE = 0.3;  // rayon de la boule du virus
const HAUTEUR_CONE = 0.09; // longueur d'un pic
const RAYON_CONE = 0.03;   // largeur de la base d'un pic
const ENFONCEMENT = 0.01;  // le pic rentre un peu dans la sphère pour ne pas "flotter"
const NOMBRE_CONES = 20;

// Distance entre le centre du virus et la pointe d'un pic
const RAYON_TOTAL = RAYON_SPHERE + HAUTEUR_CONE - ENFONCEMENT;

export function creerVih() {
  const groupe = new THREE.Group();
  groupe.name = 'vih';

  // "pivot" : son origine est au sol, juste sous la pointe du pic du bas.
  // On le fait tourner (autour de l'axe vertical) et grossir depuis ce point :
  // ainsi le virus reste toujours posé au sol pendant l'animation.
  const pivot = new THREE.Group();
  pivot.name = 'virus';
  groupe.add(pivot);

  // "corps" : contient la sphère et les pics, centré à la hauteur RAYON_TOTAL
  const corps = new THREE.Group();
  corps.position.y = RAYON_TOTAL;
  pivot.add(corps);

  // La sphère rouge sombre
  const materiauSphere = new THREE.MeshStandardMaterial({
    color: 0x7a1020,
    roughness: 0.6,
    metalness: 0.1,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(RAYON_SPHERE, 32, 24), materiauSphere);
  corps.add(sphere);

  // Les pics : une seule géométrie et un seul matériau partagés par les 20 cônes
  const geometrieCone = new THREE.ConeGeometry(RAYON_CONE, HAUTEUR_CONE, 12);
  const materiauCone = new THREE.MeshStandardMaterial({
    color: 0xd9a441, // jaune orangé, pour bien les voir sur le rouge
    roughness: 0.5,
  });

  const haut = new THREE.Vector3(0, 1, 0); // un cône pointe vers le haut par défaut
  const angleOr = Math.PI * (3 - Math.sqrt(5)); // "angle d'or" : répartit les points régulièrement

  for (let i = 0; i < NOMBRE_CONES; i++) {
    // Répartition en "spirale de Fibonacci" : y va de +1 (pôle haut) à -1 (pôle bas)
    const y = 1 - (i / (NOMBRE_CONES - 1)) * 2;
    const rayonCercle = Math.sqrt(1 - y * y);
    const angle = i * angleOr;
    const direction = new THREE.Vector3(
      Math.cos(angle) * rayonCercle,
      y,
      Math.sin(angle) * rayonCercle
    ).normalize();

    const cone = new THREE.Mesh(geometrieCone, materiauCone);
    // On tourne le cône pour qu'il pointe vers l'extérieur de la sphère...
    cone.quaternion.setFromUnitVectors(haut, direction);
    // ...et on place son centre à la surface (moitié dedans/moitié dehors, moins l'enfoncement)
    cone.position.copy(direction).multiplyScalar(RAYON_SPHERE + HAUTEUR_CONE / 2 - ENFONCEMENT);
    corps.add(cone);
  }

  return groupe;
}

// Animation : rotation lente autour de l'axe vertical + légère pulsation
export function animer(objet, temps) {
  const virus = objet.getObjectByName('virus');
  if (!virus) return;

  virus.rotation.y = temps * 0.3; // environ un tour toutes les 20 secondes

  // Pulsation douce : la taille oscille entre 1 et 1,05
  const echelle = 1.025 + 0.025 * Math.sin(temps * 2);
  virus.scale.set(echelle, echelle, echelle);
}
