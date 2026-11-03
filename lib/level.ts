// 100 points cumulés = un niveau. Seul le total de points est stocké.

export const POINTS_PER_LEVEL = 100;

export function getLevel(totalPoints: number) {
  return {
    // Partie entière de (total ÷ 100) + 1 : on commence au niveau 1.
    level: Math.floor(totalPoints / POINTS_PER_LEVEL) + 1,
    // Le reste de la division : les points vers le niveau suivant.
    progress: totalPoints % POINTS_PER_LEVEL,
  };
}

// Niveau avant et après un gain de points, pour l'animation du bilan.
// Une semaine rapporte au plus 100 points : on franchit au plus un niveau.
export function getLevelChange(pointsBefore: number, gained: number) {
  const before = getLevel(pointsBefore);
  const after = getLevel(pointsBefore + gained);
  return { before, after, levelUp: after.level > before.level };
}
