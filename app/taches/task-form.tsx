"use client";

import { useActionState } from "react";
import { createTask } from "./actions";
import { DESCRIPTION_MAX, NAME_MAX, WEIGHT_MIN, type Task } from "./rules";

// Styles définis dans app/globals.css (champ en verre, pilule blanche).
export const inputClass = "field";
export const buttonClass = "btn-primary";

// Les trois champs modifiables, communs à la création et à la modification.
export function TaskFields({ task }: { task?: Task }) {
  return (
    <>
      <label className="flex flex-col gap-1">
        Nom
        <input
          name="name"
          type="text"
          maxLength={NAME_MAX}
          required
          defaultValue={task?.name}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1">
        Description (facultative)
        <textarea
          name="description"
          maxLength={DESCRIPTION_MAX}
          rows={2}
          defaultValue={task?.description ?? ""}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1">
        Poids (importance de la tâche)
        <input
          name="weight"
          type="number"
          min={WEIGHT_MIN}
          step={1}
          required
          defaultValue={task?.weight ?? WEIGHT_MIN}
          className={inputClass}
        />
      </label>
    </>
  );
}

export function ErrorMessage({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-red-300">
      {error}
    </p>
  );
}

export function TaskForm() {
  const [error, formAction, pending] = useActionState(createTask, null);

  return (
    <form action={formAction} className="glass flex flex-col gap-4 p-5">
      <h2 className="font-semibold">Nouvelle tâche</h2>
      <TaskFields />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">Type (définitif)</legend>
        <label className="flex items-center gap-3">
          <input
            type="radio"
            name="type"
            value="daily"
            required
            defaultChecked
            className="size-5 accent-white"
          />
          Quotidienne
        </label>
        <label className="flex items-center gap-3">
          <input type="radio" name="type" value="weekly" className="size-5 accent-white" />
          Hebdo
        </label>
      </fieldset>
      <ErrorMessage error={error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Création…" : "Créer la tâche"}
      </button>
    </form>
  );
}
