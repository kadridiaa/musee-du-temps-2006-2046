# Assets 3D — Musée des réussites 2006-2046

Liste pour la V1. Tous les liens ont été ouverts et vérifiés le 3 décembre 2026.
Le plus simple : lancer `node scripts/fetch-assets.mjs` (voir « Pour Claude Code » en bas). Tout ce qui est marqué **auto** se télécharge tout seul. Ce qui est marqué **manuel** demande un clic (bouton de don Kenney, login Sketchfab, page NIH).

---

## 1. Directions artistiques

**A. Musée réaliste épuré, lumière douce — recommandée**
Murs clairs, sols marbre / parquet / béton ciré, objets PBR réalistes posés sur des socles blancs, HDRI de crépuscule pour les reflets. Poly Haven fournit presque tout en CC0, dans le même style photo-réaliste, avec une API qui donne des liens directs : c'est la seule source où Claude Code peut tout télécharger sans clic. Ça colle à la Pocket Gallery (qui est réaliste) et les glitchs ressortent mieux sur un décor propre et crédible. Salles 3-4 : même style mais matériaux métal/blanc/or + bloom.

**B. Low-poly stylisé pastel**
Kenney + Quaternius + couleurs unies. Plus léger et plus « jeu », très cohérent, mais les packs sont des zips à télécharger à la main, et il manque presque tous les objets scientifiques précis (cœur, microscope, sonde…) : il faudrait beaucoup modéliser.

→ On part sur **A**. Le Gardien (RobotExpressive, stylisé) reste un bon choix même en A : c'est un intrus venu du futur, le décalage sert l'histoire.

---

## 2. Tableaux par section

Légende poids : glTF 1k Poly Haven ≈ 0,5 à 2 Mo textures comprises (le script affiche le chiffre exact). « tris » = triangles.

### Section 1 — Le musée (scène d'accueil)

| Élément | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| Bâtiment | *Aucun asset retenu* → construit en Three.js (boîtes + textures ci-dessous) | — | — | — | — | < 1k tris | Toit ouvert, coupe propre, poids nul, contrôle total pour la rotation façon Pocket Gallery | Aucune (ou maquette rapide dans Blender) |
| Bâtiment (kit alternatif) | Modular Sci-Fi MegaKit | https://quaternius.com/packs/modularscifimegakit.html (**manuel**) | Quaternius | CC0 | glTF/FBX/OBJ | zip ~49 Mo, garder 5-10 pièces | Murs/colonnes/arches modulaires pour les salles 3-4 | Trier les pièces, exporter en .glb |
| Fond crépuscule | Qwantani Dusk 2 (Pure Sky) | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/qwantani_dusk_2_puresky_1k.hdr (**auto**) | Poly Haven | CC0 | .hdr | 1k = 1,17 Mo · 2k = 4,6 Mo | Ciel sans sol : parfait pour un bâtiment qui flotte | Aucune |
| Fond nuit étoilée | Kloppenheim 02 (Pure Sky) | https://polyhaven.com/a/kloppenheim_02_puresky (**auto**) | Poly Haven | CC0 | .hdr | 1k ≈ 1-2 Mo | Version « vide spatial » / fin de partie | Aucune |
| Fond (secours léger) | Venice Sunset 1k | https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/equirectangular/venice_sunset_1k.hdr (**auto**) | Poly Haven (copie three.js) | CC0 | .hdr | 1,4 Mo | Testé direct depuis GitHub | Aucune |
| Vortex temporel | *Pas d'asset* → shader (voir section 6) | — | — | — | — | — | Un vortex animé rend mieux en shader qu'en texture | — |
| Grande horloge | Wall Clock | https://polyhaven.com/a/wall_clock (**auto**) | PierreB3D | CC0 | glTF 1k | 3 658 tris, ~1,6 Mo | Horloge ronde simple, lisible de loin une fois agrandie | Vérifier si les aiguilles sont des objets séparés ; sinon les séparer (ou faire les aiguilles en Three.js) |
| Horloge (option détaillée) | Vintage Grandfather Clock 01 | https://polyhaven.com/a/vintage_grandfather_clock_01 (**auto**) | Yann Kervran, James Ray Cock | CC0 | glTF 1k | 12 604 tris | **Riggée** : aiguilles animables, donc faciles à faire tourner à l'envers | Aucune |
| Socle / île flottante | *Pas d'asset* → cône inversé + bruit en Three.js | — | — | — | — | ~2k tris | Rocher bas-poly cohérent avec n'importe quel fond | — |

