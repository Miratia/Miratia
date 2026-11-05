import { Suspense } from "react";
import { LoadingIndicator } from "@/app/loading-indicator";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  formatInstant,
  getNow,
  getSimulatedOffsetMs,
  toLocalDateTimeInput,
} from "@/lib/dates";
import {
  serverButtonClass as buttonClass,
  serverInputClass as inputClass,
} from "@/app/bilan/styles";
import { addOneDay, backToPresent, goTo } from "./actions";

// Pas de renvoi vers le bilan ou le rattrapage ici : il faut pouvoir changer
// de date même quand quelque chose est en attente.
async function DateSettings() {
  // Attend une vraie requête : l'heure ne doit pas être figée à l'avance.
  await connection();

  const now = getNow();
  const simulated = getSimulatedOffsetMs() !== 0;
  // Les premiers caractères de l'adresse Supabase, pour vérifier qu'on est
  // bien sur miratia-dev.
  const project =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([a-z0-9]{4})/)?.[1] ?? "?";

  return (
    <>
      <section className="flex flex-col gap-1">
        <p>
          Heure de l&apos;appli : <strong>{formatInstant(now)}</strong>
        </p>
        <p className="text-sm opacity-80">
          {simulated ? `Heure réelle : ${formatInstant(new Date())}` : "Pas de simulation : heure réelle."}
        </p>
        <p className="text-sm opacity-80">
          Base utilisée : {project}… (doit être miratia-dev)
        </p>
      </section>

      <form action={goTo} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          Aller à (heure de Maurice)
          <input
            type="datetime-local"
            name="at"
            required
            defaultValue={toLocalDateTimeInput(now)}
            className={inputClass}
          />
        </label>
        <button type="submit" className={buttonClass}>
          Aller à cette date
        </button>
      </form>

      <div className="flex flex-col gap-3">
        <form action={addOneDay}>
          <button type="submit" className={`${buttonClass} w-full`}>
            +1 jour
          </button>
        </form>
        <form action={backToPresent}>
          <button type="submit" className="underline">
            Revenir au présent
          </button>
        </form>
      </div>

      <p className="text-sm opacity-80">
        Simule seulement vers le futur : la date de création de ton compte et
        la connexion restent à l&apos;heure réelle. Relancer npm run dev remet
        l&apos;heure réelle.
      </p>
    </>
  );
}

export default function DevDatePage() {
  // Hors développement (Vercel, Production comme Preview) : page introuvable.
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-semibold">Date simulée</h1>
        <Link href="/" className="underline">
          Accueil
        </Link>
      </div>
      <Suspense fallback={<LoadingIndicator />}>
        <DateSettings />
      </Suspense>
    </main>
  );
}
