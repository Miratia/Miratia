import { Suspense } from "react";
import { LoadingIndicator } from "@/app/loading-indicator";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDay } from "@/lib/dates";
import { loadLatestReport } from "@/lib/bilan";
import { resolvePending } from "@/lib/pending";
import { buttonLinkClass } from "./styles";
import { ReportIntro } from "./report-intro";
import { ReportSummary } from "./report-summary";

function weekLabel(weekStart: string): string {
  return `Semaine du ${formatDay(weekStart)} au ${formatDay(addDays(weekStart, 6))}`;
}

// Lit la session : doit rester derrière <Suspense>.
async function Report({
  searchParams,
}: {
  searchParams: Promise<{ resultat?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  // Juste après « Découvrir mon bilan » : on affiche le bilan obtenu, même
  // si un autre bilan ou un rattrapage attend la suite (décision 12).
  const { resultat } = await searchParams;
  const pending = await resolvePending(supabase, user.id);

  if (pending?.kind === "report" && resultat !== "1") {
    return <ReportIntro weekLabel={weekLabel(pending.weekStart)} />;
  }

  // Un rattrapage en attente passe avant la consultation du dernier bilan
  // (décision 4), sauf juste après l'avoir découvert.
  if (pending?.kind === "catch-up" && resultat !== "1") redirect("/rattrapage");

  const [report, profileRes] = await Promise.all([
    loadLatestReport(supabase),
    supabase.from("profiles").select("total_points").eq("id", user.id).single(),
  ]);
  if (profileRes.error) throw profileRes.error;

  return (
    <>
      {report ? (
        <ReportSummary
          report={report}
          weekLabel={weekLabel(report.weekStart)}
          totalPoints={profileRes.data.total_points}
          // L'animation ne se joue que juste après « Découvrir mon bilan ».
          animate={resultat === "1"}
        />
      ) : (
        <p className="text-muted">
          Aucun bilan pour l&apos;instant : le premier arrivera dimanche soir.
        </p>
      )}
      {/* Le dashboard renvoie vers ce qui reste à faire (bilan, rattrapage). */}
      <Link href="/" className={buttonLinkClass}>
        Continuer
      </Link>
    </>
  );
}

export default function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ resultat?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <h1 className="text-center text-lg font-semibold">Bilan</h1>
      <Suspense fallback={<LoadingIndicator />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
