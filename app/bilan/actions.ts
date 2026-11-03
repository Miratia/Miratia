"use server";

// Actions du bilan. Aucune semaine n'est reçue du navigateur : le serveur
// recalcule le bilan en attente, et n'enregistre que celui-là.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { applyReport } from "@/lib/bilan";
import { resolvePending } from "@/lib/pending";
import type { ActionResult } from "@/app/taches/rules";

// Calcule et enregistre le bilan en attente, avec ses points.
// Renvoie un message d'erreur, ou null si c'est fait (ou déjà fait).
async function applyPendingReport(): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const pending = await resolvePending(supabase, user.id);
  // Plus de bilan en attente (déjà fait dans un autre onglet, par exemple).
  if (pending?.kind !== "report") return null;

  const result = await applyReport(supabase, user.id, pending.weekStart);
  // "already-applied" : la base a refusé un second bilan, rien n'est perdu.
  if (result === "error") return "Le calcul du bilan a échoué. Réessaie.";

  revalidatePath("/");
  return null;
}

// « Découvrir mon bilan » : enregistre, puis affiche le bilan obtenu.
export async function discoverReport(): Promise<ActionResult> {
  const error = await applyPendingReport();
  if (error) return error;
  redirect("/bilan?resultat=1");
}

// « Passer » : enregistre quand même le bilan et ses points, mais va
// directement au dashboard. « Dernier bilan » permet de le revoir.
export async function skipReport(): Promise<ActionResult> {
  const error = await applyPendingReport();
  if (error) return error;
  redirect("/");
}
