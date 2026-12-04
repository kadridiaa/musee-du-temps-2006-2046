// Liste des inventions affichées dans la galerie de test.
//
// Pour ajouter une invention :
//   1. créer le fichier inventions/<id>.js (voir README.md)
//   2. ajouter une ligne ici, dans l'ordre chronologique
//
// Exemple :
//   { id: 'carmat', fichier: './carmat.js', fonction: 'creerCarmat',
//     nom: 'Cœur artificiel Carmat', annee: 2013 },
//
// Facultatif : hauteurMax et largeurMax (en mètres) pour un objet autorisé à dépasser 1 m
// de haut, ou de large et de profondeur.

export const INVENTIONS = [
  { id: 'vih', fichier: './vih.js', fonction: 'creerVih',
    nom: 'Prix Nobel : découverte du VIH', annee: 2008 },
  { id: 'freemobile', fichier: './freemobile.js', fonction: 'creerFreeMobile',
    nom: 'Free Mobile : le forfait à 2 €', annee: 2012 },
  { id: 'higgs', fichier: './higgs.js', fonction: 'creerHiggs',
    nom: 'Découverte du boson de Higgs au CERN', annee: 2012 },
  { id: 'carmat', fichier: './carmat.js', fonction: 'creerCarmat',
    nom: 'Cœur artificiel Carmat', annee: 2013 },
  { id: 'philae', fichier: './philae.js', fonction: 'creerPhilae',
    nom: 'Philae se pose sur une comète', annee: 2014 },
  { id: 'alphago', fichier: './alphago.js', fonction: 'creerAlphago',
    nom: 'AlphaGo bat le champion du monde de go', annee: 2016 },
  { id: 'lecun', fichier: './lecun.js', fonction: 'creerLecun',
    nom: 'Yann LeCun, prix Turing', annee: 2019 },
  { id: 'clinatec', fichier: './clinatec.js', fonction: 'creerClinatec',
    nom: 'Exosquelette Clinatec', annee: 2019 },
  { id: 'covid', fichier: './covid.js', fonction: 'creerCovid',
    nom: 'Vaccins à ARN contre le Covid-19', annee: 2020 },
  { id: 'mistral', fichier: './mistral.js', fonction: 'creerMistral',
    nom: 'Création de Mistral AI', annee: 2023 },
  { id: 'confusion', fichier: './confusion.js', fonction: 'creerConfusion',
    nom: 'La Grande Confusion', annee: 2027 },
  { id: 'guerre', fichier: './guerre.js', fonction: 'creerGuerre',
    nom: "La guerre civile de l'IA", annee: 2029 },
  { id: 'batterie', fichier: './batterie.js', fonction: 'creerBatterie',
    nom: 'Batterie au sodium 1000 km', annee: 2030 },
  { id: 'sceau', fichier: './sceau.js', fonction: 'creerSceau',
    nom: 'Le Sceau de vérité', annee: 2032 },
  { id: 'pacte', fichier: './pacte.js', fonction: 'creerPacte',
    nom: 'Le Pacte de Paris', annee: 2034 },
  { id: 'vaccin', fichier: './vaccin.js', fonction: 'creerVaccin',
    nom: 'Vaccin universel contre le cancer', annee: 2037 },
  { id: 'lunettes', fichier: './lunettes.js', fonction: 'creerLunettes',
    nom: 'Lunettes langue des signes', annee: 2038 },
  { id: 'fusion', fichier: './fusion.js', fonction: 'creerFusion',
    nom: 'Première centrale à fusion reliée au réseau', annee: 2041 },
  { id: 'lune', fichier: './lune.js', fonction: 'creerLune',
    nom: 'Première base lunaire européenne', annee: 2043 },
  { id: 'machine', fichier: './machine.js', fonction: 'creerMachine',
    nom: 'La Machine à remonter le temps', annee: 2046, hauteurMax: 1.5 },
  // Pas une invention : l'anomalie du défi "Bug dans la matrice" (aiguilles à l'envers)
  { id: 'horloge', fichier: './horloge.js', fonction: 'creerHorloge',
    nom: "L'horloge du musée", hauteurMax: 2.2, largeurMax: 1.6 },
];
