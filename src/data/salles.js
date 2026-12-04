// Les 4 salles du musée. Le contenu (les 20 inventions) viendra de inventions.json.
export const SALLES = [
  { numero: 1, nom: "L'Éveil", debut: 2006, fin: 2015, nature: 'réel', couleur: '#d9a441', sol: 'WoodFloor051' },
  { numero: 2, nom: "L'Ère de l'IA", debut: 2016, fin: 2025, nature: 'réel', couleur: '#3b82f6', sol: 'Concrete034' },
  { numero: 3, nom: 'La Fracture', debut: 2026, fin: 2035, nature: 'imaginé', couleur: '#8b5cf6', sol: 'MetalPlates006' },
  { numero: 4, nom: 'La Renaissance', debut: 2036, fin: 2046, nature: 'imaginé', couleur: '#f0d58c', sol: 'Terrazzo013' },
];

export const libelleSalle = (s) => `Salle ${s.numero} · ${s.nom} (${s.debut}–${s.fin})`;
