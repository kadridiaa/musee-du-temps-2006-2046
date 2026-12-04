# Le Gardien du temps (défi « To IA or not to BE »)

Chatbot détective : il interroge le visiteur, devine s'il est HUMAIN ou IA (sans IA, avec des règles), puis devient son guide s'il est humain.

## Intégrer au musée (2 lignes)
```js
import { ouvrirGardien } from './defis/gardien/gardien.js';
bouton.addEventListener('click', () => ouvrirGardien('carmat')); // id de inventions/liste.js
```
Le CSS se charge tout seul. Pas de dépendance, pas d'internet.

## Fichiers
- `gardien.js` : fenêtre de chat (avec QuikChat), interrogatoire, mode guide, traces, option IA.
- `detection.js` : score de soupçon et verdict (fonctions pures, testées).
- `contenu.js` : 5 questions et une fiche guide par invention, plus les questions pièges.
- `test.html` : un bouton par invention (via `npm run galerie`, puis `/defis/gardien/test.html`).

## Bon à savoir
- Tests : `npm run test:gardien`.
- Traces : `localStorage` (clé `gardien:traces`), bouton « Exporter (JSON) » dans la fenêtre.
- Un visiteur reconnu humain le reste pour la visite (`sessionStorage`). Pour tester de nouveau : `reinitialiserVisiteur()`.
- IA Mistral : `node serveur.js` + clé `MISTRAL_API_KEY` dans `.env` (voir `.env.example`). Route `POST /api/gardien`, la clé reste sur le serveur. Sans clé, erreur ou plus de 8 s : mode sans IA, sans message d'erreur.

## Crédits
L'interface de chat utilise [QuikChat](https://github.com/deftio/quikchat) 1.2.8, © M. A. Chatterjee, licence BSD-2-Clause (texte complet dans `lib/quikchat/LICENSE.txt`). Fichiers copiés tels quels depuis `node_modules/quikchat/dist/` vers `lib/quikchat/` (sauf la ligne de commentaire `sourceMappingURL` retirée du `.js`), donc aucun accès à internet.
