"use client";

import { useActionState, useState } from "react";
import { ErrorMessage, buttonClass } from "@/app/taches/task-form";
import type { ActionResult } from "@/app/taches/rules";
import type { CatchUpTask } from "@/lib/pending";

export type ClosingTask = CatchUpTask;

type Action = (previous: ActionResult, formData: FormData) => Promise<ActionResult>;

// L'écran de clôture, partagé par le soir (/cloture) et le rattrapage
// (/rattrapage), qui ajoute le bouton « Passer ».
export function ClosingForm({
  title,
  tasks,
  submitLabel,
  closeAction,
  skipAction,
}: {
  title: string;
  tasks: ClosingTask[];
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

  return (
    <form action={closeFormAction} className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        {tasks.length === 0 ? (
          <p className="opacity-80">Aucune quête quotidienne.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="flex items-start gap-3 rounded border border-zinc-400 p-3">
                  <input
                    type="checkbox"
                    name="done"
                    value={task.id}
                    className="mt-1 size-4 shrink-0"
                  />
                  <span className="flex flex-col gap-1">
                    <span className="break-words">{task.name}</span>
                    {task.description && (
                      <span className="text-sm break-words opacity-80">
                        {task.description}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ErrorMessage error={closeError ?? skipError} />

      {confirming ? (
        <div className="flex flex-col gap-3 rounded border border-zinc-400 p-3">
          <p>
            {confirming === "close"
              ? "Cette clôture est définitive : les quêtes non cochées compteront comme ratées. Continuer ?"
              : "Passer ce rappel clôture la journée avec toutes ses quêtes ratées. C'est définitif. Continuer ?"}
          </p>
          <div className="flex gap-3">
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
              className="underline"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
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
              className="underline"
            >
              Passer
            </button>
          )}
        </div>
      )}
    </form>
  );
}
