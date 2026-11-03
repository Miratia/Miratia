"use server";

// Actions du rattrapage de la veille. Aucune date n'est reçue du navigateur :
// le serveur recalcule ce qui est en attente, et ne clôture que ce jour-là.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { closeDate, closeMessage, readDoneTaskIds } from "@/lib/closing";
import { resolvePending } from "@/lib/pending";
import type { ActionResult } from "@/app/taches/rules";

async function closeYesterdayWith(doneTaskIds: string[]): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const pending = await resolvePending(supabase, user.id);
  // Plus rien à rattraper (déjà fait dans un autre onglet, par exemple).
  if (!pending) redirect("/");

  const result = await closeDate(supabase, pending.date, doneTaskIds);
  if (result !== "ok") return closeMessage(result);

  revalidatePath("/");
  redirect("/");
}

// « Clôturer hier » : les cases cochées sont réussies, les autres ratées.
export async function closeYesterday(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  return closeYesterdayWith(readDoneTaskIds(formData));
}

// « Passer » : toutes les quotidiennes d'hier sont ratées (décision 11).
export async function skipYesterday(): Promise<ActionResult> {
  return closeYesterdayWith([]);
}
