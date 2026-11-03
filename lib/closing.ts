// Clôture d'un jour donné, partagée par la clôture du soir et le rattrapage.
//
// Volontairement PAS un fichier "use server" : chaque fonction d'un tel
// fichier peut être appelée directement depuis le navigateur. Ici, closeDate
// accepte une date ; elle ne doit donc être appelée que par le serveur, qui
// calcule lui-même cette date.

import type { createClient } from "@/lib/supabase/server";
import { getNow, getWeekStart, toLocalDate } from "@/lib/dates";

export type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Une quête affichée sur l'écran de clôture.
export type ClosingTask = { id: string; name: string; description: string | null };
// Une quête hebdo, avec son état dans la semaine (cochée ou non).
export type WeeklyTask = ClosingTask & { done: boolean };

// Forme d'un identifiant de tâche (uuid). Un texte d'une autre forme ferait
// échouer la base : on l'écarte avant.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Code d'erreur PostgreSQL « valeur déjà présente » : ici, le jour est déjà
// clôturé.
const UNIQUE_VIOLATION = "23505";

function readIds(formData: FormData, field: string): string[] {
  return formData
    .getAll(field)
    .map(String)
    .filter((id) => UUID.test(id));
}

// Les quotidiennes cochées. Les non cochées n'envoient rien : la base les
// enregistre comme ratées.
export function readDoneTaskIds(formData: FormData): string[] {
  return readIds(formData, "done");
}

// Les hebdo cochées, ou null si la partie « Voir la semaine » n'était pas
// ouverte : dans ce cas, on ne touche pas aux coches hebdo.
export function readWeeklyDoneIds(formData: FormData): string[] | null {
  if (formData.get("weekly_shown") !== "1") return null;
  return readIds(formData, "weekly_done");
}

export type CloseResult = "ok" | "already-closed" | "error";

// Une seule opération en base : le jour, ses coches quotidiennes et, si elles
// sont fournies, les coches hebdo de sa semaine.
export async function closeDate(
  supabase: SupabaseClient,
  date: string,
  doneTaskIds: string[],
  weeklyDoneIds: string[] | null,
): Promise<CloseResult> {
  const { error } = await supabase.rpc("close_day", {
    p_date: date,
    p_closed_at: getNow().toISOString(),
    p_done_task_ids: doneTaskIds,
    p_weekly_done_ids: weeklyDoneIds,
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

// Les hebdo actives qui comptent pour le jour `date` (créées ce jour-là ou
// avant), avec leur état dans la semaine de ce jour.
export async function loadWeeklyTasks(
  supabase: SupabaseClient,
  date: string,
): Promise<WeeklyTask[]> {
  const [tasksRes, checksRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, name, description, created_at")
      .eq("type", "weekly")
      .eq("active", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("weekly_checks")
      .select("task_id, done")
      .eq("week_start", getWeekStart(date)),
  ]);

  if (tasksRes.error) throw tasksRes.error;
  if (checksRes.error) throw checksRes.error;

  const done = new Map(checksRes.data.map((c) => [c.task_id, c.done as boolean]));

  return tasksRes.data
    .filter((task) => toLocalDate(task.created_at) <= date)
    .map(({ id, name, description }) => ({
      id,
      name,
      description,
      done: done.get(id) ?? false,
    }));
}
