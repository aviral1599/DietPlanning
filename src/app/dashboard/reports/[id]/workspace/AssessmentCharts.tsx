"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CalcResults } from "@/lib/types";

/** Macro and RDA chart colours from the Figma assessment screen. */
export const CHART = {
  protein: "#0284c7",
  fat: "#c2410c",
  cho: "#7c9a24",
  rda: "#a3a3a3",
  planned: "#7c9a24",
};

/** Donut with the energy target in the middle, plus a legend with grams, kcal and share. */
export function MacroDonut({ results }: { results: CalcResults }) {
  const data = [
    { name: "Protein", m: results.protein, color: CHART.protein },
    { name: "Fat", m: results.fat, color: CHART.fat },
    { name: "Carbohydrate", m: results.cho, color: CHART.cho },
  ];
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative size-[140px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.map((d) => ({ name: d.name, value: d.m.kcal }))}
              dataKey="value"
              nameKey="name"
              innerRadius={46}
              outerRadius={70}
              paddingAngle={2}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => `${v} kcal`} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-medium leading-6 text-np-fg">{results.energy}</span>
          <span className="text-[11px] text-np-muted">kcal/day</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 divide-y divide-np-line">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="size-2 shrink-0 rounded-full" style={{ background: d.color }} />
            <div className="min-w-0 flex-1">
              <div className="text-sm text-np-fg">{d.name}</div>
              <div className="text-xs text-np-muted">
                {d.m.grams} g · {d.m.kcal} kcal
              </div>
            </div>
            <span className="text-sm tabular-nums text-np-fg">{d.m.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Paired horizontal bars, each nutrient scaled to its own max so small values stay readable. */
export function RdaBars({ results }: { results: CalcResults }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4 text-xs text-np-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full" style={{ background: CHART.rda }} />
          RDA (ICMR)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full" style={{ background: CHART.planned }} />
          Planned
        </span>
      </div>
      {results.rdaComparison.map((r) => {
        const max = Math.max(r.rda, r.mrda, 1);
        return (
          <div key={r.nutrient} className="flex items-center gap-4">
            <div className="w-28 shrink-0 text-sm capitalize text-np-fg">{r.nutrient.toLowerCase()}</div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="h-1.5 rounded-full" style={{ width: `${(r.rda / max) * 100}%`, background: CHART.rda }} />
              <div className="h-1.5 rounded-full" style={{ width: `${(r.mrda / max) * 100}%`, background: CHART.planned }} />
            </div>
            <div className="flex w-20 shrink-0 flex-col items-end text-[11px] leading-4 tabular-nums">
              <span className="text-np-muted">
                {r.rda} {r.unit}
              </span>
              <span className="font-medium text-np-fg">
                {r.mrda} {r.unit}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
