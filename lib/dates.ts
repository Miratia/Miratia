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

// Le lundi de la semaine qui contient `date` (AAAA-MM-JJ), au même format.
// Par défaut, la semaine en cours. Simple calcul sur le calendrier : on ne lit
// pas l'horloge ici, donc pas de souci de fuseau.
export function getWeekStart(date: string = getToday()): string {
  const [year, month, day] = date.split("-").map(Number);
  const calendarDay = new Date(Date.UTC(year, month - 1, day));
  // getUTCDay() : 0 = dimanche, 1 = lundi… On compte les jours depuis lundi.
  const daysSinceMonday = (calendarDay.getUTCDay() + 6) % 7;
  calendarDay.setUTCDate(calendarDay.getUTCDate() - daysSinceMonday);
  return calendarDay.toISOString().slice(0, 10);
}
