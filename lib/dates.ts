// Toutes les dates de Miratia passent par ce fichier.
// Raison : à l'étape 9, on pourra y simuler une autre date (en développement
// seulement) sans toucher au reste du code.

export const TIME_ZONE = "Indian/Mauritius";

// L'instant présent. C'est le SEUL endroit du code métier qui lit l'horloge.
// À n'appeler qu'au moment d'une requête (action serveur, page dynamique),
// jamais pendant la préparation à l'avance d'une page par Next.js.
export function getNow(): Date {
  return new Date();
}

// La date du jour à Maurice, au format AAAA-MM-JJ (ex. "2026-11-02").
export function getToday(): string {
  // Le format canadien ("en-CA") écrit justement les dates en AAAA-MM-JJ.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(getNow());
}
