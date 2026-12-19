"use client";

import { Icon } from "@/components/foodbank/CalendarIcons";
import { DietMark, Meter } from "@/components/foodbank/ui";
import { formatPortion } from "@/lib/foodbank/bank";
import { fmtDate } from "@/lib/foodbank/client";
import { dayTotals, mealTotals, type ChartDay, type ChartTargets } from "@/lib/foodbank/engine";
import type { Dish } from "@/lib/foodbank/types";
import { MEAL_TIMES, MEAL_TIME_LABELS, type MealTime } from "@/lib/types";

export interface CellRef {
  day: number;
  meal: MealTime;
  /** Set when a single dish in the cell is selected (for copy). */
  uid?: string;
}

export default function WeekGrid({
  days,
  index,
  targets,
  mealTimes,
  selected,
  pendingCells,
  onSelect,
  onRegenerateDay,
  onMealTimeChange,
  busyDay,
}: {
  days: ChartDay[];
  index: Record<string, Dish>;
  targets: ChartTargets;
  mealTimes: Record<MealTime, string>;
  selected: CellRef | null;
  pendingCells: Set<string>;
  onSelect: (c: CellRef) => void;
  onRegenerateDay: (day: number) => void;
  onMealTimeChange?: (meal: MealTime, time: string) => void;
  busyDay?: number | null;
}) {
  const meals = MEAL_TIMES.filter((m) => (targets.slotShare?.[m] ?? 0) > 0 || days.some((d) => d.meals[m]?.length));

  return (
    <div className="overflow-x-auto rounded-[20px] bg-white">
      <table className="w-full min-w-[1080px] table-fixed border-collapse text-xs">
        <colgroup>
          <col style={{ width: 112 }} />
          {days.map((d) => (
            <col key={d.day} />
          ))}
        </colgroup>
        <thead>
          <tr className="bg-np-fill">
            <th className="sticky left-0 z-10 border-b border-r border-np-line bg-np-fill px-2 py-2 text-left text-xs font-medium text-np-muted">
              Meal
            </th>
            {days.map((d) => (
              <th key={d.day} className="border-b border-r border-np-line px-2 py-2 text-left align-top last:border-r-0">
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <div className="text-xs font-medium text-np-muted">Day {d.day + 1}</div>
                    <div className="text-sm font-medium text-np-fg">{fmtDate(d.date)}</div>
                  </div>
                  <button
                    className="rounded-lg px-1.5 py-0.5 text-sm text-np-subtle hover:bg-np-fill hover:text-np-fg disabled:animate-spin"
                    title="Regenerate this day (locked dishes stay)"
                    aria-label={`Regenerate day ${d.day + 1}`}
                    disabled={busyDay === d.day}
                    onClick={() => onRegenerateDay(d.day)}
                  >
                    <Icon name="refresh" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {meals.map((m) => (
            <tr key={m}>
              <th className="sticky left-0 z-10 border-b border-r border-np-line bg-white px-2 py-2 text-left align-top">
                <div className="text-[13px] font-medium text-np-fg">{MEAL_TIME_LABELS[m]}</div>
                {onMealTimeChange ? (
                  <input
                    type="time"
                    value={mealTimes[m] ?? ""}
                    onChange={(e) => onMealTimeChange(m, e.target.value)}
                    className="mt-0.5 w-[88px] rounded border border-transparent bg-transparent px-0.5 text-[11px] text-np-subtle hover:border-np-line focus:border-np-primary focus:outline-none"
                    aria-label={`${MEAL_TIME_LABELS[m]} time`}
                  />
                ) : (
                  <div className="text-[11px] text-np-subtle">{mealTimes[m]}</div>
                )}
                <div className="mt-0.5 text-[10px] text-np-subtle">~{Math.round(targets.kcal * (targets.slotShare?.[m] ?? 0))} kcal</div>
              </th>
              {days.map((d) => {
                const items = d.meals[m] ?? [];
                const isSel = selected?.day === d.day && selected?.meal === m;
                const pending = pendingCells.has(`${d.day}:${m}`);
                const k = mealTotals(items, index).kcal;
                return (
                  <td
                    key={d.day}
                    onClick={() => onSelect({ day: d.day, meal: m })}
                    className={`relative cursor-pointer border-b border-r border-np-line p-1.5 align-top transition last:border-r-0 ${
                      isSel ? "bg-np-lime/40 ring-2 ring-inset ring-np-primary" : "hover:bg-np-fill"
                    }`}
                  >
                    {pending && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-np-amber ring-2 ring-white" title="Client change request pending" />
                    )}
                    <div className="flex flex-col gap-1">
                      {items.map((it) => {
                        const dish = index[it.dishId];
                        if (!dish) return <span key={it.uid} className="text-red-500">Missing dish</span>;
                        return (
                          <div
                            key={it.uid}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelect({ day: d.day, meal: m, uid: it.uid });
                            }}
                            className={`rounded-lg border px-1.5 py-1 leading-tight ${
                              isSel && selected?.uid === it.uid
                                ? "border-np-primary bg-white ring-2 ring-np-primary/30"
                                : it.by === "client"
                                  ? "border-blue-200 bg-blue-50"
                                  : "border-np-line bg-white"
                            }`}
                          >
                            <div className="flex items-start gap-1">
                              <span className="mt-0.5"><DietMark dish={dish} size={9} /></span>
                              <span className="line-clamp-2 font-medium text-np-fg">{dish.name}</span>
                              {it.locked && <span className="ml-auto text-np-muted" title="Locked"><Icon name="lock" className="h-3 w-3" /></span>}
                            </div>
                            <div className="pl-3.5 text-[10px] text-np-subtle">{formatPortion(dish, it.units)}</div>
                            {(it.alts ?? []).map((a, i) => {
                              const ad = index[a.dishId];
                              return ad ? (
                                <div key={i} className="mt-0.5 border-t border-dashed border-np-line pl-3.5 pt-0.5 text-[10px] text-np-muted">
                                  <span className="font-medium uppercase text-np-subtle">or</span> {ad.name}{" "}
                                  <span className="text-np-subtle">· {formatPortion(ad, a.units)}</span>
                                </div>
                              ) : null;
                            })}
                          </div>
                        );
                      })}
                      {items.length === 0 ? (
                        <span className="py-2 text-center text-[11px] text-np-subtle">+ add</span>
                      ) : (
                        <span className="text-right text-[10px] tabular-nums text-np-subtle">{Math.round(k)} kcal</span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-np-fill">
            <th className="sticky left-0 z-10 border-r border-np-line bg-np-fill px-2 py-2 text-left text-xs font-medium text-np-muted">
              Day total
            </th>
            {days.map((d) => {
              const t = dayTotals(d, index);
              return (
                <td key={d.day} className="space-y-1.5 border-r border-np-line px-2 py-2 last:border-r-0">
                  <Meter compact label="kcal" value={t.kcal} target={targets.kcal} unit="" />
                  <Meter compact label="Protein" value={t.protein} target={targets.protein} unit="g" mode="min" />
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
