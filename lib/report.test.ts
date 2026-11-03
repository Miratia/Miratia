// Tests du calcul du bilan (lib/report.ts). Lancer : npm test
// Tout changement de règle de calcul commence par un test ici.

import { describe, expect, it } from "vitest";
import { computeReport, type ReportInput } from "./report";

// Semaine du lundi 2 au dimanche 8 novembre 2026.
const WEEK = "2026-11-02";
const DAYS = [
  "2026-11-02",
  "2026-11-03",
  "2026-11-04",
  "2026-11-05",
  "2026-11-06",
  "2026-11-07",
  "2026-11-08",
];

type DailyCheck = ReportInput["dailyChecks"][number];
type WeeklyCheck = ReportInput["weeklyChecks"][number];

// Une ligne par jour pour une tâche quotidienne : `doneDays` liste les indices
// (0 = lundi) des jours réussis, `days` ceux où une ligne existe.
function daily(
  taskId: string,
  weight: number,
  doneDays: number[],
  days: number[] = [0, 1, 2, 3, 4, 5, 6],
): DailyCheck[] {
  return days.map((i) => ({
    taskId,
    date: DAYS[i],
    done: doneDays.includes(i),
    weight,
  }));
}

function weekly(taskId: string, weight: number | null, done: boolean): WeeklyCheck {
  return { taskId, weight, done };
}

function task(id: string, type: "daily" | "weekly" = "daily") {
  return { id, name: id, type };
}

const ALL = [0, 1, 2, 3, 4, 5, 6];

