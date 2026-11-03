"use server";

// Réglage de la date simulée (étape 9). Développement local seulement : chaque
// action revérifie la condition, car une action peut être appelée directement.
// Outil de test, pas de la logique métier : il lit l'horloge réelle
// (Date.now()) pour calculer le décalage à appliquer.

import { revalidatePath } from "next/cache";
import { getSimulatedOffsetMs, setSimulatedOffsetMs } from "@/lib/dates";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
// Format d'un champ « date et heure » : AAAA-MM-JJTHH:MM.
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function assertDev() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Date simulée indisponible hors développement.");
  }
}

// Rafraîchit toutes les pages, bandeau compris.
function refresh() {
  revalidatePath("/", "layout");
}

// « Aller à » : une date et une heure précises, heure de Maurice.
export async function goTo(formData: FormData) {
  assertDev();
  const value = String(formData.get("at") ?? "");
  if (!DATE_TIME.test(value)) return;
  // Maurice est à UTC+4 toute l'année (pas d'heure d'été).
  const target = new Date(`${value}:00+04:00`);
  setSimulatedOffsetMs(target.getTime() - Date.now());
  refresh();
}

// « +1 jour » : le lendemain, à la même heure.
export async function addOneDay() {
  assertDev();
  setSimulatedOffsetMs(getSimulatedOffsetMs() + ONE_DAY_MS);
  refresh();
}

// « Revenir au présent » : plus de simulation.
export async function backToPresent() {
  assertDev();
  setSimulatedOffsetMs(0);
  refresh();
}
