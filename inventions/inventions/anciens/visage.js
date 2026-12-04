import * as THREE from 'three';

// Greffe du visage 2010 : première greffe totale du visage.
// Représentée par un masque blanc stylisé, entouré d'un fin contour doré lumineux.
// Le masque est debout, tourné vers l'avant (+z), et posé sur la pointe de son menton.

// Dimensions du masque (en mètres) : une demi-sphère "écrasée"
const DEMI_LARGEUR = 0.18;  // demi-largeur (axe x)
const DEMI_HAUTEUR = 0.25;  // demi-hauteur (axe y)
const PROFONDEUR = 0.12;    // bombé vers l'avant (axe z)

const EPAISSEUR_CONTOUR = 0.006; // rayon du "fil" doré
const RAYON_LUEUR = 0.012;       // rayon de la petite boule lumineuse
const NOMBRE_LUEURS = 5;         // la lueur principale + 4 traînées qui la suivent

// Hauteur du centre du masque : on laisse juste la place de la lueur sous le menton
const HAUTEUR_CENTRE = DEMI_HAUTEUR + RAYON_LUEUR;

// Donne la profondeur (z) de la surface du masque au point (x, y),
// pour poser les yeux, le nez et la bouche juste dessus.
function surfaceZ(x, y) {
  const a = x / DEMI_LARGEUR;
  const b = y / DEMI_HAUTEUR;
  return PROFONDEUR * Math.sqrt(Math.max(0, 1 - a * a - b * b));
}

export function creerVisage() {
  const groupe = new THREE.Group();
  groupe.name = 'visage';

  // "masque" : pivot au sol, sous le menton. Il tourne autour de l'axe vertical.
  const pivot = new THREE.Group();
  pivot.name = 'masque';
  groupe.add(pivot);

  // "corps" : tout le masque, centré à HAUTEUR_CENTRE.
  // Le bord du masque est en z = 0 et le bombé part vers l'avant (jusqu'à z = PROFONDEUR) :
  // on recule le tout de la moitié de la profondeur pour que l'objet soit centré sur l'origine.
  const corps = new THREE.Group();
  corps.position.y = HAUTEUR_CENTRE;
  corps.position.z = -PROFONDEUR / 2;
  pivot.add(corps);

  // --- Matériaux ---
  const blanc = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.35,
    side: THREE.DoubleSide, // on voit aussi l'intérieur quand le masque tourne
  });
  const sombre = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9 });
  const or = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.8,
    roughness: 0.3,
    emissive: 0xb8860b,
    emissiveIntensity: 0.6, // brille légèrement, même dans l'ombre
  });
  const orLumineux = new THREE.MeshStandardMaterial({
    color: 0xffe08a,
    emissive: 0xffc94a,
    emissiveIntensity: 2.5,
  });

  // --- Le masque : la moitié avant d'une sphère, aplatie ---
  // phiStart = 0 et phiLength = PI gardent la moitié tournée vers +z.
  const coque = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32, 0, Math.PI, 0, Math.PI),
    blanc
  );
  coque.scale.set(DEMI_LARGEUR, DEMI_HAUTEUR, PROFONDEUR);
  corps.add(coque);

  // --- Les yeux : deux amandes sombres posées sur la surface ---
  // (avec des formes de base, on ne peut pas percer un vrai trou :
  //  une forme très sombre donne l'illusion d'une ouverture)
  const geometrieOeil = new THREE.SphereGeometry(1, 24, 12);
  for (const cote of [-1, 1]) {
    const x = cote * 0.065;
    const y = 0.05;
    const oeil = new THREE.Mesh(geometrieOeil, sombre);
    oeil.scale.set(0.035, 0.016, 0.01);
    oeil.position.set(x, y, surfaceZ(x, y) - 0.004);
    oeil.rotation.y = cote * 0.35;   // suit la courbure du masque
    oeil.rotation.z = cote * -0.12;  // légère inclinaison, regard en amande
    corps.add(oeil);
  }

  // --- Le nez : un cône allongé, à moitié enfoncé dans la surface ---
  const nez = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 16), blanc);
  nez.scale.z = 0.5;
  nez.position.set(0, -0.02, surfaceZ(0, -0.02) - 0.002);
  corps.add(nez);

  // --- La bouche : un fin relief horizontal ---
  const bouche = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), blanc);
  bouche.scale.set(0.045, 0.009, 0.012);
  bouche.position.set(0, -0.115, surfaceZ(0, -0.115) - 0.004);
  corps.add(bouche);

  // --- Le contour doré : un anneau (tore) étiré en ovale, au bord du masque ---
  const contour = new THREE.Mesh(
    new THREE.TorusGeometry(DEMI_HAUTEUR, EPAISSEUR_CONTOUR, 8, 128),
    or
  );
  contour.scale.x = DEMI_LARGEUR / DEMI_HAUTEUR; // ovale de la même forme que le masque
  corps.add(contour);

  // --- La lueur qui fait le tour : une boule brillante suivie de traînées ---
  const geometrieLueur = new THREE.SphereGeometry(RAYON_LUEUR, 16, 12);
  for (let k = 0; k < NOMBRE_LUEURS; k++) {
    const lueur = new THREE.Mesh(geometrieLueur, orLumineux);
    lueur.name = 'lueur' + k;
    corps.add(lueur);
  }
  placerLueurs(corps, 0); // position de départ : la lueur sous le menton

  return groupe;
}

// Place les lueurs le long du contour ovale pour un temps donné.
// k = 0 est la lueur principale, les suivantes sont plus petites et en retard.
function placerLueurs(corps, temps) {
  const angleDepart = -Math.PI / 2 + temps * 0.6; // part du bas, un tour en ~10 s
  for (let k = 0; k < NOMBRE_LUEURS; k++) {
    const lueur = corps.getObjectByName('lueur' + k);
    if (!lueur) continue;
    const angle = angleDepart - k * 0.12;
    lueur.position.set(
      Math.cos(angle) * DEMI_LARGEUR,
      Math.sin(angle) * DEMI_HAUTEUR,
      0
    );
    const taille = 1 - k * 0.18; // 1 ; 0,82 ; 0,64…
    lueur.scale.set(taille, taille, taille);
  }
}

// Animation : la lueur fait le tour du contour, le masque tourne de gauche à droite
export function animer(objet, temps) {
  const masque = objet.getObjectByName('masque');
  if (!masque) return;

  // Va-et-vient doux : environ 30° de chaque côté, un aller-retour en ~12 s
  masque.rotation.y = 0.5 * Math.sin(temps * 0.5);

  // Le premier enfant du pivot est le "corps" qui contient les lueurs
  placerLueurs(masque.children[0], temps);
}