### Section 2 — Le hall

| Élément | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| Salle d'accueil | Boîtes Three.js + Marble012 / Plaster001 | voir textures section 3 | — | — | — | < 1k tris | Même langage que le bâtiment | — |
| Comptoir d'accueil | Metal Office Desk | https://polyhaven.com/a/metal_office_desk (**auto**) | Ulan Cabanilla | CC0 | glTF 1k | 6 898 tris | Sobre, moderne, assez long pour un comptoir | Éventuellement recolorer en blanc |
| Panneau compteur | Standing Chalkboard 01 | https://polyhaven.com/a/standing_chalkboard_01 (**auto**) | ParzivalCG | CC0 | glTF 1k | 2 372 tris | On remplace le tableau noir par une CanvasTexture avec le compteur | Aucune (on change la texture en code) |
| Assise hall | Sheen Chair | https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SheenChair/glTF-Binary/SheenChair.glb (**auto**, optionnel) | Eric Chadwick / Wayfair | CC0 | .glb | 4,1 Mo | Tissu velours (sheen) très joli en lumière douce | Compresser (gltf-transform) |

**Idées pour les 4 cubes (codés en Three.js)**
- Lévitation : `position.y = base + sin(t*1.2 + i)*0.08` et rotation lente, chaque cube déphasé.
- Verre : `MeshPhysicalMaterial({ transmission: 1, thickness: 0.5, roughness: 0.05, ior: 1.5 })` + un petit objet de l'époque à l'intérieur (voir exemple `webgl_materials_physical_transmission`).
- Halo : sprite additif derrière chaque cube ou `UnrealBloomPass` sur un matériau émissif, couleur par époque (or chaud / bleu numérique / violet / blanc doré).
- Au survol : le cube grossit un peu et le halo pulse ; le cube de l'époque « effacée » glitche (RGB shift local).

### Section 3 — Mobilier, éclairage, cadres, textures

