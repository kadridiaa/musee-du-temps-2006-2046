# Images de souvenirs à fournir

Ces souvenirs réels n'ont pas d'image libre utilisable sur Wikimedia Commons.
Le musée affiche pour l'instant une **image générée** (halo sépia avec un pictogramme, bords fondus).

Pour la remplacer, déposez simplement le fichier au chemin indiqué : il est chargé
automatiquement (la page se recharge toute seule avec `npm run dev`).

| Souvenir | Fichier attendu | Pourquoi il manque |
|---|---|---|
| 2012 · Lancement de Free Mobile | `public/assets/souvenirs/2012.webp` | Toutes les photos libres trouvées montrent le logo de la marque. |
| 2019 · Clinatec : un tétraplégique marche avec un exosquelette piloté par la pensée | `public/assets/souvenirs/2019-clinatec.webp` | Aucune image libre trouvée sur Commons. |
| 2023 · Création de Mistral AI | `public/assets/souvenirs/2023.webp` | Marque : pas de logo ; aucune photo libre pertinente. |

## Photos à remplacer de préférence (moches en grand format « rêve »)

Ces images existent et sont libres, mais elles rendent mal en grand avec le masque ovale flou :

| Souvenir | Fichier à remplacer | Problème |
|---|---|---|
| 2020 · Nobel de chimie : Charpentier & Doudna | `public/assets/souvenirs/2020.webp` | Montage de deux portraits côte à côte (ratio 2:1) : les deux visages tombent dans le bord flou. Idéal : une seule photo centrée (ex. Emmanuelle Charpentier seule, ou une image de double hélice d'ADN). |
| 2025 · Sommet pour l'action sur l'IA | `public/assets/souvenirs/2025.webp` | Vue large d'un hall : les personnes sont minuscules une fois floutées. Une photo plus serrée serait plus lisible. |

Toutes les autres photos (2008, 2010, 2013, 2014, 2019-lecun) font 1024 px de large et tiennent bien en grand.

## Conseils

- Format : `.webp` (ou `.jpg` / `.png` avec le même nom de base, en adaptant `fichier` dans `src/data/souvenirs.js`), 1024 px de large maximum. Le sujet doit être **au centre** : les bords de l'image se fondent dans le ciel.
- Licence : uniquement une image libre (CC0, CC BY, CC BY-SA, domaine public) ou une image créée par l'équipe.
- Ajoutez l'auteur, la licence et le lien dans le champ `credit` du souvenir (`src/data/souvenirs.js`), puis relancez `node scripts/fetch-assets.mjs` pour mettre à jour `CREDITS.md`.

Pour convertir une image en WebP 1024 px (sharp est déjà installé dans le projet) :

```
node -e "require('sharp')(process.argv[1]).resize({width:1024,withoutEnlargement:true}).webp({quality:78}).toFile(process.argv[2])" mon-image.jpg public/assets/souvenirs/2012.webp
```
