// Fenêtre « Terminal du musée » ancrée à droite, ouverte quand on se concentre sur une invention.
// Elle réunit deux défis dans le même terminal :
//   - en haut : le terminal (défi « Curl-moi ça », public/defis/terminal/terminal-ia-3d.html),
//     avec des commandes branchées sur l'invention regardée ;
//   - en bas : le Gardien du temps (défi « To IA or not to BE »), qui interroge le visiteur
//     sur cette invention et décide s'il est humain ou IA.
import { ouvrirGardien, configurerIA, exporterTraces, estReconnuHumain } from './gardien/gardien.js';
import './dock.css';
import { versUrlDuSite } from '../core/ressources.js';

// Le serveur Mistral (/api/gardien) ne tourne pas avec Vite : le Gardien utilise ses règles locales.
configurerIA({ actif: false });

const URL_TERMINAL = versUrlDuSite('/defis/terminal/terminal-ia-3d.html');
let dock = null;

/** Commandes du musée ajoutées au terminal pour l'invention regardée. */
function brancherTerminal(fenetreTerminal, inv, salle, { surRetour }) {
  const T = fenetreTerminal.TerminalIA3D;
  if (!T) return;
  T.open(); // terminal texte plein cadre (pas le PC 3D) dans la petite fenêtre
  T.registerCommand('invention', {
    desc: "Fiche de l'invention regardée",
    run: (_args, api) => {
      api.print(`${inv.annee} · ${inv.nom.toUpperCase()}`, 'acc');
      api.print(`Salle ${salle.numero} · ${salle.nom} (${salle.debut}–${salle.fin}, ${salle.nature})`, 'txt');
      api.print('Tape « gardien » pour parler au Gardien du temps, « retour » pour revenir.', 'dim');
    },
  });
  T.registerCommand('gardien', {
    desc: 'Parler au Gardien du temps (sous le terminal)',
    run: (_args, api) => {
      api.print('Le Gardien du temps vous attend juste en dessous…', 'bot');
      dock?.querySelector('.quikchat-input-textbox')?.focus();
    },
  });
  T.registerCommand('verdict', {
    desc: 'Le Gardien vous croit-il humain ?',
    run: (_args, api) => {
      api.print(estReconnuHumain() ? 'Verdict : HUMAIN. Le Gardien vous guide.' : "Pas encore de verdict : répondez au Gardien.", estReconnuHumain() ? 'acc' : 'dim');
    },
  });
  T.registerCommand('traces', { desc: 'Exporter les conversations du Gardien (JSON)', run: () => exporterTraces() });
  T.registerCommand('retour', { desc: 'Revenir à toutes les inventions', run: () => surRetour() });
  T.sendCommand('invention');
}

/** Ouvre (ou met à jour) la fenêtre pour une invention de liste.js. */
export function ouvrirDock(inv, salle, options) {
  fermerDock();
  dock = document.createElement('aside');
  dock.className = 'dock-musee';
  dock.setAttribute('aria-label', `Terminal du musée : ${inv.nom}`);
  dock.innerHTML = `
    <header class="dock-entete">
      <span class="dock-titre">▣ Terminal du musée · <em>${inv.annee} · ${inv.nom}</em></span>
      <button class="dock-fermer" aria-label="Fermer">✕</button>
    </header>
    <iframe class="dock-terminal" title="Terminal du musée" src="${URL_TERMINAL}"></iframe>
    <div class="dock-gardien"></div>`;
  document.body.append(dock);
  dock.querySelector('.dock-fermer').addEventListener('click', () => options.surRetour());

  const iframe = dock.querySelector('iframe');
  iframe.addEventListener('load', () => {
    // Le terminal s'initialise après le chargement : on attend que son API soit prête.
    let essais = 0;
    const attendre = () => {
      if (iframe.contentWindow?.TerminalIA3D) brancherTerminal(iframe.contentWindow, inv, salle, options);
      else if (essais++ < 40) setTimeout(attendre, 100);
    };
    attendre();
  });

  // Le Gardien crée sa fenêtre dans <body> : on la range dans le dock (sous le terminal).
  ouvrirGardien(inv.id);
  const fond = document.querySelector('body > .gardien-fond');
  if (fond) dock.querySelector('.dock-gardien').append(fond);
}

export function fermerDock() {
  dock?.querySelector('.gardien-quitter')?.click(); // ferme proprement le Gardien (écouteurs)
  dock?.remove();
  dock = null;
}
