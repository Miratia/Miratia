import { Suspense } from "react";
import { LoadingIndicator } from "@/app/loading-indicator";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { redirectIfPending } from "@/lib/pending";
import { TaskForm } from "./task-form";
import { TaskItem } from "./task-item";
import type { Task } from "./rules";

function TaskList({ title, tasks }: { title: string; tasks: Task[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">{title}</h2>
      {tasks.length === 0 ? (
        <p className="text-muted">Aucune tâche pour l&apos;instant : crée ta première ci-dessous.</p>
      ) : (
        <ul className="glass divide-y divide-line px-5">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  );
}

// Lit la session : doit rester derrière <Suspense>.
async function Tasks() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  // La veille d'abord, si elle est en attente (décision 4).
  await redirectIfPending(supabase, user.id);

  // Seules les tâches actives s'affichent ; les archivées restent en base.
  const { data, error } = await supabase
    .from("tasks")
    .select("id, name, description, weight, type")
    .eq("active", true)
    .order("created_at", { ascending: true });

  if (error) throw error;
  const tasks = data as Task[];

  return (
    <>
      <TaskList
        title="Quêtes quotidiennes"
        tasks={tasks.filter((task) => task.type === "daily")}
      />
      <TaskList
        title="Quêtes hebdo"
        tasks={tasks.filter((task) => task.type === "weekly")}
      />
    </>
  );
}

export default function TasksPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="shine text-5xl">Mes tâches</h1>
        <Link href="/" className="text-sm text-muted underline underline-offset-4">
          Accueil
        </Link>
      </div>
      <Suspense fallback={<LoadingIndicator />}>
        <Tasks />
      </Suspense>
      <TaskForm />
    </main>
  );
}
