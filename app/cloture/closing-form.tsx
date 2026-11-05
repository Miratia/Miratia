"use client";

import { useActionState, useState } from "react";
import { ErrorMessage, buttonClass } from "@/app/taches/task-form";
import type { ActionResult } from "@/app/taches/rules";
import type { ClosingTask, WeeklyTask } from "@/lib/closing";

type Action = (previous: ActionResult, formData: FormData) => Promise<ActionResult>;

function TaskCheckbox({
  task,
  name,
  defaultChecked,
}: {
  task: ClosingTask;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-4 py-4">
        <input
          type="checkbox"
          name={name}
          value={task.id}
          defaultChecked={defaultChecked}
          className="mt-0.5 size-5 shrink-0 accent-white"
        />
        <span className="flex flex-col gap-1">
          <span className="break-words">{task.name}</span>
          {task.description && (
            <span className="text-sm break-words text-muted">{task.description}</span>
          )}
        </span>
      </label>
    </li>
  );
}

// L'écran de clôture, partagé par le soir (/cloture) et le rattrapage
// (/rattrapage), qui ajoute le bouton « Passer ».
export function ClosingForm({
  title,
  tasks,
  weeklyTasks,
  weeklyOpenByDefault,
  announceReport,
  submitLabel,
  closeAction,
  skipAction,
}: {
  title: string;
  tasks: ClosingTask[];
  weeklyTasks: WeeklyTask[];
  // Le dimanche et au rattrapage du dimanche (décision 10).
  weeklyOpenByDefault: boolean;
  // Clôture d'un dimanche : on prévient que le bilan suivra (décision 9).
  announceReport: boolean;
  submitLabel: string;
  closeAction: Action;
  skipAction?: Action;
}) {
  const [closeError, closeFormAction, closePending] = useActionState(closeAction, null);
  const [skipError, skipFormAction, skipPending] = useActionState(
    skipAction ?? closeAction,
    null,
  );
  const pending = closePending || skipPending;
  // Premier clic : on demande confirmation. Le second envoie (décision 9).
  const [confirming, setConfirming] = useState<"close" | "skip" | null>(null);
  // Partie hebdo fermée : rien n'est envoyé, les coches hebdo ne changent pas.
  const [weeklyOpen, setWeeklyOpen] = useState(weeklyOpenByDefault);

  return (
    <form action={closeFormAction} className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{title}</h2>
        {tasks.length === 0 ? (
          <p className="text-muted">Aucune quête quotidienne.</p>
        ) : (
          <ul className="glass divide-y divide-line px-5">
            {tasks.map((task) => (
              <TaskCheckbox key={task.id} task={task} name="done" />
            ))}
          </ul>
        )}
      </section>

      {weeklyTasks.length > 0 && (
        <section className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setWeeklyOpen(!weeklyOpen)}
            aria-expanded={weeklyOpen}
            className="glass min-h-11 self-start px-5 text-sm font-semibold"
          >
            {weeklyOpen ? "Masquer la semaine" : "Voir la semaine"}
          </button>
          {weeklyOpen && (
            <>
              {/* Signale au serveur que la partie hebdo a été envoyée. */}
              <input type="hidden" name="weekly_shown" value="1" />
              <h2 className="font-semibold">Quêtes de la semaine</h2>
              <ul className="glass divide-y divide-line px-5">
                {weeklyTasks.map((task) => (
                  <TaskCheckbox
                    key={task.id}
                    task={task}
                    name="weekly_done"
                    defaultChecked={task.done}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <ErrorMessage error={closeError ?? skipError} />

      {confirming ? (
        <div className="glass flex flex-col gap-4 p-5">
          <p>
            {confirming === "close"
              ? "Cette clôture est définitive : les quêtes non cochées compteront comme ratées. Continuer ?"
              : "Passer ce rappel clôture la journée avec toutes ses quêtes quotidiennes ratées. C'est définitif. Continuer ?"}
            {announceReport && " Le bilan de ta semaine sera ensuite calculé."}
          </p>
          <div className="flex items-center gap-6">
            <button
              type="submit"
              // Pour « Passer », le bouton envoie à l'autre action.
              formAction={confirming === "skip" ? skipFormAction : undefined}
              disabled={pending}
              className={buttonClass}
            >
              {pending ? "Clôture…" : "Confirmer"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(null)}
              className="text-muted underline underline-offset-4"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Ce qui reste vide comptera comme raté. La clôture est définitive.
          </p>
          <button
            type="button"
            onClick={() => setConfirming("close")}
            className={buttonClass}
          >
            {submitLabel}
          </button>
          {skipAction && (
            <button
              type="button"
              onClick={() => setConfirming("skip")}
              className="min-h-11 self-center text-muted underline underline-offset-4"
            >
              Passer
            </button>
          )}
        </div>
      )}
    </form>
  );
}
