// Logique pure de l'horloge du musée (aucune dépendance à Three.js).
// Les angles sont mesurés depuis midi, dans le sens des aiguilles d'une montre, en radians.

const TOUR = Math.PI * 2;

/**
 * Angles des trois aiguilles pour une date donnée.
 * Par défaut l'horloge est inversée : c'est l'anomalie n°1 du musée
 * (nos souvenirs du futur s'effacent, le temps remonte).
 */
export function anglesHorloge(date, { inverse = true } = {}) {
  const secondes = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + secondes / 60;
  const heures = (date.getHours() % 12) + minutes / 60;
  const sens = inverse ? -1 : 1;
  return {
    secondes: (sens * secondes * TOUR) / 60,
    minutes: (sens * minutes * TOUR) / 60,
    heures: (sens * heures * TOUR) / 12,
  };
}

/**
 * Rotation (autour de Z, sens trigonométrique) à donner au pivot d'une aiguille
 * pour qu'elle pointe vers `angle`, sachant qu'au repos elle pointe vers
 * `angleRepos` (angle trigonométrique de sa pointe dans le plan du cadran).
 */
export function rotationAiguille(angle, angleRepos) {
  return Math.PI / 2 - angle - angleRepos;
}
