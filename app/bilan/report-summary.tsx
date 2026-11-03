import { POINTS_PER_LEVEL, getLevel } from "@/lib/level";
import type { StoredReport } from "@/lib/bilan";

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

// Le résultat d'un bilan. Version simple (étape 8b) : l'écran complet
// (graphique, tableau, résumé, animation) arrive à l'étape 8c.
export function ReportSummary({
  report,
  weekLabel,
  totalPoints,
}: {
  report: StoredReport;
  weekLabel: string;
  totalPoints: number;
}) {
  const { level, progress } = getLevel(totalPoints);

  return (
    <section className="flex flex-col gap-4">
      <p className="opacity-80">{weekLabel}</p>
      <p className="text-5xl font-semibold">
        {report.totalScore}
        <span className="text-2xl opacity-80"> / 100</span>
      </p>
      <ul className="flex flex-col gap-1">
        <li>Quêtes du jour : {numberFormat.format(report.dailyScore)} points</li>
        <li>Quêtes de la semaine : {numberFormat.format(report.weeklyScore)} points</li>
      </ul>
      <p className="text-xl">+{report.totalScore} points</p>
      <p>
        Niveau {level} : {progress} / {POINTS_PER_LEVEL} vers le niveau {level + 1}
      </p>
    </section>
  );
}
