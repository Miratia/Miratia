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

const STATE_STYLES: Record<QuestState, string> = {
  todo: "opacity-80",
  done: "text-green-700 dark:text-green-400",
  missed: "text-red-600 dark:text-red-400",
  tomorrow: "opacity-60",
};

export function QuestList({ title, quests }: { title: string; quests: Quest[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {quests.length === 0 ? (
        <p className="opacity-80">Aucune quête pour l&apos;instant.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {quests.map((quest) => (
            <li
              key={quest.id}
              className="flex items-baseline justify-between gap-3 rounded border border-zinc-400 p-3"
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
