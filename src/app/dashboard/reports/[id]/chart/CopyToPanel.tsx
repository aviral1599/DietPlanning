"use client";

import { useState } from "react";
import { Check, ChevronDown, TriangleAlert } from "lucide-react";
import { fmtDate } from "@/lib/foodbank/client";
import type { CopyMode } from "@/lib/foodbank/copy";
import { WEEKDAYS, weekdayOf, type ChartDay } from "@/lib/foodbank/engine";
import { MEAL_TIMES, MEAL_TIME_LABELS, type MealTime } from "@/lib/types";

export type CopySource =
  | { kind: "items"; day: number; meal: MealTime; label: string }
  | { kind: "day"; day: number };

export interface CopyOptions {
  days: number[];
  meal: MealTime;
  mode: CopyMode;
  schedule: boolean;
}

export default function CopyToPanel({
  days,
  source,
  onApply,
  onCancel,
}: {
  days: ChartDay[];
  source: CopySource;
  onApply: (opts: CopyOptions) => void;
  onCancel: () => void;
}) {
  const isDay = source.kind === "day";
  const srcDay = days.find((d) => d.day === source.day);
  const [meal, setMeal] = useState<MealTime>(source.kind === "items" ? source.meal : "breakfast");
  const [mode, setMode] = useState<CopyMode>("add");
  const [schedule, setSchedule] = useState(true);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [preset, setPreset] = useState<string | null>(null);

  // Copying a dish to another meal on the same day is fine; a whole day onto itself isn't.
  const selectable = (d: ChartDay) => !(d.day === source.day && (isDay || meal === (source.kind === "items" ? source.meal : null)));
  const toggle = (d: number) => {
    setPreset(null);
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(d)) n.delete(d);
      else n.add(d);
      return n;
    });
  };
  const pick = (name: string, f: (d: ChartDay) => boolean) => {
    setPreset(name);
    setPicked(new Set(days.filter((d) => selectable(d) && f(d)).map((d) => d.day)));
  };
  const weeks: ChartDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const chosen = [...picked].filter((d) => {
    const day = days.find((x) => x.day === d);
    return day && selectable(day);
  });
  const srcWeekday = srcDay ? weekdayOf(srcDay.date) : 0;
  const presets: { name: string; label: string; run: () => void }[] = [
    { name: "all", label: "All days", run: () => pick("all", () => true) },
    { name: "rest", label: "Rest of this week", run: () => pick("rest", (d) => d.day > source.day && Math.floor(d.day / 7) === Math.floor(source.day / 7)) },
    ...(days.length > 7 ? [{ name: "weekday", label: `Every ${WEEKDAYS[srcWeekday]}`, run: () => pick("weekday", (d) => weekdayOf(d.date) === srcWeekday) }] : []),
    {
      name: "clear",
      label: "Clear",
      run: () => {
        setPreset(null);
        setPicked(new Set());
      },
    },
  ];

  return (
    <div className="space-y-5">
      <p className="text-sm text-np-fg">
        {source.kind === "items" ? (
          <>
            Copy <b className="font-medium">{source.label}</b> from {MEAL_TIME_LABELS[source.meal]} on day <b className="font-medium">{source.day + 1}</b>
            {srcDay ? ` (${fmtDate(srcDay.date)})` : ""}.
          </>
        ) : (
          <>
            Copy everything on <b className="font-medium">day {source.day + 1}</b>
            {srcDay ? ` (${fmtDate(srcDay.date, { weekday: "long", day: "numeric", month: "short" })})` : ""} to other days.
          </>
        )}
      </p>

      {!isDay && (
        <label className="block">
          <span className="label">Into which meal</span>
          <span className="relative block">
            <select className="input h-10 appearance-none pr-9" value={meal} onChange={(e) => setMeal(e.target.value as MealTime)}>
              {MEAL_TIMES.map((m) => (
                <option key={m} value={m}>
                  {MEAL_TIME_LABELS[m]}
                  {source.kind === "items" && m === source.meal ? " (same meal)" : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-np-muted" strokeWidth={1.67} />
          </span>
        </label>
      )}

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-np-fg">To which days</span>
          <span className="flex flex-wrap gap-3 text-xs">
            {presets.map((p) => (
              <button
                key={p.name}
                className={`underline-offset-2 transition hover:text-np-fg ${preset === p.name ? "text-np-fg underline" : "text-np-muted"}`}
                onClick={p.run}
              >
                {p.label}
              </button>
            ))}
          </span>
        </div>
        <div className="space-y-3">
          {weeks.map((w, wi) => (
            <div key={wi}>
              {weeks.length > 1 && <div className="mb-1.5 text-xs text-np-subtle">Week {wi + 1}</div>}
              <div className="grid grid-cols-7 gap-2">
                {w.map((d) => {
                  const can = selectable(d);
                  const on = picked.has(d.day) && can;
                  return (
                    <button
                      key={d.day}
                      disabled={!can}
                      aria-pressed={on}
                      onClick={() => toggle(d.day)}
                      title={can ? fmtDate(d.date) : "This is the source"}
                      className={`flex h-14 flex-col items-center justify-center rounded-xl border text-sm leading-5 transition ${
                        on
                          ? "border-np-primary bg-np-primary text-white"
                          : can
                            ? "border-np-line bg-white text-np-fg hover:border-np-muted"
                            : "cursor-not-allowed border-dashed border-np-line text-np-subtle"
                      }`}
                    >
                      <span>{WEEKDAYS[weekdayOf(d.date)]}</span>
                      <span className={`text-xs ${on ? "text-white/70" : can ? "text-np-muted" : "text-np-subtle"}`}>{Number(d.date.slice(8, 10))}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isDay ? (
        <div className="space-y-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-np-fg">
            <input type="checkbox" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} className="size-4 rounded accent-np-primary" />
            Also copy exercise, supplements, water and meal times
          </label>
          <p className="flex items-start gap-2 rounded-xl bg-np-pending-bg px-3 py-2.5 text-xs text-np-pending-fg">
            <TriangleAlert className="mt-px size-3.5 shrink-0" strokeWidth={1.67} />
            This replaces every meal on the chosen days. You can undo it straight after.
          </p>
        </div>
      ) : (
        <div role="radiogroup" aria-label="How to copy" className="grid grid-cols-2 gap-2">
          {(
            [
              ["add", "Add to what\u2019s there"],
              ["replace", "Replace that meal"],
            ] as const
          ).map(([m, label]) => {
            const on = mode === m;
            return (
              <button
                key={m}
                role="radio"
                aria-checked={on}
                onClick={() => setMode(m)}
                className={`flex h-11 items-center gap-2.5 rounded-xl border px-3 text-left text-sm text-np-fg transition ${on ? "border-np-fg" : "border-np-line hover:border-np-muted"}`}
              >
                <span
                  className={`flex size-4 shrink-0 items-center justify-center rounded-full ${on ? "bg-np-primary text-white" : "border border-np-line bg-white"}`}
                  aria-hidden="true"
                >
                  {on && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pb-2 pt-1">
        <button className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn-primary" disabled={!chosen.length} onClick={() => onApply({ days: chosen, meal, mode, schedule })}>
          {chosen.length ? `Copy to ${chosen.length} day${chosen.length > 1 ? "s" : ""}` : "Choose days"}
        </button>
      </div>
    </div>
  );
}
