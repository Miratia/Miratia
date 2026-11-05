import { Suspense } from "react";
import { LoadingIndicator } from "@/app/loading-indicator";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday, isSunday } from "@/lib/dates";
import { loadWeeklyTasks, type ClosingTask } from "@/lib/closing";
import { redirectIfPending } from "@/lib/pending";
import { closeDay } from "./actions";
import { ClosingForm } from "./closing-form";

// Lit la session : doit rester derrière <Suspense>.
async function Closing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  // La veille d'abord, si elle est en attente (décision 4).
  await redirectIfPending(supabase, user.id);

  const today = getToday();

  const [closingRes, tasksRes, weeklyTasks] = await Promise.all([
    supabase.from("day_closings").select("id").eq("date", today).maybeSingle(),
    supabase
      .from("tasks")
      .select("id, name, description")
      .eq("type", "daily")
      .eq("active", true)
      .order("created_at", { ascending: true }),
    loadWeeklyTasks(supabase, today),
  ]);

  if (closingRes.error) throw closingRes.error;
  if (tasksRes.error) throw tasksRes.error;

  // Une clôture est définitive : rien à refaire ici (décision 9).
  if (closingRes.data !== null) redirect("/");

  return (
    <ClosingForm
      title="Quêtes du jour"
      tasks={tasksRes.data as ClosingTask[]}
      weeklyTasks={weeklyTasks}
      weeklyOpenByDefault={isSunday(today)}
      announceReport={isSunday(today)}
      submitLabel="Clôturer ma journée"
      closeAction={closeDay}
    />
  );
}

export default function ClosingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="shine text-5xl">Fin de journée</h1>
        <Link href="/" className="text-sm text-muted underline underline-offset-4">
          Accueil
        </Link>
      </div>
      <Suspense fallback={<LoadingIndicator />}>
        <Closing />
      </Suspense>
    </main>
  );
}
