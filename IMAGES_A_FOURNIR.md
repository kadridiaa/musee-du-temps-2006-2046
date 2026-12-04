# Images de souvenirs à fournir

Ces souvenirs réels n'ont pas d'image libre utilisable sur Wikimedia Commons.
Le musée affiche pour l'instant une **carte générée** (polaroid crème avec un pictogramme).

Pour la remplacer, déposez simplement le fichier au chemin indiqué : il est chargé
automatiquement (la page se recharge toute seule avec `npm run dev`).

| Souvenir | Fichier attendu | Pourquoi il manque |
|---|---|---|
| 2012 · Lancement de Free Mobile | `public/assets/souvenirs/2012.webp` | Toutes les photos libres trouvées montrent le logo de la marque. |
| 2019 · Clinatec : un tétraplégique marche avec un exosquelette piloté par la pensée | `public/assets/souvenirs/2019-clinatec.webp` | Aucune image libre trouvée sur Commons. |
| 2023 · Création de Mistral AI | `public/assets/souvenirs/2023.webp` | Marque : pas de logo ; aucune photo libre pertinente. |

## Conseils

- Format : `.webp` (ou `.jpg` / `.png` avec le même nom de base, en adaptant `fichier` dans `src/data/souvenirs.js`), 512 px de large maximum, plutôt en paysage ou carré (la photo est recadrée au centre).
- Licence : uniquement une image libre (CC0, CC BY, CC BY-SA, domaine public) ou une image créée par l'équipe.
- Ajoutez l'auteur, la licence et le lien dans le champ `credit` du souvenir (`src/data/souvenirs.js`), puis relancez `node scripts/fetch-assets.mjs` pour mettre à jour `CREDITS.md`.

Pour convertir une image en WebP 512 px (sharp est déjà installé dans le projet) :

```
node -e "require('sharp')(process.argv[1]).resize({width:512,withoutEnlargement:true}).webp({quality:80}).toFile(process.argv[2])" mon-image.jpg public/assets/souvenirs/2012.webp
```
