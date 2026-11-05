import type { CSSProperties } from "react";

// Apparition d'un élément du dashboard après l'accueil animé (étape 11).
// Pose un repère data-enter et le délai de l'élément ; sans accueil, ces
// attributs n'ont aucun effet (voir app/globals.css).
// slow : durée plus longue, pour le grand chiffre du niveau.
export function enterAt(delayMs: number, slow = false) {
  return {
    "data-enter": slow ? "slow" : "",
    style: { "--enter-delay": `${delayMs}ms` } as CSSProperties,
  };
}