describe("score de la semaine", () => {
  it("exemple du cahier : 22/28 et 5/8 donnent 74", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B"), task("C"), task("H1", "weekly"), task("H2", "weekly")],
      dailyChecks: [
        // A (poids 2) réussie 5 jours = 10, B et C (poids 1) 6 jours = 12.
        ...daily("A", 2, [0, 1, 2, 3, 4]),
        ...daily("B", 1, [0, 1, 2, 3, 4, 5]),
        ...daily("C", 1, [1, 2, 3, 4, 5, 6]),
      ],
      weeklyChecks: [weekly("H1", 5, true), weekly("H2", 3, false)],
    });
    expect(result.dailyScore).toBe(55);
    expect(result.weeklyScore).toBe(18.75);
    expect(result.totalScore).toBe(74);
  });

  it("semaine parfaite = 100 avec une seule tâche de chaque type", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("H", "weekly")],
      dailyChecks: daily("A", 1, ALL),
      weeklyChecks: [weekly("H", 1, true)],
    });
    expect(result.totalScore).toBe(100);
  });

  it("semaine parfaite = 100 avec beaucoup de tâches et des poids variés", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: ["A", "B", "C", "D", "E"].map((id) => task(id)),
      dailyChecks: [
        ...daily("A", 7, ALL),
        ...daily("B", 1, ALL),
        ...daily("C", 3, ALL),
        ...daily("D", 13, ALL),
        ...daily("E", 2, ALL),
      ],
      weeklyChecks: [weekly("H1", 9, true), weekly("H2", 1, true), weekly("H3", 4, true)],
    });
    expect(result.totalScore).toBe(100);
  });

  it("aucune hebdo : les quotidiennes sont notées sur 100", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A")],
      // 3 jours sur 4 : 75.
      dailyChecks: daily("A", 1, [0, 1, 2], [0, 1, 2, 3]),
      weeklyChecks: [],
    });
    expect(result.dailyScore).toBe(75);
    expect(result.weeklyScore).toBe(0);
    expect(result.totalScore).toBe(75);
  });

  it("aucune quotidienne : les hebdo sont notées sur 100", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("H1", "weekly"), task("H2", "weekly")],
      dailyChecks: [],
      weeklyChecks: [weekly("H1", 3, true), weekly("H2", 1, false)],
    });
    expect(result.dailyScore).toBe(0);
    expect(result.weeklyScore).toBe(75);
    expect(result.totalScore).toBe(75);
  });

  it("deux catégories vides : la semaine vaut 0", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [],
      dailyChecks: [],
      weeklyChecks: [],
    });
    expect(result.dailyScore).toBe(0);
    expect(result.weeklyScore).toBe(0);
    expect(result.totalScore).toBe(0);
  });

  it("tâche quotidienne ajoutée en cours de semaine : le dénominateur suit", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        // A tous les jours (7/7), B ajoutée jeudi, réussie 2 jours sur 4.
        ...daily("A", 1, ALL),
        ...daily("B", 1, [3, 4], [3, 4, 5, 6]),
      ],
      weeklyChecks: [],
    });
    // 9 / 11 × 100 = 81,8… → 82.
    expect(result.totalScore).toBe(82);
  });

  it("tâche quotidienne archivée en cours de semaine : seuls ses jours comptés restent", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        ...daily("A", 1, ALL),
        // B archivée mercredi soir : lignes de lundi à mercredi, 1 réussite.
        ...daily("B", 1, [0], [0, 1, 2]),
      ],
      weeklyChecks: [],
    });
    // 8 / 10 = 80.
    expect(result.totalScore).toBe(80);
  });

  it("tâche quotidienne repondérée : chaque jour compte avec son poids du jour", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        // A : poids 1 de lundi à mercredi (réussie), puis 3 (ratée).
        ...daily("A", 1, [0, 1, 2], [0, 1, 2]),
        ...daily("A", 3, [], [3, 4, 5, 6]),
        // B : poids 1, toujours réussie.
        ...daily("B", 1, ALL),
      ],
      weeklyChecks: [],
    });
    // (3 + 7) / (3 + 12 + 7) = 10 / 22 = 45,45… → 45.
    expect(result.totalScore).toBe(45);
  });

  it("hebdo archivée avant le dimanche : sort du calcul, même cochée", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("H1", "weekly"), task("H2", "weekly")],
      dailyChecks: daily("A", 1, ALL),
      // H1 cochée puis archivée : pas de poids. H2 active, non cochée.
      weeklyChecks: [weekly("H1", null, true), weekly("H2", 2, false)],
    });
    expect(result.weeklyScore).toBe(0);
    expect(result.totalScore).toBe(70);
    expect(result.details.weeklyTasks.map((t) => t.taskId)).toEqual(["H2"]);
  });

  it("hebdo créée le dimanche, active à la clôture : elle compte", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("H1", "weekly"), task("H2", "weekly")],
      dailyChecks: daily("A", 1, ALL),
      weeklyChecks: [weekly("H1", 1, true), weekly("H2", 1, false)],
    });
    // 70 + 30 × 1/2 = 85.
    expect(result.totalScore).toBe(85);
  });

  it("jours non clôturés et première semaine incomplète : seuls les jours comptés comptent", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("H", "weekly")],
      // Compte créé jeudi : aucune ligne avant.
      dailyChecks: daily("A", 2, [3, 4, 5, 6], [3, 4, 5, 6]),
      weeklyChecks: [weekly("H", 1, true)],
    });
    expect(result.totalScore).toBe(100);
    expect(result.details.days.map((d) => d.counted)).toEqual([
      false, false, false, true, true, true, true,
    ]);
  });

  it("score en x,5 : 72,5 donne 73", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        // 5 jours comptés : A (poids 5) réussie 4 jours, B (poids 3) 3 jours.
        // (20 + 9) / (25 + 15) = 29 / 40 = 72,5 %.
        ...daily("A", 5, [0, 1, 2, 3], [0, 1, 2, 3, 4]),
        ...daily("B", 3, [0, 1, 2], [0, 1, 2, 3, 4]),
      ],
      weeklyChecks: [],
    });
    expect(result.totalScore).toBe(73);
  });

  it("score en x,5 avec les deux catégories : 17,5 donne 18", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("H", "weekly")],
      // 70 × 1/4 = 17,5 ; hebdo ratée : 0.
      dailyChecks: daily("A", 1, [0], [0, 1, 2, 3]),
      weeklyChecks: [weekly("H", 1, false)],
    });
    expect(result.totalScore).toBe(18);
  });

  it("ignore les lignes d'une autre semaine", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A")],
      dailyChecks: [
        ...daily("A", 1, ALL),
        { taskId: "A", date: "2026-11-09", done: false, weight: 1 },
        { taskId: "A", date: "2026-11-01", done: false, weight: 1 },
      ],
      weeklyChecks: [],
    });
    expect(result.totalScore).toBe(100);
  });
});

