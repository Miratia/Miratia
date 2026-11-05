import { enterAt } from "./enter";

export type QuestState = "todo" | "done" | "missed" | "tomorrow";

export type Quest = { id: string; name: string; state: QuestState };

const STATE_LABELS: Record<QuestState, string> = {
  todo: "à faire",
  done: "réussie",
  missed: "ratée",
  // Tâche créée après la clôture du jour : elle compte à partir de demain
  // (décision 3).
  tomorrow: "dès demain",
};

// Une seule couleur : le blanc. Le mot affiché distingue les états.
const STATE_STYLES: Record<QuestState, string> = {
  todo: "text-muted",
  done: "font-semibold",
  missed: "text-muted",
  tomorrow: "text-muted",
};

export function QuestList({
  title,
  quests,
  enterDelay,
}: {
  title: string;
  quests: Quest[];
  // Accueil animé (étape 11) : délai d'apparition du panneau, en ms. Les
  // quêtes suivent à +100 ms, puis +60 ms chacune. Absent : pas d'apparition.
  enterDelay?: number;
}) {
  const enter = (ms: number) => (enterDelay === undefined ? {} : enterAt(enterDelay + ms));

  return (
    <section className="flex flex-col gap-3">
      <h2 {...enter(0)} className="font-semibold">
        {title}
      </h2>
      {quests.length === 0 ? (
        <p {...enter(0)} className="text-muted">
          Aucune quête pour l&apos;instant.
        </p>
      ) : (
        <ul {...enter(0)} className="glass divide-y divide-line px-5">
          {quests.map((quest, index) => (
            <li
              key={quest.id}
              {...enter(100 + index * 60)}
              className="flex items-baseline justify-between gap-3 py-4"
            >
              <span className="break-words">{quest.name}</span>
              <span className={`shrink-0 text-sm ${STATE_STYLES[quest.state]}`}>
                {STATE_LABELS[quest.state]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
