# Objets 3D des inventions

Ce dossier contient les objets 3D des 20 inventions du musée (2006-2046).
Chaque invention est un fichier JavaScript indépendant que vous pouvez
importer dans le musée.

## Ce que fournit chaque fichier

Le fichier `inventions/<id>.js` est un module ES qui exporte deux fonctions :

| Fonction | Rôle |
|---|---|
| `creerXxx()`, par exemple `creerCarmat()` | Crée l'objet et renvoie un `THREE.Group`. |
| `animer(objet, temps)` | Fait bouger l'objet. À appeler à chaque image. `temps` est en secondes. |

Ce que vous pouvez attendre de chaque objet :

- **Taille :** il tient dans un cube de 1 m de côté. Exception : la Machine à remonter
  le temps (`machine.js`, dernière invention) fait 1 m de large mais jusqu'à 1,5 m de haut
  (champ `hauteurMax` dans `liste.js`).
- **L'horloge du musée (`horloge.js`, `creerHorloge()`) :** ce n'est pas une invention mais
  l'anomalie du défi « Bug dans la matrice ». C'est une grande horloge ronde de 1,4 m de
  diamètre (1,6 m avec ses cercles lumineux), sur un pied, 2,2 m de haut au total
  (champs `hauteurMax` et `largeurMax` dans `liste.js`). Au chargement elle affiche l'heure
  réelle, puis ses aiguilles avancent seconde par seconde à l'envers.
  `creerHorloge({ normale: true })` donne la même horloge, qui tourne dans le bon sens.
  Cette horloge est la jumelle de celle de la façade : dehors elle tourne normalement,
  dedans elle tourne à l'envers. C'est l'indice principal du défi Bug dans la matrice.
- **Origine :** elle est au centre de la base. L'objet est donc posé au sol à `y = 0`.
  Pour le mettre sur un socle de 1,10 m de haut, faites `objet.position.y = 1.10`.
- **Socle :** il n'y en a pas, c'est à vous de le fabriquer.
- **Formes :** des formes de base de Three.js, ou un modèle `.glb` allégé rangé dans
  `inventions/modeles/` (par exemple le VIH). Rien n'est téléchargé depuis internet.
- **Ombres :** l'objet ne les active pas lui-même (voir l'étape 3 ci-dessous).

## Objets avec un modèle .glb (par exemple `vih.js`)

`creerVih()` s'utilise exactement comme les autres : il renvoie un `THREE.Group`
tout de suite. Le modèle 3D apparaît dedans quelques instants plus tard, une fois
le fichier `.glb` chargé. Vous n'avez rien à faire de plus.

- Le fichier `.glb` est trouvé à partir de l'emplacement de `vih.js` : gardez le
  dossier `inventions/modeles/` à côté des fichiers d'invention.
