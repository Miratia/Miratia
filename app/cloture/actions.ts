"use server";

// Action serveur de la clôture du soir. Tout est revérifié ici, car le
// navigateur peut être contourné. Aucune date n'est reçue du navigateur.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/dates";
import {
  closeDate,
  closeMessage,
  readDoneTaskIds,
  readWeeklyDoneIds,
} from "@/lib/closing";
import { redirectIfPending } from "@/lib/pending";
import type { ActionResult } from "@/app/taches/rules";

export async function closeDay(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  // La veille d'abord, si elle est en attente (décision 4).
  await redirectIfPending(supabase, user.id);

  const result = await closeDate(
    supabase,
    getToday(),
    readDoneTaskIds(formData),
    readWeeklyDoneIds(formData),
  );
  if (result !== "ok") return closeMessage(result);

  revalidatePath("/");
  // En dehors de tout try/catch : redirect() fonctionne en lançant une erreur.
  redirect("/");
}
