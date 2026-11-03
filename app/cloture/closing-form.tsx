"use client";

import { useActionState, useState } from "react";
import { closeDay } from "./actions";
import { ErrorMessage, buttonClass } from "@/app/taches/task-form";

export type ClosingTask = { id: string; name: string; description: string | null };

export function ClosingForm({ tasks }: { tasks: ClosingTask[] }) {
  const [error, formAction, pending] = useActionState(closeDay, null);
  // Premier clic : on demande confirmation. Le second envoie (décision 9).
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Quêtes du jour</h2>
        {tasks.length === 0 ? (
          <p className="opacity-80">Aucune quête quotidienne aujourd&apos;hui.</p>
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

      <ErrorMessage error={error} />

      {confirming ? (
        <div className="flex flex-col gap-3 rounded border border-zinc-400 p-3">
          <p>
            Cette clôture est définitive : les quêtes non cochées compteront
            comme ratées. Continuer ?
          </p>
          <div className="flex gap-3">
            <button type="submit" disabled={pending} className={buttonClass}>
              {pending ? "Clôture…" : "Confirmer"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className="underline"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={buttonClass}
        >
          Clôturer ma journée
        </button>
      )}
    </form>
  );
}
