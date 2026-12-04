// Les 20 souvenirs du musée (5 par salle).
// - reel : true = 2006-2025 (fait réel), false = 2026-2046 (imaginé).
// - fichier : image attendue dans public/assets/souvenirs/ ; si elle n'existe pas,
//   une carte est générée en canvas (voir IMAGES_A_FOURNIR.md).
// - commons : fichier Wikimedia Commons d'origine (téléchargé par scripts/fetch-souvenirs.mjs).
// - credit : auteur, licence et lien de l'image (rempli d'après l'API Commons).
// - icone : pictogramme des cartes générées.

export const SOUVENIRS = [
  // ── Salle 1 · L'Éveil (2006-2015) · réel ──
  {
    id: '2008', annee: 2008, salle: 1, reel: true, icone: '🔬',
    titre: 'Nobel de médecine : Barré-Sinoussi & Montagnier (VIH)',
    fichier: '2008.webp',
    commons: 'File:HIV-budding-Color cropped.jpg',
    credit: { auteur: 'C. Goldsmith, P. Feorino, E. L. Palmer, W. R. McManus (CDC)', licence: 'Domaine public', lien: 'https://commons.wikimedia.org/wiki/File:HIV-budding-Color_cropped.jpg' },
  },
  {
    id: '2010', annee: 2010, salle: 1, reel: true, icone: '🩺',
    titre: 'Première greffe totale du visage (Pr Lantieri)',
    fichier: '2010.webp',
    commons: 'File:Lantieri.jpg',
    credit: { auteur: 'Plastitoc', licence: 'CC BY-SA 4.0', lien: 'https://commons.wikimedia.org/wiki/File:Lantieri.jpg' },
  },
  {
    id: '2012', annee: 2012, salle: 1, reel: true, icone: '📱',
    titre: 'Lancement de Free Mobile',
    fichier: '2012.webp', commons: null, credit: null, // photos libres trouvées : toutes avec le logo
  },
  {
    id: '2013', annee: 2013, salle: 1, reel: true, icone: '🫀',
    titre: 'Premier cœur artificiel Carmat',
    fichier: '2013.webp',
    commons: "File:Coeur artificiel, Carmat - Grande Exposition du Fabriqué en France, Palais de l'Élysée, 19 janvier 2020 (cropped).jpg",
    credit: { auteur: 'Arthur Crbz', licence: 'CC BY-SA 4.0', lien: "https://commons.wikimedia.org/wiki/File:Coeur_artificiel,_Carmat_-_Grande_Exposition_du_Fabriqu%C3%A9_en_France,_Palais_de_l%27%C3%89lys%C3%A9e,_19_janvier_2020_(cropped).jpg" },
  },
  {
    id: '2014', annee: 2014, salle: 1, reel: true, icone: '☄️',
    titre: 'Philae se pose sur la comète 67P (Rosetta)',
    fichier: '2014.webp',
    commons: 'File:Philae over a comet (crop).jpg',
    credit: { auteur: 'DLR', licence: 'CC BY 3.0 DE', lien: 'https://commons.wikimedia.org/wiki/File:Philae_over_a_comet_(crop).jpg' },
  },

  // ── Salle 2 · L'Ère de l'IA (2016-2025) · réel ──
  {
    id: '2019-lecun', annee: 2019, salle: 2, reel: true, icone: '🧠',
    titre: 'Yann LeCun reçoit le prix Turing',
    fichier: '2019-lecun.webp',
    commons: 'File:Yann LeCun - 2018 (cropped).jpg',
    credit: { auteur: 'Jérémy Barande', licence: 'CC BY-SA 2.0', lien: 'https://commons.wikimedia.org/wiki/File:Yann_LeCun_-_2018_(cropped).jpg' },
  },
  {
    id: '2019-clinatec', annee: 2019, salle: 2, reel: true, icone: '🦾',
    titre: 'Clinatec : un tétraplégique marche avec un exosquelette piloté par la pensée',
    fichier: '2019-clinatec.webp', commons: null, credit: null, // rien de libre trouvé sur Commons
  },
  {
    id: '2020', annee: 2020, salle: 2, reel: true, icone: '🧬',
    titre: 'Nobel de chimie : Charpentier & Doudna (CRISPR)',
    fichier: '2020.webp',
    commons: 'File:Emmanuelle Charpentier and Jennifer Doudna.jpg',
    credit: { auteur: 'Bianca Fioretti (Hallbauer & Fioretti) ; Duncan.Hull et The Royal Society', licence: 'CC BY-SA 4.0', lien: 'https://commons.wikimedia.org/wiki/File:Emmanuelle_Charpentier_and_Jennifer_Doudna.jpg' },
  },
  {
    id: '2023', annee: 2023, salle: 2, reel: true, icone: '🌬️',
    titre: 'Création de Mistral AI',
    fichier: '2023.webp', commons: null, credit: null, // marque : pas de logo
  },
  {
    id: '2025', annee: 2025, salle: 2, reel: true, icone: '🏛️',
    titre: "Sommet pour l'action sur l'IA à Paris",
    fichier: '2025.webp',
    commons: 'File:Jean-Noël Barrot, Ursula von der Leyen & Clara Chappaz - AI Action Summit, 2025.jpg',
    credit: { auteur: 'Dati Bendo / European Union, 2025 / EC - Audiovisual Service', licence: 'CC BY 4.0', lien: 'https://commons.wikimedia.org/wiki/File:Jean-No%C3%ABl_Barrot,_Ursula_von_der_Leyen_%26_Clara_Chappaz_-_AI_Action_Summit,_2025.jpg' },
  },

  // ── Salle 3 · La Fracture (2026-2035) · imaginé ──
  { id: '2027', annee: 2027, salle: 3, reel: false, icone: '🌀', titre: 'La Grande Confusion : les IA inondent le monde de faux contenus', fichier: '2027.webp' },
  { id: '2029', annee: 2029, salle: 3, reel: false, icone: '⚡', titre: "La guerre civile de l'IA éclate", fichier: '2029.webp' },
  { id: '2030', annee: 2030, salle: 3, reel: false, icone: '🔋', titre: 'Batterie au sodium : 1 000 km, rechargée en 5 min', fichier: '2030.webp' },
  { id: '2032', annee: 2032, salle: 3, reel: false, icone: '🔏', titre: 'Le Sceau de vérité : chaque image porte sa preuve', fichier: '2032.webp' },
  { id: '2034', annee: 2034, salle: 3, reel: false, icone: '🕊️', titre: 'Le Pacte de Paris met fin à la guerre', fichier: '2034.webp' },

  // ── Salle 4 · La Renaissance (2036-2046) · imaginé ──
  { id: '2037', annee: 2037, salle: 4, reel: false, icone: '💉', titre: 'Vaccin universel contre la plupart des cancers', fichier: '2037.webp' },
  { id: '2038', annee: 2038, salle: 4, reel: false, icone: '👓', titre: 'Lunettes qui traduisent la langue des signes en direct', fichier: '2038.webp' },
  { id: '2041', annee: 2041, salle: 4, reel: false, icone: '⚛️', titre: 'Première centrale à fusion française', fichier: '2041.webp' },
  { id: '2043', annee: 2043, salle: 4, reel: false, icone: '🌕', titre: 'Une astronaute française dans la première base lunaire européenne', fichier: '2043.webp' },
  { id: '2046', annee: 2046, salle: 4, reel: false, icone: '⏳', titre: 'La Machine à remonter le temps', fichier: '2046.webp' },
].map((s) => ({ credit: null, commons: null, ...s }));

/** Sur mobile : 12 cartes au plus, moitié réelles, moitié imaginées. */
export function selectionMobile(souvenirs) {
  const reels = souvenirs.filter((s) => s.reel).slice(0, 6);
  const imagines = souvenirs.filter((s) => !s.reel).slice(-6);
  return [...reels, ...imagines];
}
