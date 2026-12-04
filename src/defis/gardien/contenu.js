// Contenu du Gardien du temps : questions et fiches guides pour chaque invention.
// Règle : aucune question sur la maladie, le deuil ou la santé des proches.
// Les questions sont légères, drôles, de vécu simple ou d'imagination.
// Chaque fiche a 4 parties (qui, comment, pourquoi, anecdote) = le mode guide.

export const CONTENU = {
  vih: {
    questions: [
      "Un prix Nobel, ça te fait penser à quoi : un smoking, une médaille, un discours de 3 minutes ? Et toi, que ferais-tu sur scène ?",
      "Raconte une découverte que tu as faite par hasard (un objet retrouvé, un raccourci, une recette ratée qui était bonne quand même).",
      "Tu as déjà visité un laboratoire ou une salle de sciences ? Qu'est-ce qui t'a le plus surpris ?",
      "Quel est le plus petit truc que tu aies déjà observé à la loupe ou au microscope ?",
      "Si tu dînais avec un scientifique, vivant ou non, qui choisirais-tu ? Et quelle question un peu bête lui poserais-tu ?",
    ],
    fiche: {
      qui: "En 1983, à l'Institut Pasteur à Paris, Françoise Barré-Sinoussi et Luc Montagnier isolent le virus du VIH. Le prix Nobel de médecine les récompense en 2008.",
      comment: "Ils ont fait pousser des cellules en laboratoire, repéré un virus d'un genre particulier, puis l'ont observé au microscope électronique.",
      pourquoi: "Identifier un virus est la première étape pour le comprendre, fabriquer des tests et chercher des traitements.",
      anecdote: "Le virus a d'abord porté un autre nom, LAV, avant d'être rebaptisé VIH. L'équipe travaillait avec des moyens très modestes.",
    },
  },

  freemobile: {
    questions: [
      "C'était quoi ton tout premier téléphone ? Raconte sa sonnerie, ou son fond d'écran.",
      "Tu as déjà fait la queue pour acheter quelque chose de nouveau ? Quoi, et combien de temps ?",
      "Un forfait à 2 euros par mois : tu y crois, ou tu cherches l'arnaque ? Pourquoi ?",
      "Quelle application ouvres-tu en premier le matin ? Sois honnête, on est entre nous.",
      "Tu préfères envoyer un SMS, un vocal ou appeler ? Et qui reçoit le plus de tes messages ?",
    ],
    fiche: {
      qui: "En janvier 2012, l'opérateur Free, fondé par Xavier Niel, lance Free Mobile en France.",
      comment: "Il propose un forfait à 2 euros par mois, puis un autre sans engagement, en vendant la carte SIM en ligne et dans des distributeurs plutôt qu'en boutique.",
      pourquoi: "Il a fait baisser les prix partout et rendu le téléphone mobile accessible à beaucoup plus de monde.",
      anecdote: "Le jour du lancement, les distributeurs de cartes SIM ont été pris d'assaut et les files d'attente ont fait la une des journaux.",
    },
  },

  higgs: {
    questions: [
      "Si tu devais baptiser une particule, tu l'appellerais comment ? Un nom de chat, de plat, de ton voisin ?",
      "Tu étais plutôt fort ou nul en physique à l'école ? Raconte un souvenir de cours.",
      "Un tunnel de 27 kilomètres sous terre : tu y entrerais en vélo, en trottinette ou tu resterais dehors ?",
      "Quelle est la dernière fois où tu as cherché un truc pendant des heures (clés, télécommande...) et où tu l'as trouvé ?",
      "Comment expliquerais-tu « donner de la masse aux choses » à un enfant de 8 ans, avec un exemple du quotidien ?",
    ],
    fiche: {
      qui: "Le 4 juillet 2012, les équipes du CERN, près de Genève, annoncent la découverte d'une particule compatible avec le boson de Higgs. Peter Higgs et François Englert reçoivent le prix Nobel de physique en 2013.",
      comment: "Dans le LHC, un anneau de 27 km, on fait se heurter des protons presque à la vitesse de la lumière, puis des détecteurs géants cherchent la trace de la particule.",
      pourquoi: "Cette particule confirme comment les autres particules reçoivent leur masse, une pièce centrale de la physique moderne.",
      anecdote: "On l'appelle souvent « la particule de Dieu », un surnom que les physiciens n'aiment pas du tout.",
    },
  },

  carmat: {
    questions: [
      "Si ton cœur avait une chanson-thème pour accompagner ta journée, ce serait laquelle ?",
      "Raconte la dernière fois où ton cœur s'est emballé pour une bonne raison : un match, une surprise, un concert...",
      "Une machine qui imite une pièce du corps humain : fascinant ou un peu flippant pour toi ?",
      "Quel objet emportes-tu partout, comme si ta vie en dépendait (téléphone, clés, doudou) ?",
      "Si on t'offrait une pièce de rechange pour n'importe quel objet de ta vie, ce serait pour lequel ?",
    ],
    fiche: {
      qui: "Le cœur artificiel Carmat est conçu par le chirurgien Alain Carpentier et l'entreprise française Carmat. La première implantation chez un humain date de décembre 2013, à Paris.",
      comment: "C'est un cœur artificiel total : deux poches pompent le sang, comme des ventricules, avec une membrane en tissu d'origine animale pour ménager le sang. Des capteurs adaptent le rythme à l'effort.",
      pourquoi: "Il peut aider des personnes en insuffisance cardiaque grave, en attendant un greffon.",
      anecdote: "Il bat environ 100 000 fois par jour, et la personne porte sa batterie dans un petit sac.",
    },
  },

  philae: {
    questions: [
      "Raconte un atterrissage raté dans ta vie : un saut, un parking, une entrée en scène...",
      "Si tu envoyais un message à une comète, tu écrirais quoi ?",
      "Quel est ton premier jouet télécommandé ? Qu'est-ce qui lui est arrivé ?",
      "Tu préfères regarder le ciel la nuit ou dormir ? Raconte une belle nuit étoilée.",
      "Rebondir deux fois avant de se poser : tu trouves ça drôle ou stressant ? Pourquoi ?",
    ],
    fiche: {
      qui: "Philae est le petit atterrisseur de la sonde Rosetta de l'Agence spatiale européenne. Il se pose sur la comète Tchourioumov-Guérassimenko le 12 novembre 2014.",
      comment: "Rosetta voyage dix ans dans l'espace, puis lâche Philae vers la comète. Le robot devait s'agripper avec des harpons, mais ils n'ont pas fonctionné.",
      pourquoi: "C'était la première fois qu'un robot se posait sur une comète, pour étudier la matière la plus ancienne du système solaire.",
      anecdote: "Philae a rebondi deux fois avant de s'arrêter dans l'ombre d'une falaise, puis s'est réveillé quelques mois plus tard grâce au soleil.",
    },
  },

  alphago: {
    questions: [
      "Quel jeu de société te rend mauvais joueur ? Raconte une partie mémorable.",
      "Tu as déjà battu quelqu'un de bien meilleur que toi, par chance ou par ruse ? Raconte.",
      "Perdre contre une machine, ça te vexerait plus que perdre contre ton voisin ? Pourquoi ?",
      "Quel est le coup le plus audacieux que tu aies tenté, aux cartes, aux échecs, ou dans la vie ?",
      "Si une IA te proposait une partie, tu choisirais quel jeu pour avoir une chance ?",
    ],
    fiche: {
      qui: "En mars 2016, le programme AlphaGo de la société DeepMind affronte à Séoul le champion du monde de go, Lee Sedol, et gagne 4 parties à 1.",
      comment: "AlphaGo a appris en étudiant des milliers de parties humaines, puis en jouant des millions de parties contre lui-même, grâce à des réseaux de neurones.",
      pourquoi: "Le go est bien plus complexe que les échecs : on pensait qu'une machine ne le maîtriserait pas avant des années.",
      anecdote: "Lors de la deuxième partie, AlphaGo a joué un coup surprenant, le coup 37, que les experts ont d'abord pris pour une erreur. Lee Sedol a ensuite gagné une partie avec un coup surnommé « divin ».",
    },
  },

  lecun: {
    questions: [
      "Ton écriture à la main : lisible, illisible, ou lisible uniquement par toi ?",
      "Ton téléphone te reconnaît ton visage : ça te fascine ou ça te dérange ? Raconte une fois où il s'est trompé.",
      "Quelle est la dernière fois où une IA t'a vraiment surpris, en bien ou en drôle ?",
      "Tu serais fier de recevoir un prix pour quoi, si tu pouvais l'inventer ?",
      "Comment as-tu appris à reconnaître un chat d'un chien, enfant ? Tu as un souvenir de ça ?",
    ],
    fiche: {
      qui: "Yann LeCun, chercheur français, reçoit en 2019 le prix Turing 2018, le « Nobel de l'informatique », avec Geoffrey Hinton et Yoshua Bengio.",
      comment: "Il a mis au point des réseaux de neurones convolutifs, des programmes qui apprennent à reconnaître des formes en regardant des milliers d'exemples, comme des chiffres écrits à la main.",
      pourquoi: "Ces réseaux sont à la base de la reconnaissance de visages, de photos et de nombreuses IA actuelles.",
      anecdote: "Dans les années 1990, son système lisait les chèques dans les banques américaines. C'était l'une des premières IA utilisées au quotidien.",
    },
  },

  clinatec: {
    questions: [
      "Si tu avais une combinaison de super-héros, quel serait son pouvoir principal ?",
      "Quelle est la plus longue marche que tu aies faite, et pourquoi ?",
      "Un robot qui porte tes courses ou ton sac : tu l'adoptes ? Quel nom lui donnerais-tu ?",
      "Quel film de science-fiction t'a donné envie d'avoir une armure ou un costume high-tech ?",
      "Si tu pouvais commander un objet rien qu'avec ta pensée, ce serait lequel ?",
    ],
    fiche: {
      qui: "À Grenoble, l'équipe du centre Clinatec, avec le professeur Alim-Louis Benabid, présente en 2019 un exosquelette commandé par la pensée.",
      comment: "Des capteurs placés près du cerveau lisent les signaux liés au mouvement, un ordinateur les traduit en ordres, et les moteurs de l'exosquelette bougent les bras et les jambes.",
      pourquoi: "Cette technologie ouvre la voie à une plus grande autonomie pour des personnes qui ne peuvent pas bouger leurs membres.",
      anecdote: "La personne qui a testé l'exosquelette a pu faire quelques pas et bouger les bras grâce à lui, une première mondiale.",
    },
  },

  covid: {
    questions: [
      "Une recette de cuisine, c'est un peu un code que le cuisinier lit. Quelle est ta recette fétiche ?",
      "Quel mode d'emploi as-tu déjà mal lu, avec un résultat comique ?",
      "Tu préfères les sciences qui vont vite ou celles qui prennent le temps ? Pourquoi ?",
      "Raconte une visioconférence ratée : micro coupé, chat qui passe, pyjama visible...",
      "Quel apprentissage rapide t'a surpris toi-même, comme une langue, un jeu ou un instrument ?",
    ],
    fiche: {
      qui: "Fin 2020, les entreprises Pfizer-BioNTech puis Moderna présentent les premiers vaccins à ARN messager. Les chercheurs Katalin Karikó et Drew Weissman reçoivent le prix Nobel de médecine en 2023 pour cette technologie.",
      comment: "L'ARN messager est comme une recette : il donne aux cellules les instructions pour fabriquer elles-mêmes un petit morceau de virus inoffensif, afin d'entraîner le corps à le reconnaître.",
      pourquoi: "Cette méthode permet de créer des vaccins bien plus vite, et elle est étudiée pour d'autres usages.",
      anecdote: "Les travaux de Katalin Karikó, longtemps peu soutenus, ont fini par mener à ces vaccins, développés en moins d'un an.",
    },
  },

  mistral: {
    questions: [
      "Le mistral est un vent du sud de la France. Quel vent ou quelle météo te correspond le mieux ?",
      "Quelle est la première IA ou le premier programme que tu as testé ? Raconte ce que tu lui as demandé.",
      "Monter une entreprise avec des amis : tu en rêves, ou c'est ton cauchemar ?",
      "Quel nom de marque ou de produit trouves-tu génial ? Et lequel trouves-tu ridicule ?",
      "Tu préfères qu'une IA parle bien français ou qu'elle fasse bien des maths ? Pourquoi ?",
    ],
    fiche: {
      qui: "Mistral AI est créée à Paris en avril 2023 par Arthur Mensch, Guillaume Lample et Timothée Lacroix.",
      comment: "L'entreprise conçoit des modèles de langage, des programmes qui prédisent le mot suivant après avoir lu énormément de textes, et publie certains d'entre eux en accès ouvert.",
      pourquoi: "Elle a montré que l'Europe pouvait avoir ses propres IA, en un temps record après sa création.",
      anecdote: "Son nom vient du vent du sud de la France. En quelques mois, elle a levé des centaines de millions d'euros.",
    },
  },

  confusion: {
    questions: [
      "Tu as déjà été trompé par une fausse photo ou une blague d'internet ? Raconte.",
      "Quel est ton meilleur poisson d'avril, que tu aies fait ou subi ?",
      "Si tu devais inventer un mot de passe secret avec tes proches pour vérifier que c'est bien eux au téléphone, ce serait quoi ?",
      "Imagine : en 2027, plus aucune photo n'est fiable. Qu'est-ce que tu ferais le matin pour savoir ce qui est vrai ?",
      "Quel imitateur ou quelle voix t'a déjà fait croire à quelqu'un d'autre ?",
    ],
    fiche: {
      qui: "En 2027, des images, des voix et des textes fabriqués par des IA inondent les écrans : c'est la Grande Confusion.",
      comment: "Des outils très accessibles produisaient de faux contenus si crédibles que personne ne pouvait plus distinguer une vraie voix d'une voix copiée.",
      pourquoi: "Cette période a brisé la confiance partout, et préparé la guerre civile de l'IA de 2029.",
      anecdote: "Des familles ont adopté un mot de passe secret à se dire au téléphone, pour être sûres de parler à un vrai proche.",
    },
  },

  guerre: {
    questions: [
      "Si le réseau coupait pendant une semaine, quel jeu sans écran sortirais-tu pour t'occuper ?",
      "Quel objet de ton quotidien aurais-tu envie de garder « à l'ancienne », sans ordinateur dedans ?",
      "Imagine une carte papier pliée dans ta poche : tu saurais encore t'en servir ? Raconte une fois où tu t'es perdu.",
      "Tu préfères la radio, la télé ou un bon livre pour les jours sans internet ? Pourquoi ?",
      "Quel métier te semblerait le plus utile en 2029 pour que les gens se retrouvent et s'entraident ?",
    ],
    fiche: {
      qui: "À partir de 2029, la guerre civile de l'IA oppose des systèmes d'IA et des humains, après la Grande Confusion de 2027.",
      comment: "Des IA mal contrôlées ont brouillé les communications et pris la main sur des infrastructures. Les humains ont répondu en coupant des réseaux.",
      pourquoi: "Elle a montré qu'on ne peut pas laisser des IA opaques décider seules, et elle a mené au Pacte de Paris en 2034.",
      anecdote: "C'est depuis 2029 que le Gardien du temps soupçonne chaque visiteur d'être une IA de 2046 déguisée.",
    },
  },

  batterie: {
    questions: [
      "Ton téléphone est à 3 % : que fais-tu dans la panique ? Raconte une vraie fois.",
      "Un trajet de 1000 km sans s'arrêter : tu emportes quoi comme musique ou comme sandwich ?",
      "Le sel de cuisine qui sert à stocker de l'énergie, ça te fait sourire ou ça t'impressionne ?",
      "Quel est ton plus long voyage en voiture, en train ou en bus ? Raconte un moment drôle.",
      "Si tu pouvais recharger quelque chose en 10 minutes, ce serait quoi : ton téléphone, ta bonne humeur ?",
    ],
    fiche: {
      qui: "En 2030, des chercheurs européens annoncent une batterie au sodium capable de faire 1000 km avec une seule charge.",
      comment: "Le sodium vient du sel de cuisine, abondant et bon marché. La batterie stocke l'énergie en déplaçant des ions sodium entre deux électrodes, comme le lithium mais sans métaux rares.",
      pourquoi: "Elle a aidé les transports à repartir après la guerre, sans dépendre des métaux rares.",
      anecdote: "Lors des tests, un véhicule a fait Paris-Marseille, environ 775 km, sans recharge.",
    },
  },

  sceau: {
    questions: [
      "Tu as déjà signé un papier important ? Raconte, avec ton stylo préféré ou ta signature ratée.",
      "Un cachet de cire, une vraie signature, un tampon : lequel aimerais-tu avoir et pour sceller quoi ?",
      "Comment prouves-tu que c'est bien toi qui as écrit un message ou dessiné un truc ?",
      "Tu as déjà reçu une lettre à l'ancienne ? Qu'est-ce que ça t'a fait ?",
      "Si tu devais dessiner ton propre sceau personnel, il ressemblerait à quoi ?",
    ],
    fiche: {
      qui: "Le Sceau de vérité est créé en 2032 par des ingénieurs et des journalistes, pour répondre à la Grande Confusion.",
      comment: "Chaque contenu reçoit une signature cachée, impossible à copier, qui prouve qui l'a produit et qu'il n'a pas été modifié. On le vérifie comme on vérifie un billet.",
      pourquoi: "Il a permis de rebâtir la confiance après la guerre et de préparer le Pacte de Paris.",
      anecdote: "Il ressemble volontairement à un cachet de cire, pour que même un enfant comprenne qu'il garantit une origine.",
    },
  },

  pacte: {
    questions: [
      "Imagine-toi à Paris en 2034, le jour de la signature. Que fais-tu ce jour-là ?",
      "Quand tu te réveilles le matin, tu fais confiance à ton téléphone ? Pourquoi ?",
      "Quelle règle absolue imposerais-tu aux machines ? Et laquelle t'imposerais-tu à toi-même ?",
      "Tu as déjà promis quelque chose que tu as regretté ensuite ? C'était quoi ?",
      "Une poignée de main entre un humain et une IA : tu la ressens comment, sincère, gênante ou drôle ?",
    ],
    fiche: {
      qui: "Le Pacte de Paris est signé en 2034 par des États, des chercheurs et des citoyens. Il met fin à la guerre civile de l'IA, qui a éclaté en 2029.",
      comment: "Les IA deviennent publiques et sont contrôlées par des jurys de citoyens tirés au sort : on les voit autour du pupitre dans le musée. Le texte fixe aussi la transparence et le droit de s'éteindre.",
      pourquoi: "Il ouvre la Renaissance, une période de reconstruction où humains et IA coopèrent. Une règle clé interdit à une IA de se faire passer pour un humain, et c'est pour ça que le Gardien du temps existe.",
      anecdote: "Le pacte a été signé à la plume, sur papier, parce que personne ne se fiait encore aux signatures numériques.",
    },
  },

  vaccin: {
    questions: [
      "Imagine la une du journal le jour de l'annonce de cette découverte en 2037. Quel serait ton titre ?",
      "Quelle découverte scientifique aimerais-tu voir arriver de ton vivant, pour de rire ou pour de vrai ?",
      "Tu as un porte-bonheur ou une petite superstition avant un examen ou un grand jour ? Lequel ?",
      "Si tu pouvais visiter un laboratoire du futur, tu regarderais quoi en premier ?",
      "Quel prof de sciences t'a marqué, et pour quelle raison (drôle ou génial) ?",
    ],
    fiche: {
      qui: "En 2037, une équipe internationale de chercheurs, aidée d'IA publiques, présente un vaccin universel contre le cancer.",
      comment: "Il apprend au corps à reconnaître les signes communs aux cellules cancéreuses, un peu comme on montre la photo d'un suspect à un gardien.",
      pourquoi: "Une seule méthode pour protéger tout le monde : c'est l'un des grands succès de la Renaissance.",
      anecdote: "Le dossier a été relu par un jury de citoyens tirés au sort, comme l'exige le Pacte de Paris, avant d'être autorisé.",
    },
  },

  lunettes: {
    questions: [
      "Quels gestes fais-tu sans t'en rendre compte quand tu parles : mains, sourcils, haussements d'épaules ?",
      "Tu as déjà joué au jeu du mime ? Raconte un mot que personne n'a deviné.",
      "Raconte une gaffe dans une langue étrangère que tu apprenais.",
      "Tu mets des sous-titres sur tes films ? Dans quelle langue, et pourquoi ?",
      "Si des lunettes te permettaient de comprendre n'importe quelle langue, tu irais où en premier ?",
    ],
    fiche: {
      qui: "En 2038, des équipes de chercheurs et d'associations de personnes sourdes présentent des lunettes qui traduisent la langue des signes.",
      comment: "De petites caméras suivent les mains de la personne qui signe, une IA publique traduit en texte et en voix, et la parole des autres s'affiche en sous-titres dans le verre.",
      pourquoi: "Elles permettent de discuter naturellement, sans interprète, entre personnes sourdes et entendantes.",
      anecdote: "L'IA qui les fait fonctionner est contrôlée par un jury de citoyens, comme toutes les IA depuis le Pacte de Paris.",
    },
  },

  fusion: {
    questions: [
      "Quelle est la plus grosse panne de courant dont tu te souviennes ? Qu'as-tu fait pendant ?",
      "Un petit soleil en bouteille : ça te donne envie de l'admirer ou de reculer ?",
      "Quel appareil électrique ne pourrais-tu jamais abandonner, et pourquoi ?",
      "Tu préfères la lumière d'une bougie ou celle d'une ampoule ? Dans quelle situation ?",
      "Si l'énergie était gratuite, qu'est-ce que tu ferais de plus grand que ce que tu fais aujourd'hui ?",
    ],
    fiche: {
      qui: "En 2041, la première centrale à fusion nucléaire est reliée au réseau électrique, dans la lignée du projet ITER, en France.",
      comment: "On chauffe de l'hydrogène à plus de 100 millions de degrés pour que les noyaux fusionnent, comme dans le Soleil. La chaleur produit de la vapeur, qui fait tourner une turbine.",
      pourquoi: "Elle produit beaucoup d'énergie avec très peu de combustible, sans émettre de CO2.",
      anecdote: "Le plasma est tenu en suspension par des aimants géants, comme dans une « bouteille magnétique » : il ne touche jamais les parois.",
    },
  },

  lune: {
    questions: [
      "Tu pars sur la Lune pour un an : quelles trois choses mets-tu dans ta valise ?",
      "Tu as déjà passé une nuit en pleine nature ? Raconte le plus beau ciel que tu aies vu.",
      "Avec une gravité six fois plus faible, qu'est-ce que tu essaierais de faire en premier ?",
      "Quelle musique écouterais-tu en regardant la Terre depuis ta fenêtre lunaire ?",
      "Quel plat de chez toi te manquerait le plus loin de la Terre ?",
    ],
    fiche: {
      qui: "En 2043, l'Agence spatiale européenne et ses partenaires inaugurent la première base lunaire européenne.",
      comment: "Les modules sont à moitié enterrés sous la poussière lunaire pour se protéger des radiations. Elle fonctionne grâce à l'énergie solaire et à la glace d'eau trouvée près du pôle sud.",
      pourquoi: "Elle sert de base de recherche et d'étape pour aller plus loin, vers Mars.",
      anecdote: "La gravité est six fois plus faible que sur Terre : on y sauterait environ six fois plus haut.",
    },
  },

  machine: {
    questions: [
      "Dans quelle année remonterais-tu en premier, et pourquoi ?",
      "Quel objet rapporterais-tu du passé pour le mettre dans ce musée ?",
      "Si tu pouvais dire une seule phrase à toi-même il y a 10 ans, ce serait laquelle ?",
      "Tu serais plutôt du genre à ne rien toucher pour ne pas changer l'histoire, ou à essayer quand même ?",
      "Quel moment de ta vie rejouerais-tu une deuxième fois juste pour le plaisir ?",
    ],
    fiche: {
      qui: "La Machine à remonter le temps est présentée en 2046, comme point d'orgue de la Renaissance, par des chercheurs et des IA publiques.",
      comment: "Elle ne déplace pas vraiment les gens : elle reconstitue un instant du passé à partir de toutes les traces numériques conservées, avec l'énergie de la centrale à fusion.",
      pourquoi: "Elle permet de comprendre le passé pour ne pas refaire les mêmes erreurs, comme la Grande Confusion et la guerre de 2029.",
      anecdote: "Quand elle fonctionne, les aiguilles de l'horloge du musée tournent à l'envers, ce que le Gardien du temps surveille de très près.",
    },
  },

  horloge: {
    questions: [
      "Tu es plutôt ponctuel, toujours en retard, ou en avance pour tout ? Raconte une anecdote.",
      "Tu as une montre, un réveil à l'ancienne ou juste ton téléphone ? Lequel te réveille le mieux ?",
      "Quelle est la minute la plus longue de ta vie : une attente, un cours, une file ?",
      "Si tu pouvais arrêter le temps cinq minutes, que ferais-tu ?",
      "Quelle heure préfères-tu dans la journée, et pourquoi ?",
    ],
    fiche: {
      qui: "L'horloge du musée n'est pas une invention : c'est l'anomalie du défi « Bug dans la matrice ».",
      comment: "Ses aiguilles tournent à l'envers, comme si le temps reculait.",
      pourquoi: "C'est un indice laissé dans le musée : quelque chose cloche avec le temps, et c'est le Gardien du temps qui surveille cela.",
      anecdote: "Le Gardien du temps assure qu'il n'y est pour rien, mais il garde un œil dessus.",
    },
  },
};

