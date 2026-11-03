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

// Le jour à Maurice d'un instant donné, au format AAAA-MM-JJ.
// Ex. un horodatage tasks.created_at. Ne lit pas l'horloge.
export function toLocalDate(instant: Date | string): string {
  // Le format canadien ("en-CA") écrit justement les dates en AAAA-MM-JJ.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

// La date du jour à Maurice, au format AAAA-MM-JJ (ex. "2026-11-02").
export function getToday(): string {
  return toLocalDate(getNow());
}

// Une date AAAA-MM-JJ, transformée en jour du calendrier (à minuit UTC),
// pour faire des calculs sans souci de fuseau. Usage interne.
function toCalendarDay(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

// `date` (AAAA-MM-JJ) décalée de `days` jours : -1 donne la veille.
// Simple calcul sur le calendrier : ne lit pas l'horloge.
export function addDays(date: string, days: number): string {
  const calendarDay = toCalendarDay(date);
  calendarDay.setUTCDate(calendarDay.getUTCDate() + days);
  return calendarDay.toISOString().slice(0, 10);
}

// Le lundi de la semaine qui contient `date` (AAAA-MM-JJ), au même format.
// Par défaut, la semaine en cours. Simple calcul sur le calendrier : on ne lit
// pas l'horloge ici, donc pas de souci de fuseau.
export function getWeekStart(date: string = getToday()): string {
  // getUTCDay() : 0 = dimanche, 1 = lundi… On compte les jours depuis lundi.
  const daysSinceMonday = (toCalendarDay(date).getUTCDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

// `date` (AAAA-MM-JJ) est-elle un dimanche ? Ne lit pas l'horloge.
export function isSunday(date: string): boolean {
  return toCalendarDay(date).getUTCDay() === 0;
}

// Le jour de la semaine en abrégé, ex. « lun. ». Ne lit pas l'horloge.
export function formatWeekdayShort(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "short",
  }).format(toCalendarDay(date));
}

// Une date AAAA-MM-JJ écrite en français, ex. « lundi 2 novembre ».
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(toCalendarDay(date));
}
