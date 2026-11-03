import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/dates";
import { ClosingForm, type ClosingTask } from "./closing-form";

// Lit la session : doit rester derrière <Suspense>.
async function Closing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  const today = getToday();

  const [closingRes, tasksRes] = await Promise.all([
    supabase.from("day_closings").select("id").eq("date", today).maybeSingle(),
    supabase
      .from("tasks")
      .select("id, name, description")
      .eq("type", "daily")
      .eq("active", true)
      .order("created_at", { ascending: true }),
  ]);

  if (closingRes.error) throw closingRes.error;
  if (tasksRes.error) throw tasksRes.error;

  // Une clôture est définitive : rien à refaire ici (décision 9).
  if (closingRes.data !== null) redirect("/");

  return <ClosingForm tasks={tasksRes.data as ClosingTask[]} />;
}

export default function ClosingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-semibold">Clôture du jour</h1>
        <Link href="/" className="underline">
          Accueil
        </Link>
      </div>
      <Suspense fallback={<p>Chargement…</p>}>
        <Closing />
      </Suspense>
    </main>
  );
}
