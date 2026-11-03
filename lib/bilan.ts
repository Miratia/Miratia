// Bilan de la semaine, côté serveur : lire les données, calculer avec
// computeReport (fonction pure, testée), puis enregistrer.
//
// "server-only" : utilise le client service_role. Et comme closeDate, ces
// fonctions acceptent une semaine : elles ne doivent être appelées que par le
// serveur, qui calcule lui-même cette semaine.
import "server-only";

import { addDays, getNow } from "@/lib/dates";
import { computeReport, type ReportDetails, type ReportInput } from "@/lib/report";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@/lib/closing";

// Code d'erreur PostgreSQL « valeur déjà présente » : le bilan de cette
// semaine existe déjà.
const UNIQUE_VIOLATION = "23505";

export type StoredReport = {
  weekStart: string;
  dailyScore: number;
  weeklyScore: number;
  totalScore: number;
  details: ReportDetails;
};

// Les données d'une semaine, lues avec le client de l'utilisateur (RLS).
async function loadReportInput(
  supabase: SupabaseClient,
  weekStart: string,
): Promise<ReportInput> {
  const [tasksRes, dailyRes, weeklyRes] = await Promise.all([
    // Toutes les tâches, archivées comprises (décision 16), dans l'ordre de
    // création pour départager les égalités.
    supabase
      .from("tasks")
      .select("id, name, type")
      .order("created_at", { ascending: true }),
    supabase
      .from("daily_checks")
      .select("task_id, date, done, weight")
      .gte("date", weekStart)
      .lte("date", addDays(weekStart, 6)),
    supabase
      .from("weekly_checks")
      .select("task_id, done, weight")
      .eq("week_start", weekStart),
  ]);

  if (tasksRes.error) throw tasksRes.error;
  if (dailyRes.error) throw dailyRes.error;
  if (weeklyRes.error) throw weeklyRes.error;

  return {
    weekStart,
    tasks: tasksRes.data as ReportInput["tasks"],
    dailyChecks: dailyRes.data.map((c) => ({
      taskId: c.task_id,
      date: c.date,
      done: c.done,
      weight: c.weight,
    })),
    weeklyChecks: weeklyRes.data.map((c) => ({
      taskId: c.task_id,
      done: c.done,
      weight: c.weight,
    })),
  };
}

export type ApplyResult = "ok" | "already-applied" | "error";

// Calcule le bilan de la semaine et l'enregistre avec ses points, en une
// seule opération (apply_weekly_report). Un second appel pour la même
// semaine est refusé par la base.
export async function applyReport(
  supabase: SupabaseClient,
  userId: string,
  weekStart: string,
): Promise<ApplyResult> {
  const result = computeReport(await loadReportInput(supabase, weekStart));

  const { error } = await createAdminClient().rpc("apply_weekly_report", {
    p_user_id: userId,
    p_week_start: weekStart,
    p_daily_score: result.dailyScore,
    p_weekly_score: result.weeklyScore,
    p_total_score: result.totalScore,
    p_details: result.details,
    p_created_at: getNow().toISOString(),
  });

  if (!error) return "ok";
  return error.code === UNIQUE_VIOLATION ? "already-applied" : "error";
}

// Le dernier bilan enregistré, ou null s'il n'y en a pas (décision 17).
export async function loadLatestReport(
  supabase: SupabaseClient,
): Promise<StoredReport | null> {
  const { data, error } = await supabase
    .from("weekly_reports")
    .select("week_start, daily_score, weekly_score, total_score, details")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    weekStart: data.week_start,
    // numeric arrive parfois sous forme de texte : on le convertit.
    dailyScore: Number(data.daily_score),
    weeklyScore: Number(data.weekly_score),
    totalScore: data.total_score,
    details: data.details as ReportDetails,
  };
}
