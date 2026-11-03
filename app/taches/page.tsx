import { Suspense } from "react";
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
      <h2 className="text-xl font-semibold">{title}</h2>
      {tasks.length === 0 ? (
        <p className="opacity-80">Aucune tâche pour l&apos;instant : crée ta première ci-dessous.</p>
      ) : (
        <ul className="flex flex-col gap-3">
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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-semibold">Mes tâches</h1>
        <Link href="/" className="underline">
          Accueil
        </Link>
      </div>
      <Suspense fallback={<p>Chargement…</p>}>
        <Tasks />
      </Suspense>
      <TaskForm />
    </main>
  );
}
