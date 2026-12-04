// Le Gardien du temps : chatbot détective « humain ou IA ? ».
// Usage dans le musée :
//   import { ouvrirGardien } from './defis/gardien/gardien.js';
//   ouvrirGardien('carmat');
// JavaScript pur, aucune dépendance, aucun accès à internet (sauf l'option IA, désactivée).

import QuikChat from './lib/quikchat/quikchat.esm.min.js'; // QuikChat (BSD-2-Clause), copié en local
import { CONTENU, PIEGES, SUJETS_GRAVES } from './contenu.js';
import { analyserReponse, choisirPique, creerEtatPiques, fauxSouvenir, detecterProvocation, reactionProvocation, calculerVerdict, trancher, extraitDe, INDICES } from './detection.js';
import { CHAMPS, chercherChamp, reponseChamp, messageInconnu, messageGrave } from './guide.js';

export { analyserReponse, calculerVerdict };

const CLE_TRACES = 'gardien:traces';
const CLE_HUMAIN = 'gardien:humain'; // dans sessionStorage : « humain » pour toute la visite
const MAX_REPONSES = 8;

// ------------------------------------------------------------------
// IA (Mistral) via NOTRE serveur : POST /api/gardien (voir serveur.js).
// La clé reste sur le serveur. Pas de clé, erreur ou plus de 8 s : mode sans IA,
// sans aucun message d'erreur visible.
// ------------------------------------------------------------------
const configIA = { actif: true, url: '/api/gardien', delaiMs: 8000 };

export function configurerIA({ actif = true, url } = {}) {
  configIA.actif = Boolean(actif);
  if (url) configIA.url = url;
}

// Renvoie { reaction, question?, verdict? } ou null (alors on utilise le mode sans IA)
export async function appelerIA(corps) {
  if (!configIA.actif || typeof fetch !== 'function') return null;
  try {
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), configIA.delaiMs);
    const rep = await fetch(configIA.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: ctrl.signal,
    });
    clearTimeout(minuteur);
    if (!rep.ok) return null;
    const donnees = await rep.json();
    return donnees && typeof donnees.reaction === 'string' && donnees.reaction ? donnees : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------
// Traçabilité (localStorage)
// ------------------------------------------------------------------
function lireTraces() {
  try { return JSON.parse(localStorage.getItem(CLE_TRACES)) || []; } catch { return []; }
}
function sauverTrace(session) {
  const traces = lireTraces();
  const i = traces.findIndex((t) => t.id === session.id);
  if (i >= 0) traces[i] = session.trace; else traces.push(session.trace);
  try { localStorage.setItem(CLE_TRACES, JSON.stringify(traces)); } catch { /* stockage plein : tant pis */ }
}

