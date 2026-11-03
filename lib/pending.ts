// Ce qui doit être réglé avant d'accéder à l'appli (décision 4).
// Appelé au chargement de chaque page et dans chaque action de clôture.
// L'étape 8 ajoutera le bilan, à traiter avant le rattrapage (décision 12).

import { redirect } from "next/navigation";
import {
  addDays,
  getNow,
  getToday,
  getWeekStart,
  isSunday,
  toLocalDate,
} from "@/lib/dates";
import {
  closeDate,
  loadWeeklyTasks,
  type ClosingTask,
  type SupabaseClient,
  type WeeklyTask,
} from "@/lib/closing";

export type Pending = {
  kind: "catch-up";
  date: string;
  tasks: ClosingTask[];
  weeklyTasks: WeeklyTask[];
};

// 1. Clôture d'office, comme ratés, les jours manqués plus anciens que la
//    veille (décision 5).
// 2. Renvoie le rattrapage de la veille s'il est en attente, sinon null.
export async function resolvePending(
  supabase: SupabaseClient,
  userId: string,
): Promise<Pending | null> {
  const today = getToday();
  const yesterday = addDays(today, -1);
  const weekStart = getWeekStart(today);
  const previousWeekStart = addDays(weekStart, -7);

  const [profileRes, closingsRes, tasksRes] = await Promise.all([
    supabase.from("profiles").select("created_at").eq("id", userId).single(),
    supabase
      .from("day_closings")
      .select("date")
      .gte("date", previousWeekStart)
      .lte("date", yesterday),
    supabase
      .from("tasks")
      .select("id, name, description, created_at")
      .eq("type", "daily")
      .eq("active", true)
      .order("created_at", { ascending: true }),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (closingsRes.error) throw closingsRes.error;
  if (tasksRes.error) throw tasksRes.error;

  // Les jours avant la création du compte ne comptent pas (première semaine).
  const accountStart = toLocalDate(profileRes.data.created_at);
  const closed = new Set(closingsRes.data.map((c) => c.date as string));

  // --- 1. Jours manqués (option A) ---------------------------------------
  // Semaine en cours, plus la semaine précédente si elle a déjà une clôture :
  // une semaine entièrement vide reste sans clôture, donc sans bilan
  // (décision 13). Les dates AAAA-MM-JJ se comparent comme du texte.
  const previousWeekActive = [...closed].some((date) => date < weekStart);
  let from = previousWeekActive ? previousWeekStart : weekStart;
  if (from < accountStart) from = accountStart;
  // La veille n'est jamais clôturée d'office : c'est le rattrapage.
  const to = addDays(today, -2);

  let anyMissed = false;
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (!closed.has(date)) {
      anyMissed = true;
      break;
    }
  }
  if (anyMissed) {
    const { error } = await supabase.rpc("close_missed_days", {
      p_from: from,
      p_to: to,
      p_closed_at: getNow().toISOString(),
    });
    if (error) throw error;
  }

  // --- 2. La veille --------------------------------------------------------
  if (yesterday < accountStart || closed.has(yesterday)) return null;

  // Une tâche ne compte qu'à partir du jour de sa création.
  const tasks: ClosingTask[] = tasksRes.data
    .filter((task) => toLocalDate(task.created_at) <= yesterday)
    .map(({ id, name, description }) => ({ id, name, description }));
  const weeklyTasks = await loadWeeklyTasks(supabase, yesterday);

  // Rien à cocher hier : pas de rappel, la veille se clôture toute seule
  // (décision 14). En semaine, l'hebdo est facultative et la semaine continue :
  // seules les quotidiennes comptent. Un dimanche avec des hebdo actives, c'est
  // la dernière chance de la semaine : il y a quelque chose à cocher.
  const somethingToCheck =
    tasks.length > 0 || (isSunday(yesterday) && weeklyTasks.length > 0);
  if (!somethingToCheck) {
    // null : les coches hebdo restent telles quelles.
    const result = await closeDate(supabase, yesterday, [], null);
    if (result === "error") throw new Error("Clôture automatique de la veille impossible.");
    return null;
  }

  return { kind: "catch-up", date: yesterday, tasks, weeklyTasks };
}

// Pour les pages et les actions autres que le rattrapage.
export async function redirectIfPending(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  if (await resolvePending(supabase, userId)) redirect("/rattrapage");
}
