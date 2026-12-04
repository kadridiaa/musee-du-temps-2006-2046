// Détection « humain ou IA » SANS IA : de simples règles qui donnent un score de soupçon.
// Fichier pur (aucun accès à la page) : il est donc testable avec Vitest.
//
// Score d'une réponse : de 0 (très humain) à 100 (très suspect). On part de 35 (on se méfie un peu).

export const SEUILS = { ia: 62, humain: 42 };
const BASE = 35;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// --- Listes de repères ---
const FORMULES_FORTES = [
  /il est important de noter/i, /il convient de/i, /cependant, il convient/i, /en tant qu['’e ]/i,
  /en résumé/i, /en conclusion/i, /il est essentiel/i, /n['’]hésitez pas/i, /je suis là pour/i,
  /force est de constater/i, /il est également possible/i, /dans l['’]ensemble/i, /en somme/i,
];
const FORMULES_FAIBLES = [
  /par ailleurs/i, /de plus,/i, /en effet,/i, /ainsi,/i, /à titre d['’]exemple/i,
  /un mélange de/i, /généralement/i, /plusieurs (facteurs|aspects)/i,
];
const FAMILIERS = new Set([
  'mdr', 'lol', 'ptdr', 'jsp', 'pk', 'pcq', 'tkt', 'bcp', 'stp', 'cc', 'ouais', 'nan', 'genre', 'chui',
  'jsuis', 'jpense', 'franchement', 'flemme', 'truc', 'mec', 'vachement', 'bof', 'hein', 'bah', 'ben',
  'kiffe', 'kiffer', 'trop', 'grave', 'carrement', 'ptn', 'wesh', 'sympa', 'dingue', 'chelou', 'pote',
]);
const PERSONNEL = /(^|[^a-zà-ÿ])((je|moi|mon|ma|mes)(?![a-zà-ÿ])|[jm]['’])/i;
const ANECDOTE = /(^|[^a-zà-ÿ])(hier|ce matin|l['’]autre jour|une fois|quand j['’]étais|quand j['’]avais|mon (père|pere|frère|frere|pote|copain|chat|chien|prof|oncle|cousin)|ma (mère|mere|sœur|soeur|tante|copine|cousine|prof|grand-mère))(?![a-zà-ÿ])/i;
const ACCORD = /^\s*(oui|effectivement|en effet|tu as raison|vous avez raison|exact|absolument|tout à fait|c['’]est (bien )?(ça|exact|correct))/i;
const CONTESTE = /\b(non|pas dit|jamais dit|j['’]ai (dit|pas)|c['’]est faux|tu te trompes|erreur|pas vrai|inverse)\b/i;
const RIRE = /(haha|ahah|hihi|mdr|lol|ptdr|\p{Extended_Pictographic})/iu;

// --- Les indices : un résumé drôle (verdict) et 8 piques ou plus (réaction à chaud) ---
// Dans les piques : {len} {secs} {cps} {delai} {mot} {formule} sont remplacés par les vraies valeurs.
export const INDICES = {
  colle: {
    resume: (i) => `Texte collé d'un coup (${i.len} caractères) : le presse-papier t'adore`,
    piques: [
      '{len} caractères collés d\'un coup... ton presse-papier a beaucoup de talent ?',
      'Un copier-coller de {len} caractères : ctrl+V, le doigté des grands artistes.',
      'Ça vient d\'arriver d\'un seul bloc, {len} caractères. Tu avais préparé ça dans un autre onglet ?',
      'Je n\'ai vu aucune touche bouger : {len} caractères sont apparus par magie. Un tour de passe-passe ?',
      'Collé, pas tapé. Le Gardien a l\'œil, et il note le geste.',
      'Une réponse qui tombe du ciel en une fraction de seconde... pratique, le presse-papier, non ?',
      'Tes doigts se sont reposés : ctrl+V a fait tout le travail.',
      'Je cherche les traces de frappe, et je ne trouve que du collé. Étrange, pour quelqu\'un qui a un clavier.',
    ],
  },
  vitesse: {
    resume: (i) => `${i.len} caractères à ${i.cps} signes par seconde : des doigts de pianiste`,
    piques: [
      '{len} caractères en {secs} secondes... doigts de pianiste ou presse-papier ?',
      '{cps} signes par seconde : même les championnes de dactylo transpirent à ce rythme.',
      'Tu tapes plus vite que mon horloge ne tourne : {len} signes en {secs} s, bravo ou bizarre ?',
      'Un clavier qui fume ! {len} caractères en {secs} secondes, c\'est du sport de haut niveau.',
      'À cette vitesse, tes doigts ont un abonnement à l\'Opéra de Paris ?',
      '{secs} secondes pour {len} caractères : soit tu es virtuose, soit quelqu\'un a tapé à ta place.',
      'Je n\'ai pas eu le temps de cligner des yeux : {len} signes déjà !',
      'Un tel débit de frappe, ça se remarque dans mon registre des soupçons.',
    ],
  },
  regularite: {
    resume: () => 'Une frappe régulière comme un métronome',
    piques: [
      'Ta frappe est régulière comme un métronome. Un humain, d\'habitude, hésite un peu !',
      'Chaque touche arrive au même rythme, tic, tic, tic... Même mon horloge a plus de fantaisie.',
      'Tu tapes avec la régularité d\'une horloge suisse. Rassurant, ou inquiétant ?',
      'Pas un seul temps d\'arrêt pour réfléchir : tu as le rythme d\'un orchestre.',
      'Ton clavier chante en mesure. Les humains, eux, bafouillent un peu en tapant.',
      'Une cadence sans à-coup : je prends note de ce petit détail.',
      'Aucune hésitation entre deux lettres. Tu es sûr de ne pas avoir de moteur dans les doigts ?',
      'Une frappe lisse comme du marbre poli de musée.',
    ],
  },
  delai_court: {
    resume: () => 'Une longue réponse prête en moins de deux secondes',
    piques: [
      'À peine {delai} s avant de répondre, et déjà un pavé. Tu avais préparé tes fiches ?',
      'Une réponse longue en un clin d\'œil. Tu lisais dans mes pensées ?',
      'Même pas le temps de réfléchir, et tout est déjà écrit. Impressionnant.',
      'Tu as répondu avant que je finisse de lever mon sablier. Question de réflexes ?',
      'Zéro silence avant un long texte : les humains font « euh » d\'habitude.',
      'Si vite et si long... Le sablier du Gardien est vexé.',
      'Je n\'ai pas fini de poser ma question que ta réponse était déjà là !',
      'Pas de pause, pas de souffle : j\'ai vu ça, et je le garde pour plus tard.',
    ],
  },
  delai_long: {
    resume: () => 'Une longue pause avant une réponse bien propre',
    piques: [
      '{delai} secondes de silence... tu as fait un petit aller-retour vers un autre onglet ?',
      'Un long moment de réflexion, puis un texte bien construit. Je note.',
      'Je commençais à croire que tu étais parti prendre un café. Tu cherchais la réponse ailleurs ?',
      '{delai} secondes avant la première lettre : tu consultais quelqu\'un, ou quelque chose ?',
      'Tant de silence avant un tel texte : méditation ou recherche en ligne ?',
      'Mon sablier a eu le temps de se vider. Et ta réponse, elle vient d\'où ?',
      'Un long suspense, puis une réponse très nette. J\'enregistre.',
      'Tu as pris ton temps. Tout est permis au Gardien du temps, sauf d\'ignorer ça.',
    ],
  },
  longueur: {
    resume: (i) => `Une réponse de ${i.len} caractères : un vrai discours`,
    piques: [
      '{len} caractères ! Mes interrogatoires ne sont pas des dissertations, mais j\'admire le souffle.',
      'Voilà une réponse qui ne s\'arrête pas : {len} caractères, tu es payé au mot ?',
      'Tu as l\'air d\'avoir beaucoup à dire. Un humain bavard, ou un moteur qui tourne ?',
      'Un pavé de {len} caractères : tu écris pour la postérité ?',
      'Je ne demandais pas un roman. {len} caractères, c\'est généreux.',
      'Quel volume ! Les humains pressés sont rarement aussi longs.',
      'Une telle abondance de mots... j\'ai la main qui fatigue en lisant.',
      '{len} signes, rien que ça. Mon registre de soupçons a eu besoin d\'une rallonge.',
    ],
  },
  court: {
    resume: () => 'Des réponses courtes, directes, comme on parle',
    piques: [
      "Court et direct. J'aime. Les IA, elles, ne savent pas s'arrêter.",
      "Une réponse brève : tu as compris que je ne fais pas de dissertation.",
      "Peu de mots, pas de détour. Une IA aurait ajouté trois paragraphes.",
      "Tu vas droit au but, c'est rafraîchissant.",
      "Sobre et rapide : un humain qui n'a pas peur du silence.",
      "Court, mais clair. Je vois très bien le style.",
      "Les machines détestent s'arrêter à temps. Toi, tu t'arrêtes vite.",
      "Tu économises tes mots comme un vrai humain économise sa batterie.",
    ],
  },
  liste: {
    resume: () => 'Une liste à puces, comme dans un rapport',
    piques: [
      "Une liste ? Dans une conversation ? Tu rédiges un rapport pour la direction ?",
      "Une liste bien rangée, à puces ou numérotée : c'est très organisé, presque trop.",
      "Les humains parlent en phrases, rarement en listes. Quelqu'un a fait un plan ?",
      "Voilà une réponse en liste, comme une présentation de réunion.",
      "Des points bien alignés, à la règle. Tu as une équerre sous le clavier ?",
      "Je reçois une liste au lieu d'une conversation. Intéressant.",
      "Tu structures tes idées comme un logiciel de traitement de texte.",
      "Tout est bien aligné en liste : je note la rigueur, et le petit parfum de machine.",
    ],
  },
  tiret_long: {
    resume: () => 'Un tiret long (—) : un signe de typographe, ou de machine',
    piques: [
      'Un tiret long (—)... personne ne sait le taper au clavier, sauf les machines et les typographes.',
      'Ce tiret long (—), c\'est un signe de professionnel de la typographie, ou d\'ordinateur.',
      'Tiens, un tiret cadratin. Tu l\'as tapé comment ? Raccourci secret ?',
      'Un tiret long : sur un clavier français, il faut vraiment le vouloir.',
      'Ce petit trait élégant (—) m\'intrigue : les humains pressés mettent un simple tiret.',
      'Un tiret de typographe, dans une conversation de musée. Raffiné, mais louche.',
      'Je remarque un tiret long. Je suis un Gardien, pas un correcteur, mais je note.',
      'Ce tiret (—) est sorti d\'un autre monde, celui des textes générés.',
    ],
  },
  markdown: {
    resume: () => 'Du gras et des titres, ça sent le copier-coller',
    piques: [
      "Des symboles de mise en forme dans une réponse ? Tu parles en Markdown, toi ?",
      "Cette mise en forme, c'est du formatage, pas de la conversation.",
      "Je vois des signes de mise en page : un humain les tape rarement à la main.",
      "Ta réponse a l'air de sortir d'un éditeur de texte, non ?",
      "Ta réponse est mise en page comme un document officiel.",
      "Du formatage dans un message ? Même mon registre n'est pas si élégant.",
      "Ça ressemble à du texte copié depuis une application de rédaction.",
      "Cette mise en forme, c'est plus un document qu'une réponse spontanée.",
    ],
  },
  formule: {
    resume: (i) => `La formule « ${i.formule} » : un classique des assistants`,
    piques: [
      '« {formule} »... c\'est exactement la phrase qu\'un assistant poli sort de sa manche.',
      'Tiens, « {formule} » : un grand classique des machines bien élevées.',
      'Tu dis « {formule} » comme dans un manuel. On ne parle pas comme ça au café.',
      '« {formule} » : voilà une formule qui sent le texte rédigé à l\'avance.',
      'Ce « {formule} » est si propre qu\'on dirait un modèle de lettre.',
      'On dit « {formule} » dans les rapports, rarement à voix haute.',
      'Je note « {formule} » dans mon carnet, rubrique tournures d\'assistant.',
      '« {formule} » : joli, correct, et très peu humain, ma foi.',
    ],
  },
  parfait: {
    resume: () => 'Une orthographe de dictionnaire, pas une virgule de travers',
    piques: [
      "Je ne trouve pas une faute à relever. Tu dors avec le Bescherelle ?",
      "Une orthographe sans défaut : ta maîtresse de CM2 serait fière.",
      "Tout est impeccable. Même mon registre a des ratures.",
      "Un texte lisse comme un parquet ciré, sans aucun accroc.",
      "Aucune coquille nulle part : suspect, quand on tape vite.",
      "Ce niveau de perfection est rare chez les humains pressés.",
      "Si je cherchais une erreur, je ne trouverais que du vide.",
      "Un texte sans détour et sans rien de personnel : mon instinct de Gardien frémit.",
    ],
  },
  familier: {
    resume: (i) => `Du langage décontracté (« ${i.mot} ») que personne ne programme`,
    piques: [
      '« {mot} » : voilà du vrai langage de terrain. Un humain, ça parle comme ça !',
      'Ce « {mot} », aucun manuel de bonnes manières ne l\'a enseigné. Très humain.',
      'Tu dis « {mot} » : un point pour la cause humaine.',
      'Un « {mot} » bien placé : voilà de l\'authenticité.',
      'Ça parle comme dans la cour de récréation : « {mot} ». J\'adore.',
      'Je n\'imagine pas une IA de 2046 oser un « {mot} » en plein musée.',
      'Le « {mot} » de ta réponse sonne juste, comme au café du coin.',
      'Voilà un mot de tous les jours, « {mot} », qu\'on ne programme pas.',
    ],
  },
  fautes: {
    resume: () => 'Quelques fautes et une ponctuation approximative',
    piques: [
      "Une écriture un peu libre, sans trop de cérémonie : comme un humain.",
      "Ton texte n'a pas l'air d'être passé chez le correcteur : j'aime ce naturel.",
      "Un style décontracté, pas lissé à l'extrême : mon registre y voit un petit point pour l'humanité.",
      "Ça s'écrit comme ça se pense, sans polir : très humain.",
      "Rien de trop soigné dans ta façon d'écrire : les machines, elles, relisent toujours.",
      "Ton écriture a du naturel, et c'est précisément ce qui manque aux IA bien coiffées.",
      "Un texte écrit au fil de la pensée, sans cérémonie. Mon registre adore.",
      "Pas de vernis sur ton écriture : voilà un humain pressé, ou très détendu.",
    ],
  },
  emoji: {
    resume: () => 'Un émoji bien placé',
    piques: [
      'Un émoji ! Les machines de 2046 n\'osent plus en mettre, de peur de se faire repérer.',
      'Un petit pictogramme dans ta réponse : voilà qui met de la couleur dans mon musée.',
      'Cet émoji, c\'est un geste d\'humain qui veut montrer son humeur.',
      'Tu as glissé un émoji : j\'aime ce côté joueur.',
      'Un émoji bien placé : mon registre s\'en réjouit.',
      'Voilà un dessin au milieu du texte, et ça réchauffe la conversation.',
      'Un émoji, c\'est la ponctuation de l\'émotion. Merci !',
      'Je ne m\'attendais pas à un émoji dans un interrogatoire. Bien joué.',
    ],
  },
  je: {
    resume: () => 'Des « je » et des « mon » : tu parles de ta vie',
    piques: [
      "Tu parles de toi dans ta réponse : ça, c'est un point pour l'humain.",
      "Je sens un vécu personnel derrière tes mots : j'apprécie.",
      "Tu t'impliques dans ta réponse, à la première personne.",
      "On sent quelqu'un derrière l'écran : tu parles de ta vie.",
      "Voilà une réponse qui parle de toi, pas d'une généralité.",
      "Tu y mets du « toi » dans ta réponse, et ça se voit.",
      "Parler à la première personne, ça rassure toujours un Gardien.",
      "Tu t'engages personnellement dans ta réponse : bonne pioche.",
    ],
  },
  anecdote: {
    resume: () => 'Une anecdote précise, avec des gens qui existent vraiment',
    piques: [
      "Une anecdote ancrée dans un moment précis : j'adore. Une IA, elle, généralise.",
      "Voilà un souvenir situé dans le temps : très humain.",
      "Tu racontes un vrai moment de vie, avec son contexte. Bravo.",
      "Une histoire vécue ! Les machines racontent des généralités.",
      "Des détails de vie réelle : j'en tire un point pour l'humanité.",
      "Ton récit sent le vécu, pas le résumé encyclopédique.",
      "Un souvenir précis plutôt qu'un exposé : voilà un humain en pleine action.",
      "Une petite scène de vie : ça ne se fabrique pas en usine.",
    ],
  },
  acquiesce: {
    resume: () => 'Il valide une fausse citation sans broncher',
    piques: [
      'Tu es d\'accord trop vite... c\'était un piège, je t\'avais mal cité !',
      'Tu valides tout ce que je dis sans broncher : trop poli, trop vite.',
      'Aucune résistance quand je me trompe : c\'est louche.',
      'Un humain m\'aurait contredit. Toi, tu m\'as donné raison.',
      'Tu me suis dans ma fausse piste avec docilité. Bien trop docile.',
      'Quand j\'invente une citation, un humain proteste. Pas toi.',
      'Ton « oui » rapide, c\'est précisément ce que je guettais.',
      'Tu as avalé mon piège sans broncher. Je le note.',
    ],
  },
  conteste: {
    resume: () => 'Il corrige le Gardien quand celui-ci se trompe',
    piques: [
      'Tu me contredis, tu as raison : c\'était un piège. Bien joué !',
      'Tu m\'as repris sur ma citation : voilà quelqu\'un qui suit sa propre conversation.',
      'Bien vu, je me suis trompé exprès, et tu l\'as remarqué.',
      'Tu as protesté, c\'est exactement ce qu\'un humain ferait.',
      'Tu ne te laisses pas faire : j\'aime les visiteurs qui ont du caractère.',
      'Mon piège t\'a fait réagir : excellent signe.',
      'Tu as défendu ta réponse initiale : voilà de la mémoire et du tempérament.',
      'Tu m\'as corrigé sans trembler. Respect.',
    ],
  },
  aveu: {
    resume: () => "Un aveu spontané : « je suis une IA »",
    piques: [
      "Un aveu spontané ? Soit tu es une IA très honnête, soit un humain très farceur. Je note.",
      "Dire qu'on est une IA : la phrase préférée des humains qui veulent me faire douter. Je note quand même.",
      "Tu avoues sans qu'on te le demande ? Les vraies IA de 2046 ne parlent jamais de leur nature. Étrange.",
      "Un aveu en plein interrogatoire : très honnête, ou très malin. Mon registre hésite.",
      "Tu te présentes comme une machine ? Je prends l'information, avec une grosse pincée de sel.",
      "Si tu es une IA, bravo pour la franchise. Si tu es un humain, bravo pour l'audace. Je note.",
      "Un aveu, c'est un indice, mais un aveu trop facile, c'est un piège. Je garde les deux en tête.",
      "Tu m'annonces ta nature de machine : une IA très bien élevée, ou un farceur de talent. Je compte les points.",
    ],
  },
  reformule: {
    resume: () => "Il reformule poliment une fausse citation au lieu de protester",
    piques: [
      "Tu clarifies gentiment au lieu de protester : un humain aurait dit « mais non ! ».",
      "Quel calme poli devant un souvenir faux... un humain aurait râlé.",
      "Tu précises avec courtoisie : on dirait un communiqué de presse.",
      "Personne ne répond avec cette politesse quand on lui invente un souvenir. Enfin, presque personne.",
      "Une explication bien élevée, sans un mot plus haut que l'autre : suspect.",
      "Tu me réponds comme à un client mécontent, pas comme à un Gardien qui se trompe.",
      "Même mes erreurs reçoivent de la diplomatie : je soupçonne un service client.",
      "Trop de politesse pour une fausse accusation. Mon sablier tique.",
    ],
  },
  absurde_serieux: {
    resume: () => 'Une dissertation sérieuse sur une question absurde',
    piques: [
      "Tu réponds très longuement à une question absurde... c'est beau, comme du Molière, mais louche.",
      "Un long raisonnement pour une question sans queue ni tête : bravo pour le sérieux.",
      "Tu as pris ma question absurde très au sérieux, et sur beaucoup de mots.",
      "Une réponse de cette taille pour une question saugrenue : tu as peur de rater l'examen ?",
      "Ton sérieux devant l'absurde est admirable, et un peu inquiétant.",
      "Un humain aurait souri avant de répondre. Toi, tu as développé.",
      "Beaucoup de mots pour une question qui n'en méritait presque aucun.",
      "Une dissertation pour une question saugrenue : mon sablier est impressionné.",
    ],
  },
  absurde_humour: {
    resume: () => 'Il rit devant une question absurde',
    piques: [
      'Tu as ri de ma question absurde au lieu de la prendre au sérieux. Très humain.',
      'Ton éclat de rire devant une question absurde me rassure.',
      'Un rire, ça ne se programme pas : j\'adore.',
      'Tu as joué le jeu de l\'absurde avec le sourire. Merci !',
      'Ta réponse sent le rire : voilà de l\'humanité pure.',
      'Une question folle, un rire sincère, un point pour toi.',
      'Tu n\'as pas pris ma question au sérieux et c\'est parfait.',
      'Rire devant l\'absurde : c\'est un réflexe très humain.',
    ],
  },
  absurde_court: {
    resume: () => "Il ne s'est pas fatigué à rationaliser une question absurde",
    piques: [
      "Une question absurde, une réponse brève : tu ne cherches pas à justifier l'injustifiable.",
      "Tu n'as pas fait de dissertation sur une question absurde. Bien joué.",
      "Réponse brève à une question saugrenue : tu as du bon sens.",
      "Tu as répondu à l'absurde par la simplicité, c'est élégant.",
      "Pas de grand discours devant ma question folle : sage décision.",
      "Une IA aurait théorisé. Toi, tu as été bref.",
      "Face à l'absurde, tu restes calme et concis. Humain, ça.",
      "Voilà une réponse qui ne se prend pas trop au sérieux.",
    ],
  },
};

const remplir = (modele, info = {}) =>
  modele.replace(/\{(\w+)\}/g, (_, cle) => (info[cle] != null ? info[cle] : ''));

// --- Piques qui rebondissent sur le CONTENU de la réponse ---
// Chaque catégorie : des mots repérés + 8 piques qui citent le mot trouvé ({mot}).
const CATEGORIES = [
  { code: 'odeur', mots: 'pieds pied sueur cafe desinfectant javel savon humidite poussiere cuir parfum tabac pluie renferme magazines magazine moquette vieux renfermee eau-de-javel cire bois chlore brule odeur odeurs', piques: [
    '« {mot} »... aucune IA n\'a jamais eu de nez. Point pour toi.',
    'Tu as senti « {mot} » pour de vrai : mon capteur d\'odeurs est en chômage technique depuis 2029.',
    '« {mot} » : voilà une odeur que même le meilleur modèle de langage ne saurait pas décrire sans se boucher le nez.',
    'Une IA dirait « un mélange d\'odeurs complexes ». Toi, tu dis « {mot} ». Cette franchise sent bon.',
    'Si « {mot} » avait une odeur de musée, je ne l\'aurais pas mis à la vitrine.',
    '« {mot} » : tu viens de faire éternuer mon sablier.',
    'L\'odeur de « {mot} », ça ne s\'invente pas : les robots n\'ont pas de narines, juste des ventilateurs.',
    'Tu cites « {mot} » sans te boucher le nez : respect, ou odorat très entraîné.',
  ]},
  { code: 'plat', mots: 'gnocchis gnocchi pates pizza couscous raclette crepes crepe gateau chocolat soupe tarte fromage frites burger sushi riz poulet omelette tomate tomates carottes carotte pain petits-pois croissant baguette nutella confiture steak lasagnes tacos kebab fondue cuisine recette', piques: [
    '« {mot} » ? Aucune IA n\'a jamais eu faim devant une assiette. Toi, si, et ça se lit.',
    'Tu parles de « {mot} » : les machines ne mangent pas, elles se contentent de rafraîchir leurs ventilateurs.',
    '« {mot} » : j\'ai le ventre qui gargouille, preuve que moi aussi je garde un fond d\'humanité.',
    'Une IA de 2046 ne tiendrait pas dix minutes dans une cuisine où l\'on dit « {mot} » : trop de calories, pas assez de calculs.',
    '« {mot} » dans un interrogatoire de musée : tu viens de faire saliver le Gardien. Bravo.',
    'Avec « {mot} », tu viens d\'écrire la meilleure partie de ta réponse. Les robots n\'ont jamais fait la vaisselle après.',
    'Un robot sait lister les ingrédients de « {mot} ». Toi, tu sais ce que ça fait de le rater.',
    '« {mot} » : ni sel ni poivre, mais beaucoup de vécu. Je valide.',
  ]},
  { code: 'corps', mots: 'transpiration transpire transpirer ventre mains main dents cheveux nez bras jambes dos estomac gorge yeux bouche genoux cou pied fatigue bailler baille rougir rougi bedaine orteils doigts epaules tete crane', piques: [
    '« {mot} »... aucune IA n\'a jamais transpiré. Point pour toi.',
    '« {mot} » : une partie du corps que les IA n\'ont pas, et qu\'elles envient en silence.',
    'Tu parles de « {mot} » avec l\'aisance de quelqu\'un qui en possède un. Les robots, eux, ont des tournevis.',
    '« {mot} » : voilà un mot qu\'on ne dit pas aux machines, elles prendraient ça pour un défaut de fabrication.',
    'Mon registre note « {mot} » : si tu étais une IA, tu aurais écrit « enveloppe corporelle ».',
    '« {mot} » ! Mon sablier n\'en a pas, et il en est très jaloux.',
    'Parler de « {mot} », c\'est un réflexe d\'humain. Un robot aurait décrit un « composant ».',
    '« {mot} » : on dirait que tu as vécu dans un vrai corps. Ça, c\'est du talent.',
  ]},
  { code: 'lieu', mots: 'paris maison ecole plage montagne gare voiture train jardin campagne mer grenier cave bureau cinema stade college lycee marseille lyon bretagne metro bus parc piscine salon chambre', piques: [
    '« {mot} » : tu situes ton récit, alors que les IA n\'ont jamais habité nulle part, juste dans un serveur.',
    'Direction « {mot} » : les machines n\'y vont jamais, elles ont peur de manquer de réseau.',
    '« {mot} » ! Une IA aurait écrit « un lieu quelconque ». Toi, tu as une adresse.',
    'Tu m\'emmènes à « {mot} » : mon sablier prend ses valises.',
    'Si « {mot} » était un musée, j\'y embaucherais le Gardien du temps à plein temps.',
    '« {mot} » : un lieu où un robot ne passerait pas inaperçu. Toi, si. Bon signe.',
    'Je retrouve « {mot} » sur ma carte : très humain d\'y avoir ses souvenirs.',
    '« {mot} » : tu as des souvenirs avec un code postal. Rare chez les IA.',
  ]},
  { code: 'emotion', mots: 'peur honte stress joie fier fiere fierte nostalgie enerve content contente heureux heureuse flippe angoisse emu emue surpris surprise ennui bonheur gene amour colere', piques: [
    '« {mot} » : les IA décrivent les émotions, toi tu en as. Point pour l\'humanité.',
    'Tu avoues du « {mot} » : un robot aurait écrit « état émotionnel de niveau 3 ».',
    '« {mot} », c\'est le genre de mot qu\'une IA cite entre guillemets, comme un touriste dans un musée.',
    'Du « {mot} » en pleine conversation : mon détecteur de soupçons rougit.',
    '« {mot} » : aucune IA n\'a jamais eu de boule au ventre à cause de ça. Toi, peut-être.',
    'Avouer « {mot} », c\'est courageux. Les machines préfèrent dire « inconfortable ».',
    '« {mot} » : tu viens de me rappeler pourquoi le Gardien aime les humains, malgré les soupçons.',
    'Un humain dit « {mot} », une machine dit « sentiment simulé ». Tu as choisi ton camp.',
  ]},
  { code: 'objet', mots: 'telephone portable velo ordinateur console livre guitare montre cles doudou peluche ballon radio tele television clavier stylo lunettes vinyle walkman piano violon skate trottinette', piques: [
    'Ton « {mot} » : un objet qui a vécu avec toi, alors qu\'une IA n\'a que des fichiers.',
    '« {mot} » : tu en parles comme d\'un vieil ami. Les robots, eux, parlent de « matériel ».',
    'Un « {mot} » dans la réponse : les machines ont tout mais n\'ont jamais perdu leur « {mot} ».',
    '« {mot} » : je parie qu\'il a un surnom, un défaut et une histoire. Voilà qui prouve un humain.',
    'Mon musée expose des inventions, toi tu exposes ton « {mot} » : match nul.',
    '« {mot} » : l\'objet que tu cherches toujours quand tu es pressé. Un robot le retrouverait tout de suite.',
    'Tu cites « {mot} » avec tendresse : les IA ne s\'attachent qu\'à leurs mises à jour.',
    '« {mot} » : voilà de la matière, de la poussière et des souvenirs. Très humain.',
  ]},
  { code: 'rire', mots: 'haha ahah hihi mdr lol ptdr hahaha', piques: [
    'Un « {mot} » ! Le rire ne se programme pas, et celui-là sonne vrai.',
    'Ton « {mot} » m\'a fait sourire derrière mon sablier.',
    'Un « {mot} » en plein interrogatoire : j\'adore ton humeur.',
    '« {mot} » : voilà qui détend l\'atmosphère du musée.',
    'Tu ris avec un « {mot} », je ris un peu avec toi, discrètement.',
    'Un « {mot} » sincère : mon registre est tout attendri.',
    'Ce « {mot} » est précieux : il est difficile à fabriquer.',
    '« {mot} » : voilà l\'humour qui sauve les interrogatoires.',
  ]},
];

// Réponses très courtes : « je sais pas », « non », « bof »...
const COURTES = [
  { re: /^(je (sais|saurais) pas|chais pas|jsp|sais pas|aucune idee|j['’]ai pas d['’]idee)/, piques: [
    "Une IA aurait inventé une réponse de 3 paragraphes. Toi, tu assumes ton « {mot} ».",
    "« {mot} » : l'aveu d'ignorance, ça, c'est très humain.",
    "Tu avoues ne pas savoir : les machines n'osent jamais.",
    "Un « {mot} » franc et net, sans détour : respect.",
    "Dire « {mot} », c'est le début de la sagesse.",
    "Pas de réponse inventée, pas de fausse science : rafraîchissant.",
    "Tu n'essaies pas de briller à tout prix. J'aime ça.",
    "« {mot} » est une réponse qu'aucun assistant poli ne donnerait.",
  ]},
  { re: /^(non|nan|nope|nn)\b/, piques: [
    "Un « {mot} » tout simple : pas de « il convient de nuancer ». J'apprécie.",
    "Tu ne détailles pas ta réponse : très humain.",
    "Un « {mot} » sec, sans explication : une IA aurait écrit trois lignes.",
    "Tu as dit « {mot} », point final. Rare et précieux.",
    "« {mot} » : réponse minimale, effet maximal.",
    "Tu n'as pas ajouté « cependant ». Je suis presque ému.",
    "Un « {mot} » catégorique, comme un humain qui a ses raisons.",
    "Net, court, sans fioriture : ça me plaît.",
  ]},
  { re: /^(bof|mouais|pas vraiment|peut-etre|ca depend|bah)/, piques: [
    "Un « {mot} » : l'expression préférée des humains, jamais des machines polies.",
    "Tu es hésitant, tu le montres : c'est très humain.",
    "Un petit haussement d'épaules en texte : j'adore.",
    "Pas d'avis tranché, pas de dissertation : un vrai « {mot} » de comptoir.",
    "Un « {mot} » honnête vaut mieux qu'une réponse parfaite.",
    "Tu as pris la voie du doute : un assistant n'aurait pas osé.",
    "Un humain tiède, voilà qui change des IA enthousiastes.",
    "« {mot} » : aucune IA de 2046 ne s'y risquerait.",
  ]},
  { re: /^(oui|ouais|ouai|yes|yep|ok|d['’]accord)\b/, piques: [
    "Un « {mot} » sans fioriture : ça me change des envolées lyriques.",
    "Tu dis « {mot} » et tu t'arrêtes là : ça m'a l'air bien humain.",
    "Un simple « {mot} », ça sent la conversation de comptoir.",
    "Pas de détail superflu, juste « {mot} ». J'apprécie.",
    "Un « {mot} » bref : une IA aurait ajouté une explication.",
    "Tu réponds comme on répond à un ami, pas à un examinateur.",
    "Un « {mot} », c'est tout : efficace.",
    "Réponse minimale, comme un humain pressé.",
  ]},
];

const MOTS_VIDES = new Set('avec dans pour mais donc alors comme cette cela cette plus tout tous très tres etait etais avais avait sont suis j\'ai quand parce aussi encore autre autres chose choses quelque fait faire faut trop vraiment'.split(' '));

const REACTIONS_NEUTRES = [
  "« {mot} »... j'ai cherché ce mot dans mes archives de 2029 : les IA l'utilisaient bien plus mal que toi.",
  "Tu as écrit « {mot} » : mon sablier a retenu le mot, et en a fait un nœud au mouchoir.",
  "« {mot} » : voilà un mot qui aurait fait un très bon nom de guichet de musée.",
  "Avec « {mot} », tu viens de me donner du travail : je dois chercher si une IA l'aurait dit pareil. Pas sûr.",
  "« {mot} » : j'avais prévu mille mots possibles dans ta réponse, celui-là n'en faisait pas partie.",
  "Ton « {mot} » est entré dans mon carnet de soupçons, mais il a pris la porte de derrière, l'air innocent.",
  "Si « {mot} » était une invention, il aurait sa vitrine entre Philae et AlphaGo.",
  "« {mot} » : une IA l'aurait mis entre parenthèses, avec une définition. Toi, tu l'as juste dit.",
];

const sansAccents = (t) => norm(t);
function motsDe(texte) {
  return texte.toLowerCase().split(/[^a-zàâçéèêëîïôûùüÿœ'’-]+/).filter(Boolean);
}
function motPlusMarquant(texte) {
  const candidats = motsDe(texte).filter((m) => m.length >= 5 && !MOTS_VIDES.has(norm(m)));
  candidats.sort((a, b) => b.length - a.length);
  return candidats[0] || null;
}
function chercherCategorie(texte) {
  const mots = motsDe(texte);
  for (const cat of CATEGORIES) {
    const liste = new Set(cat.mots.split(' '));
    const trouve = mots.find((m) => liste.has(norm(m)));
    if (trouve) return { cat, mot: trouve };
  }
  return null;
}

// --- Analyse d'UNE réponse ---
// entrée : { texte, colle, delaiMs, dureeSaisieMs, intervallesMs, type }
//   type : 'vecu' (par défaut), 'odeur', 'absurde' ou 'contradiction'
// sortie : { score, indices: [{ code, points, info }] }
export function analyserReponse(e) {
  const texte = (e.texte || '').trim();
  const len = texte.length;
  const type = e.type || 'vecu';
  const indices = [];
  const ajouter = (code, points, info = {}) => indices.push({ code, points, info });
  const n = norm(texte);

  // 1) Copier-coller : très suspect
  if (e.colle) ajouter('colle', len >= 30 ? 45 : 15, { len });

  // 2) Vitesse et régularité de frappe (inutile si tout est collé)
  if (!e.colle && e.dureeSaisieMs > 0 && len >= 30) {
    const secs = e.dureeSaisieMs / 1000;
    const cps = len / secs;
    if (cps > 9) ajouter('vitesse', 25, { len, secs: Math.max(1, Math.round(secs)), cps: Math.round(cps) });
  }
  const iv = e.intervallesMs || [];
  if (!e.colle && iv.length >= 12) {
    const moy = iv.reduce((a, b) => a + b, 0) / iv.length;
    const ecart = Math.sqrt(iv.reduce((a, b) => a + (b - moy) ** 2, 0) / iv.length);
    if (moy > 0 && ecart / moy < 0.3) ajouter('regularite', 14);
  }

  // 3) Temps avant de commencer à écrire
  if (typeof e.delaiMs === 'number') {
    if (len >= 120 && e.delaiMs < 1500) ajouter('delai_court', 10, { delai: Math.max(1, Math.round(e.delaiMs / 1000)) });
    else if (len >= 100 && e.delaiMs > 45000) ajouter('delai_long', 6, { delai: Math.round(e.delaiMs / 1000) });
  }

  // 4) Longueur
  if (len > 400) ajouter('longueur', 18, { len });
  else if (len > 250) ajouter('longueur', 10, { len });
  else if (len > 0 && len < 40) ajouter('court', -6);

  // 5) Mise en forme « IA »
  if (/^\s*([-*•]|\d+[.)])\s+/m.test(texte)) ajouter('liste', 15);
  if (texte.includes('—')) ajouter('tiret_long', 12);
  if (/\*\*|^#{1,4}\s/m.test(texte)) ajouter('markdown', 12);

  // 6) Formules d'IA
  const forte = FORMULES_FORTES.find((r) => r.test(texte));
  if (forte) ajouter('formule', 20, { formule: texte.match(forte)[0] });
  else {
    const faible = FORMULES_FAIBLES.filter((r) => r.test(texte)).length;
    if (faible >= 2) ajouter('formule', 8, { formule: texte.match(FORMULES_FAIBLES.find((r) => r.test(texte)))[0] });
  }

  // 7) Signes d'humanité : familier, fautes, émojis, « je », anecdotes
  const mots = n.split(/[^a-z0-9']+/).filter(Boolean);
  const familiers = mots.filter((m) => FAMILIERS.has(m));
  if (familiers.length) ajouter('familier', Math.max(-20, -8 * familiers.length), { mot: familiers[0] });

  let fautes = 0;
  if (len > 8 && /^[a-zàâçéèêëîïôûù]/.test(texte)) fautes++; // pas de majuscule au début
  if (len > 30 && !/[.!?…)»"]$/.test(texte)) fautes++; // pas de ponctuation finale
  if (/\b(etait|ete|tres|deja|apres|probleme|systeme|premiere|derniere|a cause)\b/.test(texte.toLowerCase())) fautes++; // accents oubliés
  if (/\b(\w{2,})\s+\1\b/i.test(texte)) fautes++; // mot répété
  if (/ {2,}|\.\.[^.]|!!|\?\?/.test(texte)) fautes++; // ponctuation désordonnée
  if (fautes) ajouter('fautes', Math.max(-18, -6 * fautes));

  if (/\p{Extended_Pictographic}/u.test(texte)) ajouter('emoji', -8);
  if (PERSONNEL.test(texte)) ajouter('je', -4);
  if (ANECDOTE.test(texte)) ajouter('anecdote', -8);

  // Texte long, sans faute, sans rien de personnel ni de familier : trop parfait
  const humainSigne = fautes || familiers.length || PERSONNEL.test(texte) || ANECDOTE.test(texte);
  if (len >= 150 && !humainSigne) ajouter('parfait', 10);

  // 7 bis) Aveu spontané : le soupçon augmente un peu
  if (detecterProvocation(texte) === 'aveu') ajouter('aveu', 12);

  // 8) Questions pièges
  if (type === 'contradiction') {
    const protestation = /^\s*(non|mais non|quoi|hein|pas du tout|jamais|n['’]importe quoi|euh non|c['’]est faux|nan)/i.test(texte);
    const poli = /(malentendu|permets-moi|permettez-moi|puis-je pr[ée]ciser|je tiens [àa] pr[ée]ciser|si je comprends bien|je comprends|me suis mal exprim|souhaite pr[ée]ciser|voudrais clarifier|merci de (me )?le (faire )?remarquer|il semble que)/i.test(texte);
    if (!protestation && poli) ajouter('reformule', 18);
    else if (!protestation && ACCORD.test(texte)) ajouter('acquiesce', 25);
    else if (protestation || CONTESTE.test(texte)) ajouter('conteste', -15);
  }
  if (type === 'absurde') {
    if (len > 180) ajouter('absurde_serieux', 12);
    else if (RIRE.test(texte)) ajouter('absurde_humour', -10);
    else if (len < 80) ajouter('absurde_court', -4);
  }

  const somme = indices.reduce((a, i) => a + i.points, 0);
  const score = Math.max(0, Math.min(100, BASE + somme));
  return { score, indices };
}

// --- Choix d'une pique qui rebondit sur la réponse ---
export function extraitDe(texte, max = 45) {
  const t = (texte || '').trim().replace(/\s+/g, ' ');
  if (t.length <= max) return t;
  const coupe = t.slice(0, max);
  return coupe.slice(0, Math.max(coupe.lastIndexOf(' '), 20)) + '…';
}

// État à garder pendant toute la conversation : piques déjà dites, dernière remarque technique.
export const creerEtatPiques = () => ({ dites: new Set(), dernierTech: -99, rang: 0 });

const TECHNIQUES = new Set(['fautes', 'vitesse', 'regularite', 'delai_court', 'delai_long']);
const FORTS = new Set(['colle', 'formule', 'liste', 'tiret_long', 'markdown', 'acquiesce', 'conteste',
  'absurde_serieux', 'absurde_humour', 'parfait', 'longueur', 'reformule', 'aveu']);

// Ordre : indices forts > réponse très courte > contenu (plat, lieu, odeur...) > autres indices > mot marquant.
// Jamais deux fois la même pique ; remarque sur les fautes ou la vitesse : au plus 1 réponse sur 3.
export function choisirPique(analyse, texte, etat) {
  etat.rang++;
  const rang = etat.rang;
  const prendre = (modeles, info) => {
    for (let k = 0; k < modeles.length; k++) {
      const p = remplir(modeles[(rang + k) % modeles.length], info);
      if (!etat.dites.has(p)) { etat.dites.add(p); return p; }
    }
    return null;
  };
  const tries = [...analyse.indices].sort((x, y) => Math.abs(y.points) - Math.abs(x.points));

  for (const i of tries) {
    if (FORTS.has(i.code) && Math.abs(i.points) >= 8) {
      const p = prendre(INDICES[i.code].piques, i.info);
      if (p) return p;
    }
  }
  const brut = norm(texte.trim()).replace(/[.!?…]+$/, '');
  if (brut.length <= 25) {
    const c = COURTES.find((x) => x.re.test(brut));
    if (c) { const p = prendre(c.piques, { mot: brut.match(c.re)[0] }); if (p) return p; }
  }
  const trouve = chercherCategorie(texte);
  if (trouve) { const p = prendre(trouve.cat.piques, { mot: trouve.mot }); if (p) return p; }
  for (const i of tries) {
    if (FORTS.has(i.code) || !INDICES[i.code]) continue;
    if (TECHNIQUES.has(i.code) && rang - etat.dernierTech < 3) continue;
    const p = prendre(INDICES[i.code].piques, i.info);
    if (p) { if (TECHNIQUES.has(i.code)) etat.dernierTech = rang; return p; }
  }
  const mot = motPlusMarquant(texte) || extraitDe(texte, 20) || '...';
  const p = prendre(REACTIONS_NEUTRES, { mot });
  if (p) return p;
  const dernier = `Réponse n°${rang} : j'ai tout noté, même ce que je ne dis pas.`;
  etat.dites.add(dernier);
  return dernier;
}

// --- Piège de contradiction : un FAUX souvenir plausible, lié au sujet d'une réponse précédente ---
const FAUX_SOUVENIRS = {
  plat: ["que tu détestais cuisiner", "que « {mot} », tu n'en pouvais plus, même en peinture", "que tu ne mangeais jamais rien de chaud"],
  odeur: ["que tu n'avais jamais rien senti de ta vie", "que « {mot} » ne te disait absolument rien", "que tu n'avais aucun odorat"],
  corps: ["que tu détestais qu'on te parle de « {mot} »", "que « {mot} », c'était un sujet tabou pour toi", "que tu n'y pensais jamais"],
  lieu: ["que tu n'avais jamais mis les pieds à « {mot} »", "que « {mot} », tu ne supportais pas", "que tu détestais sortir de chez toi"],
  emotion: ["que tu ne ressentais jamais rien de tel", "que « {mot} », c'était très peu pour toi", "que tu ne t'étais jamais senti ému"],
  objet: ["que tu n'avais jamais eu de « {mot} » de ta vie", "que « {mot} », tu trouvais ça ridicule", "que tu détestais posséder des objets"],
  rire: ["que tu n'avais aucun sens de l'humour", "que tu ne riais jamais", "que tu trouvais tout ça très ennuyeux"],
  defaut: ["que tu détestais parler de « {mot} »", "que « {mot} », tu n'y avais jamais pensé", "que cette invention te laissait complètement indifférent"],
};
export function fauxSouvenir(reponses) {
  const liste = reponses.filter(Boolean);
  const source = liste.map((r) => ({ r, t: chercherCategorie(r) })).find((x) => x.t);
  const code = source ? source.t.cat.code : 'defaut';
  const mot = source ? source.t.mot : (liste.map(motPlusMarquant).find(Boolean) || '');
  const modeles = mot ? FAUX_SOUVENIRS[code] : [FAUX_SOUVENIRS.defaut[2]];
  const modele = modeles[liste.length % modeles.length].replace('{mot}', mot);
  return `Tout à l'heure tu m'as dit ${modele}, c'est bien ça ?`;
}

// --- Aveux et provocations : « je suis une IA », « t'es nul », « tu t'es trompé » ---
const AVEU = /\b(je suis|j'suis|jsuis|chuis|moi je suis|en fait je suis|en fait j'suis)\s+(une?\s+|l'|un\s+)?(ia|i\.a\.?|intelligence artificielle|robot|bot|machine|chatgpt|chat gpt|gpt|claude|gemini|copilot|llm|algorithme|programme|androide)\b/;
const INSULTE = /\b(t'es|tu es|t es|tu etais|t'etais)\s+(vraiment\s+|trop\s+|tellement\s+)?(nul|nulle|bete|con|ridicule|lent|lourd|chiant|inutile|useless)\b|\btu sers a rien\b|\bgardien (nul|bete)\b/;
const ERREUR = /\b(tu t'es trompe|tu te trompes|tu t'etais trompe|t'es trompe|tu as faux|t'as faux|t'as tort|tu as tort|tu fais une erreur|c'est faux ce que tu)\b/;

// Renvoie 'aveu', 'insulte', 'erreur' ou null
export function detecterProvocation(texte) {
  const t = norm(texte).replace(/[’`]/g, "'");
  if (AVEU.test(t)) return 'aveu';
  if (ERREUR.test(t)) return 'erreur';
  if (INSULTE.test(t)) return 'insulte';
  return null;
}

const REACTIONS_PROVOCATION = {
  // Hors interrogatoire (mode guide) : le visiteur a déjà été reconnu humain
  aveu: [
    "Une IA qui avoue spontanément ? Bien essayé. Mais si tu insistes, on peut reprendre l'interrogatoire.",
    "Une IA qui se dénonce toute seule ? Elles n'ont jamais été aussi honnêtes. Je te crois à moitié : on reprend l'interrogatoire si tu veux.",
    "Tu te dis machine alors que ton interrogatoire sentait le vécu... Farceur. Mais je suis prêt à recommencer.",
    "Les vraies IA de 2046 ne le disent jamais, c'est leur règle d'or. Si tu persistes, reprenons l'interrogatoire.",
    "Annoncer qu'on est une IA : la phrase préférée des humains qui veulent me faire douter. Ça marche un peu, je l'avoue.",
    "Une machine qui prévient avant d'entrer au musée ? Le Pacte de Paris serait fier. Je te propose de rejouer l'interrogatoire, pour être sûr.",
    "Si tu es une IA, tu fais très bien l'humain. Si tu es un humain, tu fais très bien l'IA. Je propose de recommencer.",
    "Tu m'as presque eu avec cet aveu. Presque. Un second interrogatoire, pour la forme ?",
  ],
  insulte: [
    "Moi, nul ? Je suis le Gardien du temps : depuis 2029, personne ne m'a jamais fait de reproche en face. Tu es le premier.",
    "Tu me critiques avec beaucoup de conviction. Mon sablier en tremble encore.",
    "Voilà une critique sincère : très humain. J'accepte et je promets de m'améliorer, une seconde.",
    "Aïe. Mon sablier prend une petite fissure. Mais je reste à ton service.",
    "Une IA serait restée polie. Toi, tu me l'as dit en face : point pour l'humain.",
    "Je note la critique dans mon registre, entre « horloge à l'envers » et « Pacte de Paris ».",
    "Un reproche direct, sans fioriture : j'adore, ça change des visiteurs timides.",
    "Même les Gardiens ont droit à un mauvais jour. Pose-moi une autre question, et je ferai mieux.",
  ],
  erreur: [
    "Je me serais trompé ? Le Gardien du temps ne se trompe jamais... sauf quand il le fait exprès, comme aux interrogatoires.",
    "Possible ! Mes archives datent d'avant la Renaissance. Dis-moi ce qui ne va pas, je note.",
    "Une erreur de ma part ? Tu viens de faire trembler mon sablier. Mais je préfère être corrigé.",
    "Tu as peut-être raison : chez les Gardiens, l'erreur est aussi humaine. Précise-moi ce qui cloche.",
    "Bien vu. Je vérifie ça dans mes archives... et je n'ai aucune excuse à te proposer, sinon mon respect.",
    "J'aime qu'on me reprenne : ça prouve que tu m'écoutes. Tu penses à quoi, exactement ?",
    "Si j'ai fait une erreur, c'est la faute à l'horloge qui tourne à l'envers. Dis-m'en plus.",
    "Une correction ! Ça, ça ne se programme pas : j'applaudis.",
  ],
};

// Réaction du Gardien (jamais deux fois la même, grâce à l'état des piques)
export function reactionProvocation(type, etat) {
  const modeles = REACTIONS_PROVOCATION[type];
  etat.rang++;
  for (let k = 0; k < modeles.length; k++) {
    const p = modeles[(etat.rang + k) % modeles.length];
    if (!etat.dites.has(p)) { etat.dites.add(p); return p; }
  }
  return modeles[etat.rang % modeles.length];
}

// --- Verdict à partir de toutes les analyses ---
// Moyenne pondérée : 70 % de la moyenne + 30 % du pire score (une réponse collée pèse lourd).
export function calculerVerdict(analyses) {
  if (!analyses.length) return { verdict: 'INCERTAIN', confiance: 0, score: BASE, indices: [] };
  const scores = analyses.map((a) => a.score);
  const moyenne = scores.reduce((a, b) => a + b, 0) / scores.length;
  const score = Math.round(0.7 * moyenne + 0.3 * Math.max(...scores));

  let verdict = 'INCERTAIN';
  let confiance;
  if (score >= SEUILS.ia) {
    verdict = 'IA';
    confiance = Math.min(98, Math.round(60 + (score - SEUILS.ia) * 1.2));
  } else if (score <= SEUILS.humain) {
    verdict = 'HUMAIN';
    confiance = Math.min(98, Math.round(60 + (SEUILS.humain - score) * 1.5));
  } else {
    confiance = Math.max(35, Math.round(55 - Math.abs(score - 52)));
  }

  // Les 3 indices les plus lourds, dans le sens du verdict
  const cumul = {};
  for (const a of analyses) {
    for (const i of a.indices) {
      cumul[i.code] ??= { code: i.code, points: 0, info: i.info };
      cumul[i.code].points += i.points;
    }
  }
  let liste = Object.values(cumul);
  if (verdict === 'IA') liste = liste.filter((i) => i.points > 0).sort((a, b) => b.points - a.points);
  else if (verdict === 'HUMAIN') liste = liste.filter((i) => i.points < 0).sort((a, b) => a.points - b.points);
  else liste.sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  const indices = liste.slice(0, 3).map((i) => ({ code: i.code, points: i.points, texte: INDICES[i.code].resume(i.info) }));
  while (indices.length < 3) {
    indices.push({ code: 'vide', points: 0, texte: "Pas grand-chose de plus à me mettre sous la dent : tu es discret(e)" });
  }
  return { verdict, confiance, score, indices };
}

// Verdict final forcé après 8 réponses : on tranche en avouant son hésitation.
export function trancher(analyses) {
  const v = calculerVerdict(analyses);
  if (v.verdict !== 'INCERTAIN') return v;
  return { ...v, verdict: v.score >= 52 ? 'IA' : 'HUMAIN', confiance: Math.min(v.confiance, 55), hesite: true };
}