export function exporterTraces() {
  const blob = new Blob([JSON.stringify(lireTraces(), null, 2)], { type: 'application/json' });
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(blob);
  lien.download = 'gardien-conversations.json';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

export const estReconnuHumain = () => sessionStorage.getItem(CLE_HUMAIN) === '1';
export const reinitialiserVisiteur = () => sessionStorage.removeItem(CLE_HUMAIN);

// ------------------------------------------------------------------
// Outils
// ------------------------------------------------------------------
function chargerStyle() {
  // D'abord le thème de QuikChat, puis notre style par-dessus
  for (const [id, fichier] of [['quikchat-css', './lib/quikchat/quikchat.css'], ['gardien-css', './gardien.css']]) {
    if (document.getElementById(id)) continue;
    const lien = document.createElement('link');
    lien.id = id;
    lien.rel = 'stylesheet';
    lien.href = new URL(fichier, import.meta.url).href;
    document.head.appendChild(lien);
  }
}

function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte; // textContent : jamais de HTML injecté
  return e;
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Plan de l'interrogatoire : 6 questions, puis 2 de renfort au maximum si le Gardien hésite
function construirePlan(id) {
  const q = CONTENU[id].questions;
  const absurde = PIEGES.absurde[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PIEGES.absurde.length];
  return [
    { type: 'vecu', texte: q[0] },
    { type: 'vecu', texte: q[1] },
    { type: 'odeur', texte: PIEGES.odeur },
    { type: 'vecu', texte: q[2] },
    { type: 'contradiction', texte: null }, // construite avec la 1re réponse
    { type: 'absurde', texte: absurde },
    { type: 'vecu', texte: q[3], renfort: true },
    { type: 'vecu', texte: q[4], renfort: true },
  ];
}

// ------------------------------------------------------------------
// Fenêtre de chat
// ------------------------------------------------------------------
let fenetreOuverte = null;

export function ouvrirGardien(idInvention) {
  if (!CONTENU[idInvention]) {
    console.warn(`Gardien : invention inconnue « ${idInvention} »`);
    return;
  }
  if (fenetreOuverte) fenetreOuverte.fermer();
  chargerStyle();

  const contenu = CONTENU[idInvention];
  const session = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    plan: construirePlan(idInvention),
    piques: creerEtatPiques(), // piques déjà dites (jamais deux fois la même)
    dejaDit: new Set(), // champs de la fiche déjà donnés (mode guide)
    rang: 0, // nombre de réponses déjà reçues
    analyses: [],
    reponses: [],
    enCours: null, // question en attente de réponse
    fini: false,
    trace: null,
  };
  session.trace = {
    id: session.id, invention: idInvention, debut: new Date().toISOString(),
    messages: [], reponses: [], verdict: null,
  };

  // --- Construction de la fenêtre (le chat lui-même est fourni par QuikChat) ---
  const fond = el('div', 'gardien-fond');
  const fenetre = el('div', 'gardien-fenetre');
  fenetre.setAttribute('role', 'dialog');
  fenetre.setAttribute('aria-label', 'Le Gardien du temps');
  const entete = el('div', 'gardien-entete');
  entete.append(el('span', 'gardien-titre', '⏳ Le Gardien du temps'));
  const boutons = el('div', 'gardien-boutons');
  const btnExport = el('button', 'gardien-petit', 'Exporter (JSON)');
  const btnQuitter = el('button', 'gardien-petit gardien-quitter', 'Quitter');
  boutons.append(btnExport, btnQuitter);
  entete.append(boutons);
  const zoneChat = el('div', 'gardien-chat');
  const actions = el('div', 'gardien-actions');
  fenetre.append(entete, zoneChat);
  fond.append(fenetre);
  document.body.appendChild(fond);

  // QuikChat : messages du Gardien à gauche, ceux du visiteur à droite (sanitize : le texte est échappé)
  const chat = new QuikChat(zoneChat, (_chat, texte) => surEnvoi(texte), {
    theme: 'quikchat-theme-light',
    sanitize: true,
    trackHistory: false,
    titleArea: { title: '', show: false },
    messagesArea: { alternating: false },
  });
  const saisie = chat._textEntry; // le champ de saisie de QuikChat
  chat.inputAreaSetButtonText('Envoyer');
  chat._inputArea.before(actions); // les boutons du mode guide, juste au-dessus de la saisie

  function fermer() {
    document.removeEventListener('keydown', surEchap);
    fond.remove();
    fenetreOuverte = null;
  }
  function surEchap(ev) { if (ev.key === 'Escape') fermer(); }
  document.addEventListener('keydown', surEchap);
  btnQuitter.addEventListener('click', fermer);
  btnExport.addEventListener('click', exporterTraces);
  fond.addEventListener('mousedown', (ev) => { if (ev.target === fond) fermer(); });
  fenetreOuverte = { fermer };

  // --- Affichage ---
  function dire(texte, qui = 'gardien') {
    if (qui === 'gardien') chat.messageAddNew(texte, 'Gardien du temps', 'left', 'assistant');
    else chat.messageAddNew(texte, 'Toi', 'right', 'user');
    session.trace.messages.push({ de: qui, texte, heure: new Date().toISOString() });
    sauverTrace(session);
  }
  async function gardienDit(texte) {
    const id = chat.messageAddTypingIndicator('Gardien du temps', 'left');
    await pause(450);
    chat.messageRemove(id);
    dire(texte);
  }
  // Affiche les trois points pendant qu'on attend l'IA
  async function attendre(promesse) {
    const id = chat.messageAddTypingIndicator('Gardien du temps', 'left');
    try { return await promesse; } finally { chat.messageRemove(id); }
  }
  const contexteIA = (extra) => ({
    invention: { nom: idInvention },
    grave: SUJETS_GRAVES.has(idInvention),
    fiche: contenu.fiche,
    questions: contenu.questions,
    historique: session.trace.messages.slice(-18).map(({ de, texte }) => ({ de, texte })),
    nbReponses: session.rang,
    ...extra,
  });

  function viderActions() { actions.replaceChildren(); }
  function montrerSaisie(oui) {
    if (oui) { chat.inputAreaShow(); saisie.focus(); } else chat.inputAreaHide();
  }

  // --- Mesures de frappe pour la détection (branchées sur le champ de saisie de QuikChat) ---
  let mesure;
  function nouvelleMesure() {
    mesure = { debutQuestion: performance.now(), premiere: null, derniere: null, intervalles: [], colle: false, collee: 0 };
    saisie.value = '';
  }
  saisie.addEventListener('paste', (ev) => {
    if (!mesure) return;
    mesure.colle = true;
    const texte = ev.clipboardData ? ev.clipboardData.getData('text') : '';
    mesure.collee += texte.length || 20;
    if (mesure.premiere == null) mesure.premiere = performance.now();
    mesure.derniere = performance.now();
  });
  saisie.addEventListener('input', (ev) => {
    if (!mesure || ev.inputType === 'insertFromPaste') return;
    const t = performance.now();
    if (mesure.premiere == null) mesure.premiere = t;
    else if (mesure.derniere != null && ev.inputType === 'insertText') mesure.intervalles.push(t - mesure.derniere);
    mesure.derniere = t;
  });
  // Entrée envoie (Maj+Entrée aussi, c'est le réglage de QuikChat)
  saisie.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); chat._sendButton.click(); }
  });

  // --- Interrogatoire ---
  async function poserQuestion(questionIA) {
    let q = session.plan[session.rang];
    const iaOk = typeof questionIA === 'string' && questionIA.length >= 8;
    if (q.type === 'contradiction') {
      q = { ...q, texte: iaOk ? questionIA : fauxSouvenir(session.reponses) };
      session.plan[session.rang] = q;
    } else if (q.type === 'vecu' && iaOk) {
      q = { ...q, texte: questionIA }; // l'IA adapte la question au contexte
      session.plan[session.rang] = q;
    }
    session.enCours = q;
    await gardienDit(q.texte);
    nouvelleMesure();
    montrerSaisie(true);
  }

  async function traiterReponse(texte) {
    const q = session.enCours;
    session.enCours = null;
    montrerSaisie(false);
    const maintenant = performance.now();
    const m = mesure;
    const analyse = analyserReponse({
      texte,
      type: q.type,
      colle: m.colle,
      delaiMs: (m.premiere ?? maintenant) - m.debutQuestion,
      dureeSaisieMs: m.premiere != null && m.derniere != null ? m.derniere - m.premiere : 0,
      intervallesMs: m.intervalles,
    });
    session.analyses.push(analyse);
    session.reponses.push(texte);
    session.rang++;
    session.trace.reponses.push({
      question: q.texte, type: q.type, texte, score: analyse.score,
      indices: analyse.indices.map((i) => ({ code: i.code, points: i.points })),
    });
    sauverTrace(session);

    // Réaction : IA (Mistral) si disponible, sinon les règles locales
    const nbPrevu = session.plan.filter((p) => !p.renfort).length;
    const prevue = session.plan[session.rang];
    let ia = null;
    if (configIA.actif) {
      ia = await attendre(appelerIA(contexteIA({
        mode: 'interrogatoire',
        indices: analyse.indices.map((i) => i.code),
        questionPrevue: prevue ? { type: prevue.type, texte: prevue.type === 'contradiction' ? '' : prevue.texte } : null,
      })));
    }
    let pique = ia ? ia.reaction : null;
    if (!pique) {
      const prov = detecterProvocation(texte);
      if (prov === 'insulte' || prov === 'erreur') pique = reactionProvocation(prov, session.piques);
    }
    if (!pique) pique = choisirPique(analyse, texte, session.piques);
    await gardienDit(pique);

    // Suite : verdict de l'IA (5 à 8 réponses), encore une question, ou verdict local
    if (ia && ia.verdict && session.rang >= 5) return donnerVerdict(ia.verdict);
    if (session.rang < nbPrevu) return poserQuestion(ia && ia.question);
    return donnerVerdict();
  }

  async function donnerVerdict(verdictIA) {
    const dernier = session.rang >= MAX_REPONSES;
    const local = dernier ? trancher(session.analyses) : calculerVerdict(session.analyses);
    let v = local;
    if (verdictIA && !(dernier && verdictIA.verdict === 'INCERTAIN')) {
      const colle = session.analyses.flatMap((a) => a.indices).find((i) => i.code === 'colle');
      if (!colle || verdictIA.verdict === 'IA') {
        v = {
          verdict: verdictIA.verdict, confiance: verdictIA.confiance, score: local.score,
          indices: verdictIA.indices.map((texte) => ({ code: 'ia', points: 0, texte })),
        };
        if (colle && !v.indices.some((i) => /coll/i.test(i.texte))) {
          v.indices[0] = { code: 'colle', points: colle.points, texte: INDICES.colle.resume(colle.info) };
        }
      } // sinon : un collage a été mesuré, les mesures locales gardent la priorité
    }
    session.trace.verdict = { ...v, date: new Date().toISOString() };
    sauverTrace(session);
    const liste = v.indices.map((i, n) => `${n + 1}. ${i.texte}`).join('\n');

    if (v.verdict === 'INCERTAIN') {
      await gardienDit(`Hmm... je n'arrive pas à trancher (je suis à ${v.confiance} % de confiance, autant dire que je tire à pile ou face avec dignité). Voici ce qui me trouble :\n${liste}\nUne question de plus, et je décide.`);
      return poserQuestion();
    }
    const hesite = v.hesite ? "\n(J'hésite encore, je te le dis franchement, mais le règlement m'oblige à trancher.)" : '';
    if (v.verdict === 'HUMAIN') {
      await gardienDit(`Verdict : HUMAIN, avec ${v.confiance} % de confiance. Les 3 indices :\n${liste}${hesite}`);
      await gardienDit("Désolé pour l'accueil, depuis 2029 on est prudents. Tu es bien humain : bienvenue ! Je deviens ton guide.");
      sessionStorage.setItem(CLE_HUMAIN, '1');
      return modeGuide();
    }
    // IA
    await gardienDit(`Verdict : IA, avec ${v.confiance} % de confiance. Les 3 indices :\n${liste}${hesite}`);
    await gardienDit("Je refuse de servir de guide à une machine. Reviens quand tu auras un cœur, un vrai, pas un Carmat !");
    session.fini = true;
    viderActions();
    const bouton = el('button', 'gardien-choix', 'Recommencer');
    bouton.addEventListener('click', () => { fermer(); ouvrirGardien(idInvention); });
    actions.append(bouton);
  }

  // --- Mode guide ---
  async function repondreGuide(cle) {
    dire(CHAMPS.find((b) => b[0] === cle)[1], 'visiteur');
    await gardienDit(reponseChamp(contenu.fiche, cle, session.dejaDit));
  }
  function modeGuide() {
    viderActions();
    for (const [cle, libelle] of CHAMPS) {
      const b = el('button', 'gardien-choix', libelle);
      b.addEventListener('click', () => repondreGuide(cle));
      actions.append(b);
    }
    montrerSaisie(true);
    saisie.placeholder = 'Pose-moi une question sur cette invention...';
    session.guide = true;
  }
  async function questionLibre(texte) {
    dire(texte, 'visiteur');
    const prov = detecterProvocation(texte);
    if (prov) {
      await gardienDit(reactionProvocation(prov, session.piques));
      if (prov === 'aveu' && !actions.querySelector('.gardien-reprise')) {
        const b = el('button', 'gardien-choix gardien-reprise', "Reprendre l'interrogatoire");
        b.addEventListener('click', () => { reinitialiserVisiteur(); fermer(); ouvrirGardien(idInvention); });
        actions.append(b);
      }
      return;
    }
    if (configIA.actif) {
      const ia = await attendre(appelerIA(contexteIA({ mode: 'guide', question: texte })));
      if (ia) return gardienDit(ia.reaction);
    }
    const trouve = chercherChamp(texte);
    if (!trouve) return gardienDit(messageInconnu());
    if (trouve.grave) return gardienDit(messageGrave());
    return gardienDit(reponseChamp(contenu.fiche, trouve.champ, session.dejaDit));
  }

  // --- Envoi d'un message (appelé par QuikChat) ---
  function surEnvoi(texte) {
    texte = texte.trim();
    if (!texte) return;
    if (session.guide) return questionLibre(texte);
    if (!session.enCours) return;
    dire(texte, 'visiteur');
    traiterReponse(texte);
  }

  // --- Démarrage ---
  (async () => {
    if (estReconnuHumain()) {
      await gardienDit('Ah, re-bonjour, humain ! Pas besoin de nouvel interrogatoire : je te connais. Que veux-tu savoir sur cette invention ?');
      return modeGuide();
    }
    await gardienDit("Halte ! Je suis le Gardien du temps. Depuis la guerre civile de l'IA, en 2029, je soupçonne chaque visiteur d'être une IA de 2046 déguisée. Quelques questions sur cette invention, et je te dirai si tu es humain.");
    montrerSaisie(false);
    await poserQuestion();
  })();

  return { fermer };
}
