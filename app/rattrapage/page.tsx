import { Suspense } from "react";
import { LoadingIndicator } from "@/app/loading-indicator";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDay, isSunday } from "@/lib/dates";
import { resolvePending } from "@/lib/pending";
import { ClosingForm } from "@/app/cloture/closing-form";
import { closeYesterday, skipYesterday } from "./actions";

// Lit la session : doit rester derrière <Suspense>.
async function CatchUp() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  const pending = await resolvePending(supabase, user.id);
  // Rien à rattraper : direction le dashboard.
  if (!pending) redirect("/");
  // Un bilan passe avant le rattrapage (décision 12).
  if (pending.kind === "report") redirect("/bilan");

  return (
    <>
      <p className="text-muted">
        Tu n&apos;as pas clôturé hier ({formatDay(pending.date)}). Coche ce que
        tu as accompli, ou passe ce rappel : les quêtes d&apos;hier compteront
        alors comme ratées.
      </p>
      <ClosingForm
        title="Quêtes d'hier"
        tasks={pending.tasks}
        weeklyTasks={pending.weeklyTasks}
        weeklyOpenByDefault={isSunday(pending.date)}
        announceReport={isSunday(pending.date)}
        submitLabel="Clôturer hier"
        closeAction={closeYesterday}
        skipAction={skipYesterday}
      />
    </>
  );
}

// Pas de lien vers l'accueil : il faut d'abord rattraper ou passer
// (décision 4).
export default function CatchUpPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <h1 className="shine text-5xl">Rattrapage</h1>
      <Suspense fallback={<LoadingIndicator />}>
        <CatchUp />
      </Suspense>
    </main>
  );
}