| Élément | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| Banc | Painted Wooden Bench | https://polyhaven.com/a/painted_wooden_bench (**auto**) | Kirill Sannikov | CC0 | glTF 1k | 630 tris | Ultra léger, banc de musée classique | Aucune |
| Fauteuil | Mid Century Lounge Chair | https://polyhaven.com/a/mid_century_lounge_chair (**auto**) | Kuutti Siitonen | CC0 | glTF 1k | 6 148 tris | Salle 2, ambiance moderne | Aucune |
| Suspension moderne | Modern Ceiling Lamp 01 | https://polyhaven.com/a/modern_ceiling_lamp_01 (**auto**) | James Ray Cock | CC0 | glTF 1k | 5 602 tris | Salles 2-4 | Aucune |
| Lustre | Chandelier 02 | https://polyhaven.com/a/Chandelier_02 (**auto**) | Kirill Sannikov | CC0 | glTF 1k | 21 514 tris | Salle 1, musée classique | Une seule instance |
| Spots / rails | *Pas d'asset* → cylindres + `SpotLight` Three.js | — | — | — | — | — | Plus simple et plus léger à faire en code | — |
| Plante (petite) | Potted Plant 04 | https://polyhaven.com/a/potted_plant_04 (**auto**) | James Ray Cock | CC0 | glTF 1k | 6 097 tris | Déco légère partout | Aucune |
| Plante (salle 4) | Calathea Orbifolia 01 | https://polyhaven.com/a/calathea_orbifolia_01 (**auto**) | Rob Tuytel, Rico Cilliers | CC0 | glTF 1k | 16 688 tris | Végétation solarpunk | Aucune |
| Fougère | Fern 02 | https://polyhaven.com/a/fern_02 (**auto**) | Rob Tuytel, Rico Cilliers | CC0 | glTF 1k | 6 232 tris | Remplir la salle 4 | Aucune |
| Vase de fleurs | Glass Vase Flowers | https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/GlassVaseFlowers/glTF-Binary/GlassVaseFlowers.glb (**auto**) | Eric Chadwick, Rico Cilliers | CC0 | .glb | 1,8 Mo | Accueil, verre réaliste | Aucune |
| Cadre doré (salle 1) | Fancy Picture Frame 01 | https://polyhaven.com/a/fancy_picture_frame_01 (**auto**) | Rob Tuytel, Rico Cilliers | CC0 | glTF 1k | 938 tris | Cadre de musée classique, très léger | Remplacer le matériau de la toile par vos images (en code) |
| Cadre simple (salles 2-4) | Hanging Picture Frame 01 | https://polyhaven.com/a/hanging_picture_frame_01 (**auto**) | James Ray Cock | CC0 | glTF 1k | 2 586 tris | Cadre fin, moderne | Idem |
| Cadre sur pied | Standing Picture Frame 01 | https://polyhaven.com/a/standing_picture_frame_01 (**auto**) | James Ray Cock | CC0 | glTF 1k | 1 634 tris | Petits cartels / photos posées | Idem |
| Sol marbre | Marble 012 | https://ambientcg.com/get?file=Marble012_1K-JPG.zip (**auto**) | ambientCG | CC0 | JPG PBR | zip 2K = 14,8 Mo, on garde 1K et 4 maps | Hall + salle 1 | Aucune |
| Parquet | Wood Floor 051 | https://ambientcg.com/view?id=WoodFloor051 (**auto**) | ambientCG | CC0 | JPG PBR | 1K | Salle 1 | Aucune |
| Béton ciré | Concrete 034 (tag « smooth ») | https://ambientcg.com/view?id=Concrete034 (**auto**) | ambientCG | CC0 | JPG PBR | 1K | Salle 2 | Aucune |
| Murs | Plaster 001 | https://ambientcg.com/view?id=Plaster001 (**auto**) | ambientCG | CC0 | JPG PBR | 1K | Tous les murs | Aucune |
| Sol futuriste | Metal Plates 006 | https://ambientcg.com/view?id=MetalPlates006 (**auto**) | ambientCG | CC0 | JPG PBR | 1K | Salle 3 | Aucune |
| Sol blanc/doré | Terrazzo 013 | https://ambientcg.com/view?id=Terrazzo013 (**auto**) | ambientCG | CC0 | JPG PBR | 1K | Salle 4, lumineux | Teinter en code si besoin |

### Section 4 — Les 4 salles

