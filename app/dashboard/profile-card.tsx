import { POINTS_PER_LEVEL, getLevel } from "@/lib/level";
import { enterAt } from "./enter";

export function ProfileCard({
  name,
  date,
  totalPoints,
}: {
  name: string;
  // Date du jour, déjà mise en forme (ex. « jeudi 5 novembre »).
  date: string;
  totalPoints: number;
}) {
  const { level, progress } = getLevel(totalPoints);
  const percent = (progress / POINTS_PER_LEVEL) * 100;

  return (
    <section className="flex flex-col gap-10">
      <header {...enterAt(0)} className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-muted first-letter:uppercase">{date}</p>
        <h1 className="text-right text-lg font-semibold break-words">{name}</h1>
      </header>
      <div className="flex flex-col gap-4">
        <div>
          <p {...enterAt(80)} className="text-sm text-muted">
            Niveau
          </p>
          {/* L'apparition est sur ce parent : sur le chiffre lui-même, son
              filtre écraserait le halo du texte brillant. */}
          <div {...enterAt(160, true)}>
            <p className="shine text-[136px] leading-none">{level}</p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-label="Progression vers le niveau suivant"
          aria-valuemin={0}
          aria-valuemax={POINTS_PER_LEVEL}
          aria-valuenow={progress}
          {...enterAt(260)}
          className="h-1 w-full rounded-full bg-line"
        >
          <div
            data-enter-fill=""
            className="h-full rounded-full bg-white shadow-[0_0_12px_rgb(255_255_255/0.6)]"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p {...enterAt(340)} className="text-sm text-muted">
          {progress} sur {POINTS_PER_LEVEL} vers le niveau {level + 1}
        </p>
      </div>
    </section>
  );
}
