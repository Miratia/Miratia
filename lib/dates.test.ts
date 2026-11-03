// Tests de la date simulée (lib/dates.ts). Lancer : npm test
// La protection essentielle : hors développement, getNow() renvoie toujours
// l'heure réelle (décision 22).

import { afterEach, describe, expect, it, vi } from "vitest";

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

// lib/dates lit NODE_ENV à son chargement : on le recharge après avoir
// choisi l'environnement.
async function loadDates(nodeEnv: string) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.resetModules();
  return import("./dates");
}

afterEach(() => {
  vi.unstubAllEnvs();
  delete (globalThis as Record<string, unknown>).__miratiaSimulatedOffsetMs;
});

describe("date simulée", () => {
  it("en production, le décalage est ignoré : heure réelle", async () => {
    const dates = await loadDates("production");
    dates.setSimulatedOffsetMs(THREE_DAYS_MS);
    // Même un décalage écrit directement en mémoire n'est pas lu.
    (globalThis as Record<string, unknown>).__miratiaSimulatedOffsetMs = THREE_DAYS_MS;

    expect(dates.getSimulatedOffsetMs()).toBe(0);
    expect(Math.abs(dates.getNow().getTime() - Date.now())).toBeLessThan(1000);
  });

  it("en développement, getNow() applique le décalage", async () => {
    const dates = await loadDates("development");
    dates.setSimulatedOffsetMs(THREE_DAYS_MS);

    const gap = dates.getNow().getTime() - Date.now();
    expect(Math.abs(gap - THREE_DAYS_MS)).toBeLessThan(1000);
  });

  it("en développement, getToday() suit la date simulée", async () => {
    const dates = await loadDates("development");
    const realToday = dates.getToday();
    dates.setSimulatedOffsetMs(THREE_DAYS_MS);

    expect(dates.getToday()).toBe(dates.addDays(realToday, 3));
  });
});