| Élément | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| 2008 VIH — microscope | Vintage Microscope | https://polyhaven.com/a/vintage_microscope (**auto**) | voir CREDITS.md | CC0 | glTF 1k | À VÉRIFIER (le script l'affiche) | Objet de labo d'époque, se lit tout de suite | Aucune |
| 2008 VIH — virus | HIV virion (cutaway) | https://3d.nih.gov/entries/3DPX-003873 (**manuel**) | James Tyrwhitt Drake | CC0 | glb | Lourd probablement (cellPACK) | Vrai modèle scientifique | Décimer fort. Sinon → virus procédural (recommandé) |
| 2010 greffe du visage | Marble Bust 01 | https://polyhaven.com/a/marble_bust_01 (**auto**) | Rico Cilliers | CC0 | glTF 1k | 17 456 tris | Buste neutre et digne, à côté du tableau | Aucune |
| 2013 cœur Carmat | Human Heart 3d Model | https://3d.nih.gov/entries/3DPX-022787 (**manuel**, fichier heart.glb) | Sourav Pan (Biology Notes Online) | Domaine public | glb | À VÉRIFIER | Cœur anatomique ; on peut ajouter des tubes métal pour l'aspect « artificiel » | Décimer si > 3 Mo, matériau métal/chair |
| 2014 Philae — décor | Vintage Spacecraft Instrument | https://polyhaven.com/a/vintage_spacecraft_instrument (**auto**) | Michał Wiśniewski | CC0 | glTF 1k | 13 279 tris | Instrument spatial d'époque à côté de la sonde | Aucune |
| 2019 / IA — décor | Circuit Board | https://polyhaven.com/a/circuit_board (**auto**) | Benny Weimer | CC0 | glTF 1k | 14 430 tris | Touche « numérique » sur les socles de la salle 2 | Aucune |
| 2034 Pacte de Paris — table | Gallinera Table | https://polyhaven.com/a/gallinera_table (**auto**) | Ulan Cabanilla | CC0 | glTF 1k | 5 528 tris | Table de signature sobre | Aucune |
| 2034 — stylo, papiers | Stationery Supplies | https://polyhaven.com/a/stationery_supplies (**auto**) | Mateusz Sadek | CC0 | glTF 1k | 4 412 tris | Stylos/papiers sur la table | Ajouter un plan « document scellé » en code |
| 2037 vaccin — labo | Bunsen Burner | https://polyhaven.com/a/bunsen_burner (**auto**) | BKS | CC0 | glTF 1k | 8 434 tris | Contexte labo à côté de la fiole | Aucune |
| 2038 lunettes AR | Sunglasses Khronos | https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SunglassesKhronos/glTF-Binary/SunglassesKhronos.glb (**auto**) | Eric Chadwick / Darmstadt Graphics Group | **CC-BY 4.0** | .glb | 371 Ko | Monture moderne, verres en transmission : + un plan émissif = AR | Aucune (HUD en code) |
| 2038 lunettes (alt.) | Round Spectacles | https://polyhaven.com/a/round_spectacles (**auto**) | Sean Buckley | CC0 | glTF 1k | 11 810 tris | Version CC0 si vous voulez zéro crédit | Aucune |
| 2043 astronaute | Astronaut | https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/Astronaut/Astronaut.glb (**auto**) | NASA (DigitalSpace Corp.) | NASA Media Usage Guidelines | .glb | 763 Ko | Astronaute crédible et léger | Retirer le drapeau US si présent → drapeau FR/UE en texture |
| 2043 sol lunaire | Moon Rock 01 / 03 | https://polyhaven.com/a/moon_rock_01 · https://polyhaven.com/a/moon_rock_03 (**auto**) | voir CREDITS.md | CC0 | glTF 1k | À VÉRIFIER | Vrais rochers lunaires scannés | Aucune |
| 2043 modules de base | Space Station Kit | https://kenney.nl/assets/space-station-kit (**manuel**) | Kenney | CC0 | glTF/FBX/OBJ | low-poly | Modules de base modulaires | Unifier les couleurs (blanc/gris) pour coller à la direction A |
| 2043 (alt.) | Ultimate Space Kit | https://quaternius.com/packs/ultimatespacekit.html (**manuel**) | Quaternius | CC0 | glTF inclus | ~186k tris le pack entier, prendre 2-3 pièces | Planètes, véhicules | Idem |

#### 2046 — La Machine à remonter le temps (3 options)

| Option | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| **1. Portail procédural (recommandé)** | 3 anneaux `TorusGeometry` imbriqués qui tournent sur 3 axes + disque shader vortex + bloom | — | vous | — | code | < 5k tris, 0 Mo | Léger, animable, réagit à l'histoire (accélère, glitche, s'inverse) | Aucune |
| **2. Kitbash steampunk CC0** | Vintage Grandfather Clock 01 (riggée) + Seadogs Compass + Pocket Watch | https://polyhaven.com/a/vintage_grandfather_clock_01 · https://polyhaven.com/a/seadogs_compass · https://polyhaven.com/a/pocket_watch (**auto**) | Yann Kervran & James Ray Cock · Benny Weimer · PierreB3D | CC0 | glTF 1k | 12,6k + 11,6k + 15,6k tris | Horlogerie + navigation = « machine à voyager » steampunk ; le pendule et les aiguilles bougent | Assembler autour d'un anneau (Option 1) dans Blender, exporter en un .glb |
| **3. Anneau Sketchfab** | Time Loop | https://sketchfab.com/3d-models/time-loop-e978eff70cbe41838909061972f31377 (**manuel**, login) | Mr. The Savage | **CC-BY 4.0** | glTF via Sketchfab | 1 296 tris, 1 animation | Anneau déjà animé, très léger | Changer les matériaux (pas de texture) |

> Écarté : « Time Machine » de vertexmonster sur Sketchfab. Licence « Free Standard » (pas une Creative Commons) et 1,1 million de triangles. Trop lourd, licence pas dans vos critères.

### Section 5 — Le Gardien du temps

