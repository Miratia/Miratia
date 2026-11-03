"use server";

// Action serveur de la clôture du soir. Tout est revérifié ici, car le
// navigateur peut être contourné.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNow, getToday } from "@/lib/dates";
import type { ActionResult } from "@/app/taches/rules";

// Forme d'un identifiant de tâche (uuid). Un texte d'une autre forme ferait
// échouer la base : on l'écarte avant.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Code d'erreur PostgreSQL « valeur déjà présente » : ici, la journée est
// déjà clôturée.
const UNIQUE_VIOLATION = "23505";

export async function closeDay(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  // Les cases cochées. Les tâches non cochées n'envoient rien : la base les
  // enregistre comme ratées.
  const doneTaskIds = formData
    .getAll("done")
    .map(String)
    .filter((id) => UUID.test(id));

  // Une seule opération en base : la journée et toutes ses coches.
  const { error } = await supabase.rpc("close_day", {
    p_date: getToday(),
    p_closed_at: getNow().toISOString(),
    p_done_task_ids: doneTaskIds,
  });

  if (error?.code === UNIQUE_VIOLATION) {
    return "Cette journée est déjà clôturée.";
  }
  if (error) return "La clôture a échoué. Réessaie.";

  revalidatePath("/");
  // En dehors de tout try/catch : redirect() fonctionne en lançant une erreur.
  redirect("/");
}
