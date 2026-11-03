import type { StoredReport } from "@/lib/bilan";
import { QuestList } from "@/app/dashboard/quest-list";
import { LevelAnimation } from "./level-animation";
import { ReportChart } from "./report-chart";

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

// L'écran du bilan, dans l'ordre du cahier : graphique, tableau des
// quotidiennes, hebdo, résumé, points gagnés, barre de niveau.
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
    <div className="flex flex-col gap-8">
      <p className="opacity-80">{weekLabel}</p>

      <ReportChart days={details.days} />

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Quêtes du jour</h2>
        {details.dailyTasks.length === 0 ? (
          <p className="opacity-80">Aucune quête quotidienne cette semaine.</p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-400">
                <th scope="col" className="py-2 font-medium">Quête</th>
                <th scope="col" className="py-2 text-right font-medium">Jours réussis</th>
              </tr>
            </thead>
            <tbody>
              {details.dailyTasks.map((task) => (
                <tr key={task.taskId} className="border-b border-zinc-300 dark:border-zinc-700">
                  <td className="py-2 pr-3 break-words">{task.name}</td>
                  {/* Jours réussis sur jours comptés (décision 16). */}
                  <td className="py-2 text-right tabular-nums">
                    {task.done}/{task.counted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {details.weeklyTasks.length === 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Quêtes de la semaine</h2>
          <p className="opacity-80">Aucune quête hebdo cette semaine.</p>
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
          <h2 className="text-xl font-semibold">En résumé</h2>
          {details.summary.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <p className="text-5xl font-semibold">
          {report.totalScore}
          <span className="text-2xl opacity-80"> / 100</span>
        </p>
        <ul className="flex flex-col gap-1 opacity-80">
          <li>Quêtes du jour : {numberFormat.format(report.dailyScore)} points</li>
          <li>Quêtes de la semaine : {numberFormat.format(report.weeklyScore)} points</li>
        </ul>
        <p className="text-xl">+{report.totalScore} points</p>
      </section>

      <LevelAnimation
        pointsBefore={pointsBefore}
        gained={report.totalScore}
        animate={animate}
      />
    </div>
  );
}
