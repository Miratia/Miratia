// Clôture d'un jour donné, partagée par la clôture du soir et le rattrapage.
//
// Volontairement PAS un fichier "use server" : chaque fonction d'un tel
// fichier peut être appelée directement depuis le navigateur. Ici, closeDate
// accepte une date ; elle ne doit donc être appelée que par le serveur, qui
// calcule lui-même cette date.

import type { createClient } from "@/lib/supabase/server";
import { getNow } from "@/lib/dates";

export type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Forme d'un identifiant de tâche (uuid). Un texte d'une autre forme ferait
// échouer la base : on l'écarte avant.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Code d'erreur PostgreSQL « valeur déjà présente » : ici, le jour est déjà
// clôturé.
const UNIQUE_VIOLATION = "23505";

// Les cases cochées du formulaire. Les tâches non cochées n'envoient rien :
// la base les enregistre comme ratées.
export function readDoneTaskIds(formData: FormData): string[] {
  return formData
    .getAll("done")
    .map(String)
    .filter((id) => UUID.test(id));
}

export type CloseResult = "ok" | "already-closed" | "error";

// Une seule opération en base : le jour et toutes ses coches.
export async function closeDate(
  supabase: SupabaseClient,
  date: string,
  doneTaskIds: string[],
): Promise<CloseResult> {
  const { error } = await supabase.rpc("close_day", {
    p_date: date,
    p_closed_at: getNow().toISOString(),
    p_done_task_ids: doneTaskIds,
  });

  if (!error) return "ok";
  return error.code === UNIQUE_VIOLATION ? "already-closed" : "error";
}

// Le message à afficher pour un résultat, ou null si tout va bien.
export function closeMessage(result: CloseResult): string | null {
  if (result === "already-closed") return "Cette journée est déjà clôturée.";
  if (result === "error") return "La clôture a échoué. Réessaie.";
  return null;
}
