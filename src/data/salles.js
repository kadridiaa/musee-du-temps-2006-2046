// Les 4 salles du musée. Le contenu (les 20 inventions) viendra de inventions.json.
// piece : modèle 3D de la salle (dans public/assets/models/salles/) et son unité
// (echelle 0.01 = modèle en centimètres, 1 = en mètres).
export const SALLES = [
  {
    numero: 1, nom: "L'Éveil", debut: 2006, fin: 2015, nature: 'réel', couleur: '#d9a441', sol: 'WoodFloor051',
    piece: { url: '/assets/models/salles/exhibition_room.glb', echelle: 0.01, cercle: { rx: 1.85, rz: 3.0 } }, // salle longue : ellipse un peu resserrée
  },
  {
    numero: 2, nom: "L'Ère de l'IA", debut: 2016, fin: 2025, nature: 'réel', couleur: '#3b82f6', sol: 'Concrete034',
    piece: { url: '/assets/models/salles/vr_gallery.glb', echelle: 1 },
  },
  {
    numero: 3, nom: 'La Fracture', debut: 2026, fin: 2035, nature: 'imaginé', couleur: '#8b5cf6', sol: 'MetalPlates006',
    piece: { url: '/assets/models/salles/exhibition_room_2.glb', echelle: 0.01, cercle: { rx: 2.1, rz: 3.6 } }, // salle longue : cercle élargi en ellipse
  },
  {
    numero: 4, nom: 'La Renaissance', debut: 2036, fin: 2046, nature: 'imaginé', couleur: '#f0d58c', sol: 'Terrazzo013',
    piece: { url: '/assets/models/salles/library.glb', echelle: 3.5 }, // modèle à échelle réduite (3 unités pour 2 étages)
  },
];

export const libelleSalle = (s) => `Salle ${s.numero} · ${s.nom} (${s.debut}–${s.fin})`;
