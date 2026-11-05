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
          className="field"
        />
      </label>
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary"
      >
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
