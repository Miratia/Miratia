import { POINTS_PER_LEVEL, getLevel } from "@/lib/level";

export function ProfileCard({
  name,
  totalPoints,
}: {
  name: string;
  totalPoints: number;
}) {
  const { level, progress } = getLevel(totalPoints);
  const percent = (progress / POINTS_PER_LEVEL) * 100;

  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-3xl font-semibold">{name}</h1>
      <p className="text-lg">Niveau {level}</p>
      <div
        role="progressbar"
        aria-label="Progression vers le niveau suivant"
        aria-valuemin={0}
        aria-valuemax={POINTS_PER_LEVEL}
        aria-valuenow={progress}
        className="h-3 w-full overflow-hidden rounded-full bg-zinc-300 dark:bg-zinc-700"
      >
        <div className="h-full bg-foreground" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm opacity-80">
        {progress} / {POINTS_PER_LEVEL} vers le niveau {level + 1}
      </p>
    </section>
  );
}