| Élément | Nom de l'asset | Lien direct | Auteur | Licence | Format | Polygones / poids | Pourquoi ça colle | Retouches Blender |
|---|---|---|---|---|---|---|---|---|
| Gardien (robot) | RobotExpressive | https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb (**auto**) | Tomás Laulhé (Quaternius), modifs Don McCurdy | CC0 | .glb | 464 Ko | Rigué, 14 animations vérifiées : Idle, Wave, Yes, No, ThumbsUp, Dance, Walking… + 3 expressions du visage (morph targets). Parfait pour un robot-gardien taquin | Aucune. Option : lui ajouter un monocle/chapeau d'horloger |

Pas de lien direct possible pour Mixamo (login Adobe obligatoire). Le robot couvre déjà idle + gestes ; pour « parler », alterner Yes/No/Wave + bouche via morph targets + bulles de texte.

### Section 6 — Effets visuels (exemples three.js officiels)

| Effet | Exemple / fichier | Lien | Usage chez vous |
|---|---|---|---|
| Glitch | `GlitchPass` + `DigitalGlitch` | https://threejs.org/examples/#webgl_postprocessing_glitch · source : https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/GlitchPass.js | Bugs de réalité, déclenché par moments (pas en continu) |
| Décalage RGB | `RGBShiftShader` | https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/shaders/RGBShiftShader.js | Glitch léger permanent, intensité qui monte avec le « temps qui s'efface » |
| Grain / lignes | `FilmPass` | https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/FilmPass.js | Souvenir qui se dégrade |
| Traînée temporelle | `AfterimagePass` | https://threejs.org/examples/#webgl_postprocessing_afterimage | Quand on traverse le portail |
| Halo / portail lumineux | `UnrealBloomPass` | https://threejs.org/examples/#webgl_postprocessing_unreal_bloom | Cubes, tokamak, machine |
| Portail (rendu à travers) | webgl_portal | https://threejs.org/examples/#webgl_portal | Voir 2026 à travers l'anneau de la machine |
| Particules | webgl_points_waves / custom_attributes_particles | https://threejs.org/examples/#webgl_points_waves · https://threejs.org/examples/#webgl_buffergeometry_custom_attributes_particles | Poussière temporelle autour du musée |
| Verre | webgl_materials_physical_transmission | https://threejs.org/examples/#webgl_materials_physical_transmission | Cubes d'époque, fiole du vaccin |
| Ciel procédural | `Sky` | https://threejs.org/examples/#webgl_shaders_sky | Alternative à l'HDRI, permet d'animer le crépuscule |
| Dissolution | *pas d'exemple officiel* | — | `onBeforeCompile` : bruit 3D + `discard` si `noise < uProgress`, bord émissif orange. ~20 lignes de GLSL |

---

## 3. Chaque souvenir : tableau ou objet 3D ?

**Salle 1 · L'Éveil**
- 2008 VIH : **objet 3D**. Virus procédural (icosaèdre + pics) sous cloche de verre, microscope à côté. Plus beau et plus léger que le modèle NIH.
- 2010 greffe du visage : **tableau**. Sujet médical délicat, une image sobre vaut mieux ; buste en marbre en décor.
- 2012 Free Mobile : **tableau**. C'est une marque : pas de modèle 3D libre, et le logo doit venir de vous.
- 2013 cœur Carmat : **objet 3D**. Le cœur NIH, avec une finition métal pour le côté artificiel.
- 2014 Philae : **objet 3D, fait en procédural**. Aucun Philae téléchargeable en CC trouvé ; la sonde se fait en 15 min (prisme hexagonal + 3 pieds + panneaux), comète = sphère déformée.

**Salle 2 · L'Ère de l'IA**
- 2019 prix Turing (LeCun) : **tableau** (portrait) + réseau de neurones procédural en 3D devant.
- 2019 Clinatec / exosquelette : **tableau**. Aucun exosquelette libre trouvé ; une photo est plus juste.
- 2020 Nobel de chimie (CRISPR) : **objet 3D procédural**, double hélice d'ADN qui tourne.

**Salle 3** (le prompt était coupé, il ne restait que 2034)
- 2034 Pacte de Paris : **objet 3D**. Table + papiers + plan « document scellé » avec un sceau doré.