- Votre import map doit déclarer `"three/addons/"` (voir l'étape 1), car ces objets
  utilisent `GLTFLoader`, présent dans `inventions/lib/three/addons/loaders/`.
- Pour savoir quand le modèle est prêt (facultatif) :
  `await objet.userData.chargement;`
- Si vous activez les ombres (étape 3), faites-le **après** le chargement, sinon les
  pièces du modèle ne sont pas encore là :
  ```js
  const vih = creerVih();
  scene.add(vih);
  vih.userData.chargement.then(() => {
    vih.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  });
  ```

## Crédits à afficher dans le musée (obligatoire)

Les modèles `.glb` viennent d'autres auteurs, sous licence CC-BY. Cette licence
**oblige** à les citer. Le musée doit donc afficher le contenu de
[`CREDITS.md`](CREDITS.md), sur une page « Crédits » ou en bas de page. Un texte
prêt à copier se trouve dans ce fichier.

## Intégrer un objet dans le musée

### 1. Déclarer Three.js avec le même nom `three`

Les fichiers d'invention commencent par `import * as THREE from 'three'`.
Votre page doit donc dire au navigateur où se trouve `three`. Ajoutez cette
« import map » dans le `<head>`, avant vos scripts, et adaptez le chemin :

```html
<script type="importmap">
  {
    "imports": {
      "three": "./inventions/lib/three/three.module.js",
      "three/addons/": "./inventions/lib/three/addons/"
    }
  }
</script>
```

> **Attention :** n'utilisez qu'**une seule copie** de Three.js dans toute la page.
> Si le musée en charge déjà une, faites pointer `"three"` vers celle-là.
> Avec Vite ou un autre bundler, `import 'three'` fonctionne directement après
> `npm install three`, et l'import map n'est pas nécessaire.

### 2. Importer et placer l'objet

```js
import { creerCarmat, animer as animerCarmat } from './inventions/carmat.js';

const carmat = creerCarmat();
carmat.position.set(4, 1.10, -2); // x, hauteur du socle, z
carmat.rotation.y = Math.PI / 2;  // tourner l'objet vers le visiteur
scene.add(carmat);
```

Toutes les inventions exportent une fonction qui s'appelle `animer`. Si vous
en importez plusieurs dans le même fichier, renommez-la avec `as`, comme
ci-dessus (`animerCarmat`, `animerPhilae`…).

### 3. Activer les ombres (facultatif)

```js
carmat.traverse((m) => { if (m.isMesh) m.castShadow = true; });
```

### 4. Animer l'objet dans votre boucle

```js
const chrono = new THREE.Timer();

function boucle() {
  chrono.update();
  const temps = chrono.getElapsed(); // secondes
  animerCarmat(carmat, temps);
  // … les autres objets
  renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}
```

Passez bien l'**objet renvoyé par `creerXxx()`** à `animer`, et pas une copie
de cet objet. `animer` retrouve les pièces mobiles grâce à leur nom.

### 5. Changer la taille (facultatif)

```js
carmat.scale.setScalar(1.5); // 1,5 fois plus grand, toujours posé au sol
```

### 6. Rendu réaliste : reflets et tone mapping (important)

Les objets utilisent des matériaux réalistes (métal, verre, vernis) partagés dans
`inventions/materiaux.js`. Gardez ce fichier à côté des fichiers d'invention : ils
l'importent eux-mêmes, vous n'avez rien à appeler.

Le métal n'a pas de couleur propre : il **reflète** la salle. Sans « environnement »,
le laiton et le chrome paraissent noirs. Ajoutez ces lignes une seule fois dans le musée :

```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; // rendu "photo"
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55; // à ajuster selon la salle
```

`RoomEnvironment.js` et `RoundedBoxGeometry.js` (utilisé par certains objets) sont dans
`inventions/lib/three/addons/` : votre import map doit donc déclarer `"three/addons/"`
(voir l'étape 1). La galerie (`galerie.js`) montre un exemple complet d'éclairage de musée.

## Tester les objets : la galerie

La galerie affiche tous les objets côte à côte. Pour l'ouvrir, double-cliquez
sur `lancer-galerie.bat` à la racine du projet, ou tapez `npm run galerie`.

La salle imite le musée (sol en marbre, spots chauds, ombres douces, reflets), et un
bouton en haut à droite passe du fond clair au fond sombre. Options dans l'adresse :
`galerie.html?ids=higgs,alphago` n'affiche que ces objets, `galerie.html?fond=sombre`
démarre en fond sombre.

Elle vérifie aussi les règles de chaque objet : taille, posé au sol, centré,
formes autorisées, et 50 000 triangles maximum par objet (elle attend la fin du
chargement d'un modèle `.glb` avant de vérifier). Si un objet ne les respecte pas, un ⚠ apparaît au-dessus de
lui, et le détail du problème s'affiche dans la console du navigateur (touche F12).

Pour qu'une nouvelle invention apparaisse dans la galerie, ajoutez une ligne
dans `inventions/liste.js`.

## Contenu du dossier

```
inventions/
  <id>.js          un fichier par invention
  liste.js         liste des inventions affichées dans la galerie
  materiaux.js     matériaux réalistes partagés (à garder à côté des inventions)
  modeles/         modèles .glb (original + version allégée -leger.glb)
  CREDITS.md       auteurs et licences des modèles, à afficher dans le musée
  anciens/         anciennes versions remplacées (non utilisées)
  galerie.html     page de test
  galerie.js       code de la page de test
  lib/three/       Three.js 0.187.0 en local (ne pas modifier)
```
