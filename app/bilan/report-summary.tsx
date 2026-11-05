import type { StoredReport } from "@/lib/bilan";
import { QuestList } from "@/app/dashboard/quest-list";
import { LevelAnimation } from "./level-animation";
import { ReportChart } from "./report-chart";

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

// L'écran du bilan (décision 27) : points gagnés et barre de niveau, puis
// catégories et graphique, tableau des quotidiennes, hebdo, résumé.
export function ReportSummary({
  report,
  weekLabel,
  totalPoints,
  animate,
}: {
  report: StoredReport;
  weekLabel: string;
  totalPoints: number;
  // true juste après « Découvrir mon bilan ».
  animate: boolean;
}) {
  const { details } = report;
  // On n'affiche que le dernier bilan, et seuls les bilans ajoutent des
  // points : les points d'avant = total actuel − score de ce bilan.
  const pointsBefore = Math.max(0, totalPoints - report.totalScore);

  return (
    <div className="flex flex-col gap-10">
      <p className="text-center text-muted">{weekLabel}</p>

      <section className="flex flex-col items-center gap-1">
        <p className="text-sm text-muted">Points gagnés</p>
        <p className="shine text-[112px] leading-none">+{report.totalScore}</p>
      </section>

      <LevelAnimation
        pointsBefore={pointsBefore}
        gained={report.totalScore}
        animate={animate}
      />

      <section className="glass flex flex-col gap-6 p-5">
        <ul className="flex flex-col divide-y divide-line">
          <li className="flex items-baseline justify-between gap-3 pb-3">
            <span>Quêtes du jour</span>
            <span className="font-semibold tabular-nums">
              {numberFormat.format(report.dailyScore)} points
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-3 pt-3">
            <span>Quêtes de la semaine</span>
            <span className="font-semibold tabular-nums">
              {numberFormat.format(report.weeklyScore)} points
            </span>
          </li>
        </ul>
        <ReportChart days={details.days} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Quêtes du jour</h2>
        {details.dailyTasks.length === 0 ? (
          <p className="text-muted">Aucune quête quotidienne cette semaine.</p>
        ) : (
          <div className="glass px-5 py-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  <th scope="col" className="py-3 font-normal">Quête</th>
                  <th scope="col" className="py-3 text-right font-normal">Jours réussis</th>
                </tr>
              </thead>
              <tbody>
                {details.dailyTasks.map((task) => (
                  <tr key={task.taskId} className="border-b border-line last:border-0">
                    <td className="py-3 pr-3 break-words">{task.name}</td>
                    {/* Jours réussis sur jours comptés (décision 16). */}
                    <td className="py-3 text-right font-semibold tabular-nums">
                      {task.done}/{task.counted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {details.weeklyTasks.length === 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Quêtes de la semaine</h2>
          <p className="text-muted">Aucune quête hebdo cette semaine.</p>
        </section>
      ) : (
        <QuestList
          title="Quêtes de la semaine"
          quests={details.weeklyTasks.map((task) => ({
            id: task.taskId,
            name: task.name,
            state: task.done ? "done" : "missed",
          }))}
        />
      )}

      {details.summary.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">En résumé</h2>
          {details.summary.map((sentence) => (
            <p key={sentence} className="text-muted">
              {sentence}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
