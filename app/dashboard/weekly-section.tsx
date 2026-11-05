"use client";

import { useState } from "react";
import { enterAt } from "./enter";
import { QuestList, type Quest } from "./quest-list";

// Les quêtes de la semaine sur le dashboard : sur demande, sauf le dimanche
// où elles s'affichent d'office (décision 10). Affichage seulement : on coche
// uniquement sur l'écran de clôture (décision 8).
export function WeeklySection({
  quests,
  openByDefault,
}: {
  quests: Quest[];
  openByDefault: boolean;
}) {
  const [open, setOpen] = useState(openByDefault);
  // Accueil animé (étape 11) : la liste ouverte d'office suit la pilule.
  // Une fois la pilule utilisée, la liste s'affiche sans délai.
  const [listEnterDelay, setListEnterDelay] = useState(openByDefault ? 720 : undefined);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        {...enterAt(720)}
        onClick={() => {
          setOpen(!open);
          setListEnterDelay(undefined);
        }}
        aria-expanded={open}
        className="glass min-h-11 self-start px-5 text-sm font-semibold"
      >
        {open ? "Masquer la semaine" : "Voir la semaine"}
      </button>
      {open && (
        <QuestList
          title="Quêtes de la semaine"
          quests={quests}
          enterDelay={listEnterDelay}
        />
      )}
    </div>
  );
}
