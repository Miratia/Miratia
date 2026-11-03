// Toutes les dates de Miratia passent par ce fichier.
// Raison : à l'étape 9, on pourra y simuler une autre date (en développement
// seulement) sans toucher au reste du code.

export const TIME_ZONE = "Indian/Mauritius";

// --- Date simulée (étape 9) -------------------------------------------------
// En développement local SEULEMENT (npm run dev), on peut décaler l'heure de
// toute l'appli d'un certain nombre de millisecondes, réglé sur /dev/date.
// Le décalage vit dans la mémoire du serveur de développement : il revient à
// zéro quand on le relance. Sur Vercel (Production comme Preview), NODE_ENV
// vaut "production" : le décalage n'est jamais lu (décision 22).

const IS_DEV = process.env.NODE_ENV === "development";

// Emplacement du décalage dans la mémoire partagée du serveur (globalThis).
const SIMULATION_KEY = "__miratiaSimulatedOffsetMs";
type SimulationStore = { [SIMULATION_KEY]?: number };

// Le décalage actuel, en millisecondes (0 = pas de simulation).
export function getSimulatedOffsetMs(): number {
  if (!IS_DEV) return 0;
  return (globalThis as SimulationStore)[SIMULATION_KEY] ?? 0;
}

// Réglé uniquement par app/dev/date/actions.ts. Sans effet hors développement.
export function setSimulatedOffsetMs(offsetMs: number): void {
  if (!IS_DEV) return;
  (globalThis as SimulationStore)[SIMULATION_KEY] = offsetMs;
}

// L'instant présent. C'est le SEUL endroit du code métier qui lit l'horloge.
// À n'appeler qu'au moment d'une requête (action serveur, page dynamique),
// jamais pendant la préparation à l'avance d'une page par Next.js.
export function getNow(): Date {
  // Hors développement : toujours l'heure réelle, sans même lire le décalage.
  if (!IS_DEV) return new Date();
  return new Date(Date.now() + getSimulatedOffsetMs());
}

// Un instant écrit en français, heure de Maurice,
// ex. « jeudi 12 novembre 2026, 21:00 ». Ne lit pas l'horloge.
export function formatInstant(instant: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(instant);
}

// Un instant au format d'un champ « date et heure » (AAAA-MM-JJTHH:MM),
// heure de Maurice. Ne lit pas l'horloge.
export function toLocalDateTimeInput(instant: Date): string {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);
  return `${toLocalDate(instant)}T${time}`;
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
