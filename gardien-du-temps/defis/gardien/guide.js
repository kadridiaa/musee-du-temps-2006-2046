// Mode guide : quelle partie de la fiche répondre à une question libre ? (fonctions pures)

export const CHAMPS = [
  ['qui', 'Qui ?'],
  ['quand', 'Quand ?'],
  ['ou', 'Où ?'],
  ['comment', 'Comment ça marche ?'],
  ['pourquoi', "Pourquoi c'est important ?"],
  ['chiffres', 'Chiffres clés ?'],
  ['anecdote', 'Une anecdote ?'],
];
const LIBELLE = Object.fromEntries(CHAMPS);

const sansAccents = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Ordre de priorité : le premier champ dont un mot-clé apparaît dans la question
const MOTS = [
  ['chiffres', /\b(combien|chiffre|chiffres|nombre|statistique|statistiques|cout|coute|couter|prix|budget|taille|poids|vitesse|kilometre|kilometres|km|euros|pourcent|pourcentage)\b/],
  ['quand', /\b(quand|date|annee|epoque|mois|jour|siecle)\b/],
  ['ou', /\b(lieu|pays|ville|endroit|situe|localisation|geographie|region|continent|adresse)\b/],
  ['comment', /\b(comment|fonctionne|fonctionnement|marche|principe|mecanisme|technique|explique|construit|fabrique|fabrication)\b/],
  ['pourquoi', /(\b(pourquoi|important|utile|interet|sert|usage|consequence|impact|avenir|changement)\b|aujourd)/],
  ['anecdote', /\b(anecdote|histoire|drole|insolite|savais|curiosite|amusant|surprenant|blague)\b/],
  ['qui', /\b(qui|inventeur|auteur|createur|equipe|personne|responsable|fondateur|chercheur|scientifique|cree|crees)\b/],
];
// Sujets graves : réponse sobre, sans blague
const GRAVE = /\b(mort|morts|mourir|deces|decede|decedes|victime|victimes|tue|tues|blesse|blesses|malade|malades|maladie|maladies|mortel|mortelle|mortalite)\b/;

// Renvoie { grave: true }, { champ: 'qui' } ou null (pas dans la fiche)
export function chercherChamp(question) {
  const brut = question.toLowerCase();
  const t = sansAccents(question);
  if (GRAVE.test(t)) return { grave: true };
  if (/(^|\s)où(\s|\?|$)/.test(brut)) return { champ: 'ou' };
  const trouve = MOTS.find(([, re]) => re.test(t));
  return trouve ? { champ: trouve[0] } : null;
}

const PAS_DANS_ARCHIVES = "Ce n'est pas dans mes archives.";

export function messageInconnu() {
  return `${PAS_DANS_ARCHIVES} Essaie plutôt l'un des boutons ci-dessous.`;
}
export function messageGrave() {
  return `${PAS_DANS_ARCHIVES} C'est un sujet sérieux, je préfère ne rien inventer. Les boutons ci-dessous te donnent ce que je sais.`;
}

// Réponse pour un champ. `deja` = ensemble des champs déjà donnés dans cette conversation.
export function reponseChamp(fiche, champ, deja) {
  if (!fiche[champ]) return messageInconnu();
  if (deja.has(champ)) {
    const suivant = CHAMPS.find(([c]) => !deja.has(c) && fiche[c]);
    if (!suivant) return "Je t'ai tout dit sur cette invention. Tu peux me poser une question libre, mais je n'ai plus rien de nouveau.";
    return `Je t'ai tout dit là-dessus, essaie « ${LIBELLE[suivant[0]]} » ?`;
  }
  deja.add(champ);
  return fiche[champ];
}
