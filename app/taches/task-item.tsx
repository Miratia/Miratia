"use client";

import { useActionState, useState } from "react";
import { archiveTask, updateTask } from "./actions";
import { ErrorMessage, TaskFields, buttonClass } from "./task-form";
import type { ActionResult, Task } from "./rules";

export function TaskItem({ task }: { task: Task }) {
  const [editing, setEditing] = useState(false);

  // Après une modification réussie, on referme le formulaire.
  const [editError, editAction, editPending] = useActionState(
    async (previous: ActionResult, formData: FormData) => {
      const result = await updateTask(task.id, previous, formData);
      if (result === null) setEditing(false);
      return result;
    },
    null,
  );

  const [archiveError, archiveAction, archivePending] = useActionState(
    archiveTask.bind(null, task.id),
    null,
  );

  if (editing) {
    return (
      <li className="py-4">
        <form action={editAction} className="flex flex-col gap-3">
          <TaskFields task={task} />
          <ErrorMessage error={editError} />
          <div className="flex items-center gap-6">
            <button type="submit" disabled={editPending} className={buttonClass}>
              {editPending ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="text-muted underline underline-offset-4"
            >
              Annuler
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold break-words">{task.name}</span>
        <span className="shrink-0 text-sm text-muted">poids {task.weight}</span>
      </div>
      {task.description && (
        <p className="text-sm break-words text-muted">{task.description}</p>
      )}
      <ErrorMessage error={archiveError} />
      <div className="flex gap-6 text-sm">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-11 underline underline-offset-4"
        >
          Modifier
        </button>
        <form
          action={archiveAction}
          onSubmit={(event) => {
            const ok = window.confirm(
              `Archiver « ${task.name} » ? C'est définitif : la tâche ne pourra pas être restaurée.`,
            );
            if (!ok) event.preventDefault();
          }}
        >
          <button
            type="submit"
            disabled={archivePending}
            className="min-h-11 text-muted underline underline-offset-4"
          >
            {archivePending ? "Archivage…" : "Archiver"}
          </button>
        </form>
      </div>
    </li>
  );
}