describe("détails pour l'écran du bilan", () => {
  it("réussites par jour, jours réussis sur jours comptés, hebdo", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B"), task("H1", "weekly"), task("H2", "weekly")],
      dailyChecks: [
        ...daily("A", 1, [0, 1, 2, 3], [0, 1, 2, 3, 4]),
        // B archivée mardi soir : incluse dans le tableau (décision 16).
        ...daily("B", 1, [0], [0, 1]),
      ],
      weeklyChecks: [weekly("H1", 1, true), weekly("H2", 1, false)],
    });

    expect(result.details.days.map((d) => d.done)).toEqual([2, 1, 1, 1, 0, 0, 0]);
    expect(result.details.days.map((d) => d.date)).toEqual(DAYS);
    expect(result.details.dailyTasks).toEqual([
      { taskId: "A", name: "A", done: 4, counted: 5 },
      { taskId: "B", name: "B", done: 1, counted: 2 },
    ]);
    expect(result.details.weeklyTasks).toEqual([
      { taskId: "H1", name: "H1", done: true },
      { taskId: "H2", name: "H2", done: false },
    ]);
  });
});

describe("résumé", () => {
  it("cite le meilleur jour, la quête la plus régulière et la plus ratée", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("Lecture"), task("Sport")],
      dailyChecks: [
        ...daily("Lecture", 1, [0, 1, 2, 3, 4, 5]),
        ...daily("Sport", 1, [2, 3, 4]),
      ],
      weeklyChecks: [],
    });
    expect(result.details.summary).toEqual([
      "Ton meilleur jour : mercredi 4 novembre, avec 2 quêtes réussies.",
      "Ta quête la plus régulière : Lecture, réussie 6 jours sur 7.",
      "Ta quête la plus ratée : Sport, ratée 4 jours.",
    ]);
  });

  it("la plus régulière se juge en proportion : 3/3 passe devant 6/7", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        ...daily("A", 1, [0, 1, 2, 3, 4, 5]),
        ...daily("B", 1, [4, 5, 6], [4, 5, 6]),
      ],
      weeklyChecks: [],
    });
    expect(result.details.summary[1]).toBe(
      "Ta quête la plus régulière : B, réussie 3 jours sur 3.",
    );
  });

  it("en cas d'égalité, cite le premier jour et la première quête", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A"), task("B")],
      dailyChecks: [
        // A et B réussies 1 jour sur 2, ratées 1 jour : égalité partout.
        ...daily("A", 1, [1], [0, 1]),
        ...daily("B", 1, [2], [2, 3]),
      ],
      weeklyChecks: [],
    });
    expect(result.details.summary).toEqual([
      "Ton meilleur jour : mardi 3 novembre, avec 1 quête réussie.",
      "Ta quête la plus régulière : A, réussie 1 jour sur 2.",
      "Ta quête la plus ratée : A, ratée 1 jour.",
    ]);
  });

  it("aucune quête ratée : la phrase « la plus ratée » disparaît", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A")],
      dailyChecks: daily("A", 1, ALL),
      weeklyChecks: [],
    });
    expect(result.details.summary).toHaveLength(2);
    expect(result.details.summary.join(" ")).not.toContain("ratée");
  });

  it("aucune quotidienne réussie : seule la phrase « la plus ratée » reste", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("A")],
      dailyChecks: daily("A", 1, []),
      weeklyChecks: [],
    });
    expect(result.details.summary).toEqual([
      "Ta quête la plus ratée : A, ratée 7 jours.",
    ]);
  });

  it("aucune quotidienne enregistrée : pas de résumé sur les quotidiennes", () => {
    const result = computeReport({
      weekStart: WEEK,
      tasks: [task("H", "weekly")],
      dailyChecks: [],
      weeklyChecks: [weekly("H", 1, true)],
    });
    expect(result.details.summary).toEqual([]);
  });
});
