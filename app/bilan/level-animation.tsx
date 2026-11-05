"use client";

import { useEffect, useState } from "react";
import { POINTS_PER_LEVEL, getLevelChange } from "@/lib/level";

// Les étapes de l'animation :
// start : progression d'avant ; fill : la barre se remplit ;
// reset : niveau franchi, la barre repart de 0 (sans animation) ;
// final : progression d'après.
type Phase = "start" | "fill" | "reset" | "final";

const FILL_MS = 1000;

// Barre de niveau du bilan. animate = true juste après « Découvrir mon
// bilan » ; sinon (« Dernier bilan »), elle s'affiche directement à sa
// valeur finale.
export function LevelAnimation({
  pointsBefore,
  gained,
  animate,
}: {
  pointsBefore: number;
  gained: number;
  animate: boolean;
}) {
  const { before, after, levelUp } = getLevelChange(pointsBefore, gained);
  const [phase, setPhase] = useState<Phase>(animate ? "start" : "final");

  useEffect(() => {
    if (!animate) return;
    // Appareil réglé pour réduire les animations : valeur finale tout de suite.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps: [Phase, number][] = reduce
      ? [["final", 0]]
      : levelUp
        ? [
            ["fill", 400],
            ["reset", 400 + FILL_MS + 300],
            ["final", 400 + FILL_MS + 350],
          ]
        : [
            ["fill", 400],
            ["final", 400 + FILL_MS],
          ];
    const timers = steps.map(([next, delay]) => setTimeout(() => setPhase(next), delay));
    return () => timers.forEach(clearTimeout);
  }, [animate, levelUp]);

  const width = {
    start: before.progress,
    fill: levelUp ? POINTS_PER_LEVEL : after.progress,
    reset: 0,
    final: after.progress,
  }[phase];
  const shown = phase === "reset" || phase === "final" ? after : before;
  // Le chiffre suit la barre : celui d'avant, puis 100 si le cap est franchi,
  // puis celui d'après.
  const progressText =
    phase === "start"
      ? before.progress
      : phase === "fill" && levelUp
        ? POINTS_PER_LEVEL
        : after.progress;

  return (
    <section className="flex flex-col items-center gap-4 text-center">
      <p className="text-lg font-semibold">Niveau {shown.level}</p>
      <div
        role="progressbar"
        aria-label="Progression vers le niveau suivant"
        aria-valuemin={0}
        aria-valuemax={POINTS_PER_LEVEL}
        // Les lecteurs d'écran reçoivent directement la valeur finale.
        aria-valuenow={after.progress}
        className="h-1 w-full rounded-full bg-line"
      >
        <div
          className={`h-full rounded-full bg-white shadow-[0_0_12px_rgb(255_255_255/0.6)] ${phase === "reset" ? "" : "transition-[width] ease-out"}`}
          style={{
            width: `${(width / POINTS_PER_LEVEL) * 100}%`,
            transitionDuration: phase === "reset" ? "0ms" : `${FILL_MS}ms`,
          }}
        />
      </div>
      <p className="text-sm text-muted">
        {progressText} sur {POINTS_PER_LEVEL} vers le niveau {shown.level + 1}
      </p>
      {levelUp && (phase === "reset" || phase === "final") && (
        <p role="status" className="shine text-3xl">
          Niveau supérieur !
        </p>
      )}
    </section>
  );
}
