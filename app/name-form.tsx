"use client";

import { useActionState } from "react";
import { saveDisplayName } from "./actions";

export function NameForm() {
  const [error, formAction, pending] = useActionState(saveDisplayName, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        Comment veux-tu t&apos;appeler ?
        <input
          name="name"
          type="text"
          maxLength={40}
          required
          className="rounded border border-zinc-400 bg-transparent px-3 py-2"
        />
      </label>
      {error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-foreground px-3 py-2 text-background disabled:opacity-50"
      >
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
