// Calcul du bilan de la semaine : fonction PURE.
// Elle reçoit les données en entrée et renvoie le résultat. Elle ne lit ni la
// base, ni l'heure : c'est ce qui permet de la tester (lib/report.test.ts).
// Tout changement de règle de calcul commence par un test.

import { addDays, formatDay } from "./dates";

export type ReportInput = {
  // Le lundi de la semaine (AAAA-MM-JJ).
  weekStart: string;
  // Toutes les tâches, archivées comprises, dans l'ordre de création :
  // l'ordre sert à départager les égalités (décision 19).
  tasks: { id: string; name: string; type: "daily" | "weekly" }[];
  // Une ligne par tâche quotidienne et par jour clôturé, avec le poids du jour.
  dailyChecks: { taskId: string; date: string; done: boolean; weight: number }[];
  // Les lignes hebdo de la semaine. weight = null : la tâche n'était pas active
  // à la clôture du dimanche, elle sort du calcul (décision 1).
  weeklyChecks: { taskId: string; done: boolean; weight: number | null }[];
};

export type ReportDetails = {
  // Du lundi au dimanche : quotidiennes réussies ce jour-là. counted = false
  // pour un jour sans aucune ligne (avant la création du compte, par exemple).
  days: { date: string; done: number; counted: boolean }[];
  // Pour chaque quotidienne : jours réussis sur jours comptés (décision 16).
  dailyTasks: { taskId: string; name: string; done: number; counted: number }[];
  // Les hebdo qui comptent cette semaine, réussies ou ratées.
  weeklyTasks: { taskId: string; name: string; done: boolean }[];
  // Une à trois phrases (décision 19).
  summary: string[];
};

export type ReportResult = {
  // Points de chaque catégorie, avant arrondi (ex. 55 et 18,75).
  dailyScore: number;
  weeklyScore: number;
  // Score de la semaine, entier entre 0 et 100.
  totalScore: number;
  details: ReportDetails;
};

const DAILY_SHARE = 70;
const WEEKLY_SHARE = 30;
const FULL = 100;

// Arrondi de numerator ÷ denominator à l'entier, x,5 au-dessus (décision 18).
// En nombres entiers : avec des décimales, l'ordinateur peut trouver 72,4999…
// au lieu de 72,5 et arrondir dans le mauvais sens.
function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

export function computeReport(input: ReportInput): ReportResult {
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(input.weekStart, i));
  const inWeek = new Set(weekDays);
  const dailyChecks = input.dailyChecks.filter((c) => inWeek.has(c.date));
  const weeklyChecks = input.weeklyChecks.filter((c) => c.weight !== null);

  // --- Scores -------------------------------------------------------------
  // Sommes de poids : obtenus (done) et possibles (total), par catégorie.
  let dailyDone = 0;
  let dailyTotal = 0;
  for (const c of dailyChecks) {
    dailyTotal += c.weight;
    if (c.done) dailyDone += c.weight;
  }
  let weeklyDone = 0;
  let weeklyTotal = 0;
  for (const c of weeklyChecks) {
    weeklyTotal += c.weight!;
    if (c.done) weeklyDone += c.weight!;
  }

  let dailyScore = 0;
  let weeklyScore = 0;
  let totalScore = 0;
  if (dailyTotal > 0 && weeklyTotal > 0) {
    dailyScore = (DAILY_SHARE * dailyDone) / dailyTotal;
    weeklyScore = (WEEKLY_SHARE * weeklyDone) / weeklyTotal;
    // 70 × a/b + 30 × c/d = (70 × a × d + 30 × c × b) / (b × d)
    totalScore = roundHalfUp(
      DAILY_SHARE * dailyDone * weeklyTotal + WEEKLY_SHARE * weeklyDone * dailyTotal,
      dailyTotal * weeklyTotal,
    );
  } else if (dailyTotal > 0) {
    // Pas d'hebdo : les quotidiennes sont notées sur 100 (décision 15).
    dailyScore = (FULL * dailyDone) / dailyTotal;
    totalScore = roundHalfUp(FULL * dailyDone, dailyTotal);
  } else if (weeklyTotal > 0) {
    // Pas de quotidiennes : les hebdo sont notées sur 100.
    weeklyScore = (FULL * weeklyDone) / weeklyTotal;
    totalScore = roundHalfUp(FULL * weeklyDone, weeklyTotal);
  }
  // Sinon, les deux catégories sont vides : la semaine vaut 0.

  // --- Détails ------------------------------------------------------------
  const days = weekDays.map((date) => {
    const ofDay = dailyChecks.filter((c) => c.date === date);
    return {
      date,
      done: ofDay.filter((c) => c.done).length,
      counted: ofDay.length > 0,
    };
  });

  // Dans l'ordre des tâches ; une ligne sans tâche connue vient à la fin.
  const names = new Map(input.tasks.map((t) => [t.id, t.name]));
  const order = [
    ...input.tasks.map((t) => t.id),
    ...dailyChecks.map((c) => c.taskId),
    ...weeklyChecks.map((c) => c.taskId),
  ].filter((id, index, all) => all.indexOf(id) === index);

  const dailyTasks = order
    .map((taskId) => {
      const ofTask = dailyChecks.filter((c) => c.taskId === taskId);
      return {
        taskId,
        name: names.get(taskId) ?? "Quête inconnue",
        done: ofTask.filter((c) => c.done).length,
        counted: ofTask.length,
      };
    })
    .filter((t) => t.counted > 0);

  const weeklyTasks = order.flatMap((taskId) => {
    const check = weeklyChecks.find((c) => c.taskId === taskId);
    if (!check) return [];
    return [{ taskId, name: names.get(taskId) ?? "Quête inconnue", done: check.done }];
  });

  // --- Résumé (décision 19) -----------------------------------------------
  // En cas d'égalité, on garde le premier : on ne remplace que si strictement
  // meilleur.
  const summary: string[] = [];

  let bestDay = days[0];
  for (const day of days) if (day.done > bestDay.done) bestDay = day;
  if (bestDay.done > 0) {
    summary.push(
      `Ton meilleur jour : ${formatDay(bestDay.date)}, avec ${plural(bestDay.done, "quête")} ${bestDay.done > 1 ? "réussies" : "réussie"}.`,
    );
  }

  // Meilleure proportion done / counted. On compare a/b et c/d par
  // a × d > c × b, pour rester en nombres entiers.
  let regular = dailyTasks[0];
  for (const t of dailyTasks) {
    if (t.done * regular.counted > regular.done * t.counted) regular = t;
  }
  if (regular && regular.done > 0) {
    summary.push(
      `Ta quête la plus régulière : ${regular.name}, réussie ${plural(regular.done, "jour")} sur ${regular.counted}.`,
    );
  }

  let missed = dailyTasks[0];
  for (const t of dailyTasks) {
    if (t.counted - t.done > missed.counted - missed.done) missed = t;
  }
  if (missed && missed.counted - missed.done > 0) {
    summary.push(
      `Ta quête la plus ratée : ${missed.name}, ratée ${plural(missed.counted - missed.done, "jour")}.`,
    );
  }

  return {
    dailyScore,
    weeklyScore,
    totalScore,
    details: { days, dailyTasks, weeklyTasks, summary },
  };
}
