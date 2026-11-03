"use client";

// Graphique du bilan : quotidiennes réussies chaque jour, du lundi au dimanche.
// Recharts dessine dans le navigateur, d'où "use client".

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDay, formatWeekdayShort } from "@/lib/dates";
import type { ReportDetails } from "@/lib/report";

type Point = {
  date: string;
  label: string;
  // null : jour non compté (aucune clôture), pas de barre.
  done: number | null;
};

function plural(count: number): string {
  return `${count} quête${count > 1 ? "s" : ""} réussie${count > 1 ? "s" : ""}`;
}

// Nom du jour sous l'axe : plus pâle pour un jour non compté.
function DayTick({
  x,
  y,
  payload,
  points,
}: {
  x?: number;
  y?: number;
  payload?: { value: string; index: number };
  points: Point[];
}) {
  const point = points[payload?.index ?? 0];
  return (
    <text
      x={x}
      y={(y ?? 0) + 14}
      textAnchor="middle"
      fill="currentColor"
      opacity={point?.done === null ? 0.4 : 0.8}
      fontSize={12}
    >
      {payload?.value}
    </text>
  );
}

function DayTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Point }[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded border border-zinc-400 bg-background px-3 py-2 text-sm">
      <p className="font-medium">{formatDay(point.date)}</p>
      <p className="opacity-80">
        {point.done === null ? "Jour non compté" : plural(point.done)}
      </p>
    </div>
  );
}

export function ReportChart({ days }: { days: ReportDetails["days"] }) {
  const points: Point[] = days.map((day) => ({
    date: day.date,
    label: formatWeekdayShort(day.date),
    done: day.counted ? day.done : null,
  }));
  const max = Math.max(1, ...days.map((day) => day.done));

  // Description lue par les lecteurs d'écran, à la place du dessin.
  const description = points
    .map((p) => `${formatDay(p.date)} : ${p.done === null ? "non compté" : p.done}`)
    .join(", ");

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xl font-semibold">Quêtes du jour réussies</figcaption>
      <div role="img" aria-label={`Quêtes du jour réussies par jour. ${description}.`}>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={points} margin={{ top: 20, right: 8, bottom: 4, left: -24 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "var(--chart-grid)" }}
              interval={0}
              tick={<DayTick points={points} />}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, max]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "currentColor", opacity: 0.6, fontSize: 12 }}
            />
            <Tooltip
              content={<DayTooltip />}
              cursor={{ fill: "var(--chart-grid)", opacity: 0.5 }}
            />
            <Bar
              dataKey="done"
              fill="var(--chart-bar)"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="done"
                position="top"
                fill="currentColor"
                fontSize={12}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
