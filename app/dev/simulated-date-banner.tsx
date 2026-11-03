import Link from "next/link";
import { connection } from "next/server";
import { formatInstant, getNow, getSimulatedOffsetMs } from "@/lib/dates";

// Bandeau affiché en haut de chaque page tant qu'une date est simulée
// (étape 9). Jamais affiché hors développement.
export async function SimulatedDateBanner() {
  if (process.env.NODE_ENV !== "development") return null;
  // Attend une vraie requête : l'heure ne doit pas être figée à l'avance.
  await connection();
  if (getSimulatedOffsetMs() === 0) return null;

  return (
    <div
      role="status"
      className="bg-amber-200 px-4 py-2 text-center text-sm text-zinc-900"
    >
      Date simulée : <strong>{formatInstant(getNow())}</strong> ·{" "}
      <Link href="/dev/date" className="underline">
        Régler
      </Link>
    </div>
  );
}