**Salle 4 · La Renaissance**
- 2037 vaccin : **objet 3D procédural**. Fiole en `LatheGeometry` + verre + liquide émissif ; bec Bunsen en décor.
- 2038 lunettes LSF : **objet 3D**. Sunglasses Khronos + petit HUD émissif ; mains en tableau à côté.
- 2041 fusion : **objet 3D procédural**. Tokamak = tore + anneaux + plasma en bloom.
- 2043 base lunaire : **objet 3D**. Astronaute NASA + rochers lunaires + 1-2 modules Kenney.
- 2046 Machine : **objet 3D**. Option 1 (portail procédural), enrichie avec l'option 2 si vous avez le temps.

---

## 4. Les manques et les solutions de repli

| Manque | Pourquoi | Repli |
|---|---|---|
| Bâtiment de galerie compact | Rien de propre, léger et sous licence ouverte trouvé | Boîtes Three.js (sol, 4 murs, toit retiré) + textures ambientCG. ~1 h |
| Philae / Rosetta | Le modèle Sketchfab de tashtego n'est pas téléchargeable. La forme de la comète 67P publiée par l'ESA existe (https://sci.esa.int/web/rosetta/-/54728-shape-model-of-comet-67p) mais ses conditions d'usage ne sont pas une Creative Commons claire : **À VÉRIFIER** | Sonde procédurale + comète = `IcosahedronGeometry` + bruit |
| Smartphone / antenne / SIM (2012) | Marque, pas de modèle libre utile | Tableau |
| Exosquelette, casque à électrodes | Rien trouvé en CC0/CC-BY | Tableau |
| Tokamak | Rien de propre trouvé | Tore + anneaux + bloom |
| Trophée Turing | Rien trouvé | Tableau ou cylindre doré procédural |
| Fiole futuriste, cellule | — | `LatheGeometry` + `MeshPhysicalMaterial` ; cellule = sphère + bruit |
| Île flottante | Rien de léger trouvé | Cône inversé déformé |
| Personnage Mixamo | Login Adobe, pas de lien direct | RobotExpressive (déjà là) |
| Salle 2 (fin) et Salle 3 | Le texte du prompt était coupé | Envoyez-moi la liste complète et je complète |

---

## 5. Crédits pour le README (assets CC-BY et non-CC0)

Le script génère aussi `CREDITS.md` automatiquement (avec tous les assets, CC0 compris).

- **Sunglasses Khronos** — Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH — CC-BY 4.0 — https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SunglassesKhronos
- **Time Loop** (si option 3) — Mr. The Savage — CC-BY 4.0 — https://sketchfab.com/3d-models/time-loop-e978eff70cbe41838909061972f31377
- **Astronaut** — NASA / DigitalSpace Corporation — NASA Media Usage Guidelines (pas de copyright, ne pas laisser croire à un soutien de la NASA) — https://science.nasa.gov/3d-resources/
- Merci (CC0, crédit facultatif) : Poly Haven et ses artistes, ambientCG, Quaternius, Kenney, Khronos Group, NIH 3D.

---

## Pour Claude Code

```bash
# à la racine du projet Vite (copier assets.manifest.json + scripts/ dedans)
npm i -D adm-zip @gltf-transform/cli
node scripts/fetch-assets.mjs              # tout
node scripts/fetch-assets.mjs --only=wall_clock,gardien-robot   # quelques-uns
node scripts/fetch-assets.mjs --skip-optional

# Poly Haven donne du .gltf + textures séparées : convertir et compresser en .glb
npx gltf-transform optimize public/assets/models/horloge/wall_clock/wall_clock.gltf \
    public/assets/models/horloge/wall_clock.glb --texture-compress webp --texture-size 1024
```

Notes :
- Le script utilise l'API Poly Haven (`api.polyhaven.com/files/<id>`) : pas de lien à deviner, il prend toujours la bonne URL, affiche le nombre de polygones et remplit les crédits.
- Les assets « manuel » sont listés à la fin de l'exécution avec leur lien.
- Sketchfab : il faut un compte. Avec un token (`https://sketchfab.com/settings/password` → API token), on peut appeler `GET https://api.sketchfab.com/v3/models/{uid}/download` avec l'en-tête `Authorization: Token XXX`.
- Budget estimé (tout en auto, après compression webp 1024) : ~25-35 Mo. Large marge sous les 50 Mo.
