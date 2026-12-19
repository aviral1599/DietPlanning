"use client";

import { useMemo } from "react";
import { ChevronDown, Plus, RefreshCw, X } from "lucide-react";
import {
  ComprehensiveRow,
  DescriptiveItem,
  DistributiveMenu,
  FoodGroup,
  FOOD_GROUP_LABELS,
  FOOD_GROUP_ORDER,
  MealTime,
  MEAL_TIMES,
  MEAL_TIME_LABELS,
  MenuPlan,
} from "@/lib/types";
import { EXCHANGE_UNITS } from "@/lib/exchange-data";
import { buildComprehensive, buildDistributive } from "@/lib/planner";
import { round } from "@/lib/nutrition";
import type { LoadedReport } from "./ReportWorkspace";

/* ---------- shared styles (Figma: Exchange menu) ---------- */

/** Olive meter fill used for on-target bars and the meal-energy bars. */
const OLIVE = "bg-[#7b8f26]";

/** Small number box in tables: 36 tall, radius 12; zero values read as muted. */
const numBox = (value: number, width = "w-[72px]") =>
  `${width} h-9 rounded-xl border border-np-line bg-white px-2.5 text-sm tabular-nums outline-none transition focus:border-np-fg ${
    value ? "text-np-fg" : "text-np-subtle"
  }`;

const TH = "h-10 whitespace-nowrap border-b border-np-line px-3 text-xs font-medium text-np-muted first:pl-6 last:pr-6";
const TD = "border-b border-np-line px-3 py-2 text-sm text-np-fg first:pl-6 last:pr-6";