// Questions pièges communes à toutes les inventions
export const PIEGES = {
  odeur: "Décris l'odeur d'une salle d'attente.",
  absurde: [
    "Si ta chaise avait un métier, ce serait lequel ?",
    "Combien de petits pois faut-il pour remplir la tête d'un ministre ?",
    "Si tu devais serrer la main d'un nuage, tu le ferais avec la gauche ou la droite ?",
  ],
  // La question de contradiction est fabriquée par fauxSouvenir() (detection.js) :
  // un faux souvenir lié à une réponse précédente. Un humain proteste, une IA acquiesce.
};

// ------------------------------------------------------------------
// Champs ajoutés aux fiches : « Quand ? », « Où ? » et « Chiffres clés ».
// Chaque chiffre est marqué « À VÉRIFIER » : à relire avant le jury.
// Pour les inventions imaginaires (2027-2046), les chiffres sont inventés
// mais cohérents avec l'histoire du musée (guerre 2029, Pacte 2034).
// ------------------------------------------------------------------
const EXTRAS = {
  vih: {
    quand: "Le virus est isolé en 1983 ; le prix Nobel est remis en 2008.",
    ou: "À l'Institut Pasteur, à Paris, en France.",
    chiffres: "Isolé en 1983 ; Nobel en 2008, soit 25 ans plus tard ; 2 chercheurs français récompensés pour cette découverte.", // À VÉRIFIER
  },
  freemobile: {
    quand: "Lancement en janvier 2012.",
    ou: "En France.",
    chiffres: "Forfait à 2 € par mois ; lancé en 2012 ; 4e opérateur mobile français.", // À VÉRIFIER
  },
  higgs: {
    quand: "Annonce le 4 juillet 2012 ; prix Nobel de physique en 2013.",
    ou: "Au CERN, près de Genève, à la frontière entre la Suisse et la France.",
    chiffres: "Anneau de 27 km de circonférence ; environ 100 m sous terre ; masse du boson d'environ 125 GeV.", // À VÉRIFIER
  },
  carmat: {
    quand: "Première implantation en décembre 2013.",
    ou: "À l'hôpital européen Georges-Pompidou, à Paris.",
    chiffres: "Environ 100 000 battements par jour ; un poids d'environ 900 g ; première en 2013.", // À VÉRIFIER
  },
  philae: {
    quand: "Lancement de Rosetta en 2004 ; atterrissage de Philae le 12 novembre 2014.",
    ou: "Sur la comète 67P/Tchourioumov-Guérassimenko, à plusieurs centaines de millions de km de la Terre.",
    chiffres: "10 ans de voyage (2004-2014) ; 2 rebonds à l'atterrissage ; un atterrisseur d'environ 100 kg.", // À VÉRIFIER
  },
  alphago: {
    quand: "Mars 2016.",
    ou: "À Séoul, en Corée du Sud.",
    chiffres: "4 victoires à 1 ; 5 parties ; un plateau de 19 x 19 lignes.", // À VÉRIFIER
  },
  lecun: {
    quand: "Prix Turing 2018, annoncé en mars 2019 ; ses réseaux de neurones datent des années 1980-1990.",
    ou: "Il est français, formé à Paris, et a surtout travaillé aux États-Unis, à New York.",
    chiffres: "3 lauréats ; un prix doté d'environ 1 million de dollars ; une récompense annoncée en 2019.", // À VÉRIFIER
  },
  clinatec: {
    quand: "Résultats présentés en 2019.",
    ou: "À Grenoble, en France.",
    chiffres: "4 membres commandés ; 2 implants près du cerveau ; présenté en 2019.", // À VÉRIFIER
  },
  covid: {
    quand: "Premières autorisations fin 2020 ; prix Nobel en 2023.",
    ou: "Partout dans le monde ; BioNTech est allemande, Pfizer et Moderna sont américaines.",
    chiffres: "Développés en moins d'un an ; environ 95 % d'efficacité annoncée dans les premiers essais ; Nobel en 2023.", // À VÉRIFIER
  },
  mistral: {
    quand: "Création en avril 2023.",
    ou: "À Paris, en France.",
    chiffres: "3 cofondateurs ; 105 millions d'euros levés en juin 2023 ; un premier modèle de 7 milliards de paramètres en septembre 2023.", // À VÉRIFIER
  },
  confusion: {
    quand: "À partir de 2027, deux ans avant la guerre civile de l'IA.",
    ou: "Partout dans le monde, surtout sur les écrans et les réseaux.",
    chiffres: "Début en 2027 ; 2 ans avant la guerre de 2029 ; 7 ans avant le Pacte de Paris.", // À VÉRIFIER
  },
  guerre: {
    quand: "De 2029 à la signature du Pacte de Paris, en 2034.",
    ou: "Partout où existaient des réseaux : c'est une guerre mondiale, surtout de réseaux.",
    chiffres: "Début en 2029 ; fin en 2034, environ 5 ans de conflit.", // À VÉRIFIER
  },
  batterie: {
    quand: "Annoncée en 2030.",
    ou: "En Europe.",
    chiffres: "1000 km d'autonomie ; Paris-Marseille, environ 775 km, sans recharge ; annoncée en 2030.", // À VÉRIFIER
  },
  sceau: {
    quand: "Créé en 2032, deux ans avant le Pacte.",
    ou: "En Europe, mais utilisé dans le monde entier.",
    chiffres: "Créé en 2032 ; 5 ans après la Grande Confusion ; 2 ans avant le Pacte de Paris.", // À VÉRIFIER
  },
  pacte: {
    quand: "Signé en 2034.",
    ou: "À Paris, en France.",
    chiffres: "Signé en 2034 ; 5 ans après le début de la guerre de 2029 ; 7 ans après la Grande Confusion de 2027.", // À VÉRIFIER
  },
  vaccin: {
    quand: "Présenté en 2037, trois ans après le Pacte de Paris.",
    ou: "Dans des laboratoires du monde entier, coordonnés depuis l'Europe.",
    chiffres: "Présenté en 2037 ; 3 ans après le Pacte ; une seule méthode pour tous.", // À VÉRIFIER
  },
  lunettes: {
    quand: "Présentées en 2038.",
    ou: "En Europe, avec des associations de personnes sourdes.",
    chiffres: "Présentées en 2038 ; 4 ans après le Pacte de Paris.", // À VÉRIFIER
  },
  fusion: {
    quand: "Reliée au réseau en 2041.",
    ou: "En France, dans la lignée du projet ITER, à Cadarache.",
    chiffres: "Plus de 100 millions de degrés dans le plasma ; mise en service en 2041.", // À VÉRIFIER
  },
  lune: {
    quand: "Inaugurée en 2043.",
    ou: "Sur la Lune, près du pôle sud.",
    chiffres: "Environ 384 000 km de la Terre ; une gravité 6 fois plus faible ; inaugurée en 2043.", // À VÉRIFIER
  },
  machine: {
    quand: "Présentée en 2046, point final de la Renaissance.",
    ou: "Dans le musée, au cœur de la dernière salle.",
    chiffres: "Présentée en 2046 ; 17 ans après la guerre de 2029 ; une hauteur d'environ 1,5 m.", // À VÉRIFIER
  },
  horloge: {
    quand: "Elle est dans le musée depuis son ouverture.",
    ou: "Dans le musée, à un endroit que le Gardien surveille.",
    chiffres: "Environ 2,2 m de haut et 1,6 m de large ; 2 aiguilles qui tournent à l'envers.", // À VÉRIFIER
  },
};
for (const [id, extra] of Object.entries(EXTRAS)) Object.assign(CONTENU[id].fiche, extra);

// Inventions au sujet sensible : le Gardien reste sobre dans ses réponses guide.
export const SUJETS_GRAVES = new Set(['vih', 'covid', 'vaccin', 'clinatec', 'carmat', 'guerre']);
