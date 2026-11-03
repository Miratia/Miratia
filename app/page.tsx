import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday, getWeekStart, isSunday } from "@/lib/dates";
import { redirectIfPending } from "@/lib/pending";
import { signOut } from "./actions";
import { NameForm } from "./name-form";
import { ProfileCard } from "./dashboard/profile-card";
import { QuestList, type Quest } from "./dashboard/quest-list";
import { WeeklySection } from "./dashboard/weekly-section";

type DashboardTask = { id: string; name: string; type: "daily" | "weekly" };

// Lit la session : doit rester derrière <Suspense>, car cette partie
// dépend de la personne connectée et ne peut pas être préparée à l'avance.
async function Dashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  // Jours manqués, puis rattrapage de la veille, avant tout (décisions 4 et 5).
  await redirectIfPending(supabase, user.id);

  const today = getToday();
  const weekStart = getWeekStart(today);

  // Les six lectures sont indépendantes : on les lance en même temps.
  const [profileRes, tasksRes, closingRes, dailyRes, weeklyRes, reportRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, total_points")
        .eq("id", user.id)
        .single(),
      supabase
        .from("tasks")
        .select("id, name, type")
        .eq("active", true)
        .order("created_at", { ascending: true }),
      supabase.from("day_closings").select("id").eq("date", today).maybeSingle(),
      supabase.from("daily_checks").select("task_id, done").eq("date", today),
      supabase
        .from("weekly_checks")
        .select("task_id, done")
        .eq("week_start", weekStart),
      // Existe-t-il au moins un bilan ? (lien « Dernier bilan », décision 17)
      supabase.from("weekly_reports").select("id").limit(1),
    ]);

  for (const res of [profileRes, tasksRes, closingRes, dailyRes, weeklyRes, reportRes]) {
    if (res.error) throw res.error;
  }

  const profile = profileRes.data!;
  if (!profile.display_name) return <NameForm />;

  const tasks = tasksRes.data as DashboardTask[];
  const dayClosed = closingRes.data !== null;
  // Pour chaque tâche : cochée (true) ou non (false), si une ligne existe.
  const dailyDone = new Map(dailyRes.data!.map((c) => [c.task_id, c.done]));
  const weeklyDone = new Map(weeklyRes.data!.map((c) => [c.task_id, c.done]));

  const dailyQuests: Quest[] = tasks
    .filter((task) => task.type === "daily")
    .map((task) => {
      const done = dailyDone.get(task.id);
      // Avant la clôture : tout est à faire. Après : réussie ou ratée,
      // sauf une tâche créée après la clôture, qui compte dès demain.
      const state = !dayClosed
        ? "todo"
        : done === undefined
          ? "tomorrow"
          : done
            ? "done"
            : "missed";
      return { id: task.id, name: task.name, state };
    });

  const weeklyQuests: Quest[] = tasks
    .filter((task) => task.type === "weekly")
    .map((task) => ({
      id: task.id,
      name: task.name,
      state: weeklyDone.get(task.id) ? "done" : "todo",
    }));

  return (
    <>
      <ProfileCard
        name={profile.display_name}
        totalPoints={profile.total_points}
      />
      {tasks.length === 0 ? (
        <p>
          Aucune quête pour l&apos;instant.{" "}
          <Link href="/taches" className="underline">
            Crée tes premières tâches
          </Link>{" "}
          pour commencer.
        </p>
      ) : (
        <>
          <QuestList title="Quêtes du jour" quests={dailyQuests} />
          <WeeklySection quests={weeklyQuests} openByDefault={isSunday(today)} />
        </>
      )}
      {/* On coche uniquement sur l'écran de clôture (décision 8). */}
      {dayClosed ? (
        <p className="text-green-700 dark:text-green-400">Journée clôturée.</p>
      ) : (
        <Link
          href="/cloture"
          className="rounded bg-foreground px-3 py-2 text-center text-background"
        >
          Clôturer ma journée
        </Link>
      )}
      {reportRes.data!.length > 0 && (
        <Link href="/bilan" className="underline">
          Dernier bilan
        </Link>
      )}
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-8">
      <Suspense fallback={<p>Chargement…</p>}>
        <Dashboard />
      </Suspense>
      <div className="flex gap-6">
        <Link href="/taches" className="underline">
          Mes tâches
        </Link>
        <form action={signOut}>
          <button type="submit" className="underline">
            Se déconnecter
          </button>
        </form>
      </div>
    </main>
  );
}
