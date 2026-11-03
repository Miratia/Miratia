"use client";

import { useActionState } from "react";
import { ErrorMessage, buttonClass } from "@/app/taches/task-form";
import { discoverReport, skipReport } from "./actions";

// « Voyons le bilan de ta semaine » : découvrir ou passer. Dans les deux cas,
// le bilan est calculé et ses points ajoutés.
export function ReportIntro({ weekLabel }: { weekLabel: string }) {
  const [discoverError, discoverAction, discoverPending] = useActionState(
    discoverReport,
    null,
  );
  const [skipError, skipAction, skipPending] = useActionState(skipReport, null);
  const pending = discoverPending || skipPending;

  return (
    <form className="flex flex-col gap-6">
      <p className="text-2xl font-semibold">Voyons le bilan de ta semaine</p>
      <p className="opacity-80">{weekLabel}</p>
      <ErrorMessage error={discoverError ?? skipError} />
      <div className="flex flex-col gap-3">
        <button
          type="submit"
          formAction={discoverAction}
          disabled={pending}
          className={buttonClass}
        >
          {discoverPending ? "Calcul…" : "Découvrir mon bilan"}
        </button>
        <button
          type="submit"
          formAction={skipAction}
          disabled={pending}
          className="underline"
        >
          {skipPending ? "Calcul…" : "Passer"}
        </button>
      </div>
      <p className="text-sm opacity-80">
        Si tu passes, les points sont quand même ajoutés. Tu pourras revoir ce
        bilan avec « Dernier bilan ».
      </p>
    </form>
  );
}
