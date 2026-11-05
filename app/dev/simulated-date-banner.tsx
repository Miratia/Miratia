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
      className="border-b border-(--glass-edge) bg-(--glass-fill) px-4 py-2 text-center text-sm backdrop-blur-xl"
    >
      Date simulée : <strong>{formatInstant(getNow())}</strong> ·{" "}
      <Link href="/dev/date" className="underline underline-offset-4">
        Régler
      </Link>
    </div>
  );
}
