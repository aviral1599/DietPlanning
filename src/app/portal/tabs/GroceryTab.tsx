"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ORDER } from "@/components/foodbank/GroceryList";
import { fmtDate } from "@/lib/foodbank/client";
import { groceryList } from "@/lib/foodbank/engine";
import type { ChartDTO } from "@/lib/foodbank/server";
import type { Dish } from "@/lib/foodbank/types";
import GroceryRow from "../grocery/GroceryRow";
import ScreenHeader from "../shell/ScreenHeader";
import SectionCard from "../shell/SectionCard";
import { WeekChips } from "../ui/week-chips";

const rank = (c: string) => (ORDER.includes(c) ? ORDER.indexOf(c) : ORDER.length);

/**
 * Grocery (Figma node 2005:5436): the week's shopping list by category, from
 * the same groceryList() and category order as the coach's list. Ticks stay
 * on this device under the same key as before, so earlier ticks carry over.
 */
export default function GroceryTab({ chart, index }: { chart: ChartDTO; index: Record<string, Dish> }) {
  const weeks = Math.max(1, Math.ceil(chart.days.length / 7));
  const [week, setWeek] = useState(0);
  const slice = useMemo(() => chart.days.slice(week * 7, week * 7 + 7), [chart.days, week]);
  const list = useMemo(() => groceryList(slice, index), [slice, index]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  // Set by a tap, so only the client's own ticks are written back (not the load below).
  const tapped = useRef(false);

  const key = `nutriplan:grocery:${chart.id}:${chart.version}:w${week}`;
  useEffect(() => {
    try {
      setChecked(JSON.parse(localStorage.getItem(key) ?? "{}"));
    } catch {
      setChecked({});
    }
  }, [key]);
  // Saved after the render, from the ticks React settled on, so quick taps in a row all count.
  useEffect(() => {
    if (!tapped.current) return;
    tapped.current = false;
    try {
      localStorage.setItem(key, JSON.stringify(checked));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }, [checked, key]);
  const toggle = (k: string) => {
    tapped.current = true;
    setChecked((c) => ({ ...c, [k]: !c[k] }));
  };

  const cats = Object.keys(list).sort((a, b) => rank(a) - rank(b));
  const total = cats.reduce((s, c) => s + list[c].length, 0);
  const done = cats.reduce((s, c) => s + list[c].filter((l) => checked[l.key]).length, 0);

  return (
    <div className="tracking-[-0.04em]">
      <ScreenHeader
        title="Grocery list"
        subtitle={slice.length > 0 ? `${fmtDate(slice[0].date)} – ${fmtDate(slice[slice.length - 1].date)}` : undefined}
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-4">
        <WeekChips count={weeks} value={week} onChange={setWeek} />
        {slice.length > 0 && (
          <p className="text-[12px] leading-4 tracking-[-0.04em] text-muted-foreground">
            <span className="font-medium text-foreground">{done}</span>/{total} ticked
          </p>
        )}
      </div>

      <div className="mt-4 space-y-3 px-4 pt-1">
        {cats.map((c) => (
          <SectionCard key={c} heading={c}>
            <ul>
              {list[c].map((l, i) => (
                <GroceryRow key={l.key} name={l.name} amount={l.display} checked={!!checked[l.key]} divider={i > 0} onToggle={() => toggle(l.key)} />
              ))}
            </ul>
          </SectionCard>
        ))}
      </div>

      <p className="mt-4 px-4 pt-1 text-[12px] leading-4 tracking-[-0.04em] text-[var(--customer-text-subtle)]">
        Quantities are raw weights for one person, rounded. Salt and water are not listed.
      </p>
    </div>
  );
}