function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-6 pb-4 pt-6">
      <div>
        <h3 className="text-base font-medium text-np-fg">{title}</h3>
        <p className="mt-1 text-sm text-np-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function MenuTab({
  report,
  onMenuChange,
  onSave,
  saving,
}: {
  report: LoadedReport;
  onMenuChange: (m: MenuPlan) => void;
  onSave: (m: MenuPlan) => void;
  saving: boolean;
}) {
  const menu = report.menuPlan;
  const target = report.results;

  // Comprehensive is authoritative for exchange counts. Derive alloc map.
  const alloc = useMemo(() => {
    const m = {} as Record<FoodGroup, number>;
    for (const g of FOOD_GROUP_ORDER) m[g] = 0;
    menu.comprehensive?.forEach((r) => (m[r.group] = r.exchanges));
    return m;
  }, [menu.comprehensive]);

  function setExchanges(group: FoodGroup, value: number) {
    const nextAlloc = { ...alloc, [group]: Math.max(0, value) };
    const { rows, totals } = buildComprehensive(nextAlloc);
    onMenuChange({ ...menu, comprehensive: rows, totals });
  }

  function redistribute() {
    const distributive = buildDistributive(alloc);
    onMenuChange({ ...menu, distributive });
  }

  function setDistCell(group: FoodGroup, meal: MealTime, value: number) {
    const distributive: DistributiveMenu = {
      ...menu.distributive,
      [group]: { ...menu.distributive[group], [meal]: Math.max(0, value) },
    };
    onMenuChange({ ...menu, distributive });
  }

  function updateDescriptive(items: DescriptiveItem[]) {
    onMenuChange({ ...menu, descriptive: items });
  }

  const totals = menu.totals ?? { energy: 0, protein: 0, fat: 0, cho: 0 };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Comprehensive menu */}
        <section className="card overflow-hidden">
          <CardHeader
            title="Comprehensive menu"
            description="Exchanges by food group"
            action={
              <button className="btn-secondary h-8 px-3" onClick={redistribute}>
                <RefreshCw className="size-4" strokeWidth={1.67} />
                Auto-distribute across meals
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${TH} text-left`}>Food group</th>
                  <th className={`${TH} text-left`}>Exchanges</th>
                  <th className={`${TH} text-right`}>Energy (kcal)</th>
                  <th className={`${TH} text-right`}>Protein (g)</th>
                  <th className={`${TH} text-right`}>Fat (g)</th>
                  <th className={`${TH} text-right`}>CHO (g)</th>
                </tr>
              </thead>
              <tbody>
                {(menu.comprehensive ?? []).map((r: ComprehensiveRow) => {
                  const muted = r.exchanges ? "" : "text-np-subtle";
                  return (
                    <tr key={r.group}>
                      <td className={`${TD} whitespace-nowrap ${muted}`}>{FOOD_GROUP_LABELS[r.group]}</td>
                      <td className={TD}>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`${FOOD_GROUP_LABELS[r.group]} exchanges`}
                          className={numBox(r.exchanges)}
                          value={r.exchanges}
                          onChange={(e) => setExchanges(r.group, Number(e.target.value))}
                        />
                      </td>
                      <td className={`${TD} text-right tabular-nums ${muted}`}>{r.energy}</td>
                      <td className={`${TD} text-right tabular-nums ${muted}`}>{r.protein}</td>
                      <td className={`${TD} text-right tabular-nums ${muted}`}>{r.fat}</td>
                      <td className={`${TD} text-right tabular-nums ${muted}`}>{r.cho}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-np-page font-medium">
                  <td className="px-3 py-3 pl-6 text-sm">Total</td>
                  <td className="px-3 py-3"></td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">{totals.energy}</td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">{totals.protein}</td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">{totals.fat}</td>
                  <td className="px-3 py-3 pr-6 text-right text-sm tabular-nums">{totals.cho}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Right column: planned vs target, energy by meal */}
        <div className="flex flex-col gap-6">
          <section className="card p-6">
            <h3 className="text-base font-medium text-np-fg">Planned vs target</h3>
            <p className="mt-1 text-sm text-np-muted">Within 10% of the target counts as on target</p>
            <div className="mt-4 flex flex-col gap-4">
              <TargetMeter label="Energy" target={target.energy} planned={totals.energy} unit="kcal" />
              <TargetMeter label="Protein" target={target.protein?.grams ?? 0} planned={totals.protein} unit="g" />
              <TargetMeter label="Fat" target={target.fat?.grams ?? 0} planned={totals.fat} unit="g" />
              <TargetMeter label="Carbohydrate" target={target.cho?.grams ?? 0} planned={totals.cho} unit="g" />
            </div>
          </section>
          <MealEnergy menuPlan={menu} />
        </div>
      </div>

      {/* Distributive menu */}
      <section className="card overflow-hidden">
        <CardHeader
          title="Distributive menu"
          description="Exchanges across meal times. Each row's total should match the comprehensive menu."
        />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={`${TH} text-left`}>Food group</th>
                {MEAL_TIMES.map((m) => (
                  <th key={m} className={`${TH} text-left`}>
                    {MEAL_TIME_LABELS[m]}
                  </th>
                ))}
                <th className={`${TH} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {FOOD_GROUP_ORDER.map((g) => {
                const rowTotal = MEAL_TIMES.reduce((s, m) => s + (menu.distributive?.[g]?.[m] ?? 0), 0);
                const mismatch = Math.abs(rowTotal - alloc[g]) > 0.01;
                return (
                  <tr key={g}>
                    <td className={`${TD} whitespace-nowrap`}>{FOOD_GROUP_LABELS[g]}</td>
                    {MEAL_TIMES.map((m) => {
                      const v = menu.distributive?.[g]?.[m] ?? 0;
                      return (
                        <td key={m} className={TD}>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            aria-label={`${FOOD_GROUP_LABELS[g]}, ${MEAL_TIME_LABELS[m]}`}
                            className={numBox(v, "w-16")}
                            value={v}
                            onChange={(e) => setDistCell(g, m, Number(e.target.value))}
                          />
                        </td>
                      );
                    })}
                    <td
                      className={`${TD} text-right font-medium tabular-nums ${mismatch ? "text-red-600" : ""}`}
                      title={mismatch ? `Should total ${alloc[g]}` : ""}
                    >
                      {round(rowTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="px-6 py-4 text-xs text-np-muted">
          Totals in red don&apos;t match the prescribed exchanges above. Use Auto-distribute or adjust cells.
        </p>
      </section>

      {/* Descriptive menu */}
      <DescriptiveEditor items={menu.descriptive ?? []} onChange={updateDescriptive} />

      <div className="flex justify-end">
        <button className="btn-primary" disabled={saving} onClick={() => onSave(menu)}>
          {saving ? "Saving…" : "Save menu plan"}
        </button>
      </div>
    </div>
  );
}

/** One row of "Planned vs target": label, planned / target, a meter and the difference. */
function TargetMeter({
  label,
  target,
  planned,
  unit,
}: {
  label: string;
  target: number;
  planned: number;
  unit: string;
}) {
  const diff = planned - target;
  const pct = target > 0 ? Math.abs(diff / target) : 0;
  const ok = pct <= 0.1;
  const fill = target > 0 ? Math.min(planned / target, 1) : 0;
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-np-muted">{label}</span>
        <span className="text-sm font-medium tabular-nums text-np-fg">
          {planned}
          <span className="text-xs font-normal text-np-muted">
            {" "}
            /{target} {unit}
          </span>
        </span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-np-fill">
        <div className={`h-full rounded-full ${ok ? OLIVE : "bg-np-amber"}`} style={{ width: `${fill * 100}%` }} />
      </div>
      <div className={`mt-1.5 text-xs ${ok ? "text-np-lime-fg" : "text-np-pending-fg"}`}>
        {sign}
        {round(Math.abs(diff))} {unit} · {ok ? "on target" : "adjust"}
      </div>
    </div>
  );
}

/** Energy per meal time from the distributive exchanges, as horizontal bars. */
function MealEnergy({ menuPlan }: { menuPlan: MenuPlan }) {
  const dist = menuPlan.distributive;
  const rows = MEAL_TIMES.map((m: MealTime) => {
    let energy = 0;
    for (const g of FOOD_GROUP_ORDER) energy += (dist?.[g]?.[m] ?? 0) * EXCHANGE_UNITS[g].energy;
    return { meal: MEAL_TIME_LABELS[m], kcal: round(energy) };
  });
  const max = Math.max(1, ...rows.map((r) => r.kcal));
  const total = round(rows.reduce((s, r) => s + r.kcal, 0));
  return (
    <section className="card p-6">
      <h3 className="text-base font-medium text-np-fg">Energy distribution by meal</h3>
      <p className="mt-1 text-sm text-np-muted">kcal from the exchanges at each meal time</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {rows.map((r) => (
          <div key={r.meal} className="grid grid-cols-[104px_minmax(0,1fr)_72px] items-center gap-3 text-sm">
            <span className="truncate text-np-fg">{r.meal}</span>
            <div className="h-2">
              {r.kcal > 0 && (
                <div
                  className={`h-full min-w-2 rounded-full ${OLIVE}`}
                  style={{ width: `${(r.kcal / max) * 100}%` }}
                />
              )}
            </div>
            <span className="text-right text-xs tabular-nums text-np-fg">{r.kcal} kcal</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-between border-t border-np-line pt-3 text-sm">
        <span className="text-np-fg">Total</span>
        <span className="font-medium tabular-nums text-np-fg">{total} kcal</span>
      </div>
    </section>
  );
}

function DescriptiveEditor({
  items,
  onChange,
}: {
  items: DescriptiveItem[];
  onChange: (items: DescriptiveItem[]) => void;
}) {
  const update = (id: string, patch: Partial<DescriptiveItem>) =>
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  const remove = (id: string) => onChange(items.filter((it) => it.id !== id));

  const add = () =>
    onChange([
      ...items,
      {
        id: `d${Date.now()}`,
        mealTime: "breakfast",
        recipe: "",
        ingredients: "",
        group: "",
        exchanges: 0,
        energy: 0,
        protein: 0,
        fat: 0,
        cho: 0,
      },
    ]);

  const textBox =
    "h-9 w-full min-w-[10rem] rounded-xl border border-np-line bg-white px-2.5 text-sm text-np-fg outline-none transition focus:border-np-fg";

  return (
    <section className="card overflow-hidden">
      <CardHeader
        title="Descriptive menu"
        description="Recipes and timing"
        action={
          <button className="btn-secondary h-8 px-3" onClick={add}>
            <Plus className="size-4" strokeWidth={1.67} />
            Add row
          </button>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${TH} text-left`}>Meal</th>
              <th className={`${TH} text-left`}>Recipe</th>
              <th className={`${TH} text-left`}>Ingredients</th>
              <th className={`${TH} text-left`}>Energy</th>
              <th className={`${TH} text-left`}>P</th>
              <th className={`${TH} text-left`}>F</th>
              <th className={`${TH} text-left`}>CHO</th>
              <th className={TH}>
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td className={`${TD} w-px`}>
                  <label className="relative flex w-40 items-center">
                    <select
                      className="h-9 w-full appearance-none rounded-xl border border-np-line bg-white pl-2.5 pr-8 text-sm text-np-fg outline-none transition focus:border-np-fg"
                      aria-label="Meal time"
                      value={it.mealTime}
                      onChange={(e) => update(it.id, { mealTime: e.target.value as MealTime })}
                    >
                      {MEAL_TIMES.map((m) => (
                        <option key={m} value={m}>
                          {MEAL_TIME_LABELS[m]}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-np-muted" strokeWidth={1.67} />
                  </label>
                </td>
                <td className={TD}>
                  <input
                    className={textBox}
                    aria-label="Recipe"
                    value={it.recipe}
                    onChange={(e) => update(it.id, { recipe: e.target.value })}
                  />
                </td>
                <td className={TD}>
                  <input
                    className={textBox}
                    aria-label="Ingredients"
                    value={it.ingredients}
                    onChange={(e) => update(it.id, { ingredients: e.target.value })}
                  />
                </td>
                {(["energy", "protein", "fat", "cho"] as const).map((k) => (
                  <td key={k} className={`${TD} w-px`}>
                    <input
                      type="number"
                      aria-label={k}
                      className={numBox(it[k], "w-[76px]")}
                      value={it[k]}
                      onChange={(e) => update(it.id, { [k]: Number(e.target.value) })}
                    />
                  </td>
                ))}
                <td className={`${TD} w-px`}>
                  <button
                    className="flex size-7 items-center justify-center rounded-full text-np-muted transition hover:bg-np-fill hover:text-red-600"
                    onClick={() => remove(it.id)}
                    aria-label="Remove row"
                    title="Remove row"
                  >
                    <X className="size-4" strokeWidth={1.67} />
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td className={`${TD} text-center text-np-muted`} colSpan={8}>
                  No recipe rows yet. Click &ldquo;Add row&rdquo; or recalculate to auto-draft.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
