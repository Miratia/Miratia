// Styles partagés. Dans un fichier à part, sans "use client", pour pouvoir les
// utiliser dans une page serveur.

// Lien présenté comme un bouton.
export const buttonLinkClass =
  "rounded bg-foreground px-3 py-2 text-center text-background";

// Mêmes valeurs que dans app/taches/task-form.tsx (fichier client).
export const serverButtonClass =
  "rounded bg-foreground px-3 py-2 text-background disabled:opacity-50";
export const serverInputClass =
  "rounded border border-zinc-400 bg-transparent px-3 py-2";
