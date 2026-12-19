"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, ArrowUp, ClipboardPaste, Copy, Lock, LockOpen, Minus, Plus, X } from "lucide-react";
import DishDetail from "@/components/foodbank/DishDetail";
import DishPicker from "@/components/foodbank/DishPicker";
import { Chip, DietMark, MacroLine, Meter } from "@/components/foodbank/ui";
import { formatPortion, scaled, snapUnits } from "@/lib/foodbank/bank";
import { describeRequest } from "@/lib/foodbank/changes";
import { fmtDate } from "@/lib/foodbank/client";
import {
  matchedUnits,
  MAX_ALTS,
  mealTotals,
  newUid,
  suggestSwaps,
  type PlanAlt,
  type ChartDay,
  type ChartPrefs,
  type ChartProfile,
  type ChartTargets,
  type PlanItem,
} from "@/lib/foodbank/engine";
import type { Dish } from "@/lib/foodbank/types";
import { MEAL_TIME_LABELS, type MealTime } from "@/lib/types";

export interface PendingRequest {
  id: string;
  chartId: string;
  day: number;
  meal: string;
  action: string;
  scope: string;
  fromItem: PlanItem | null;
  toItem: PlanItem | null;
  note: string;
  clientName: string;
  createdAt: string;
}

export default function MealEditor({
  day,
  meal,
  allDays,
  index,
  choices,
  pool,
  profile,
  prefs,
  targets,
  mealTime,
  pending,
  onChange,
  onResolve,
  onClose,
  onCopyTo,
  pasteLabel,
  onPaste,
}: {
  day: ChartDay;
  meal: MealTime;
  allDays: ChartDay[];
  index: Record<string, Dish>;
  /** What the client ticked: `${day}:${uid}` → 0 main, 1.. alternative. */
  choices: Record<string, number>;
  pool: Dish[]; // dishes that fit the client's profile
  profile: ChartProfile;
  prefs: ChartPrefs;
  targets: ChartTargets;
  mealTime?: string;
  pending: PendingRequest[];
  onChange: (items: PlanItem[]) => void;
  onResolve: (id: string, decision: "approve" | "reject", note: string) => void;
  onClose: () => void;
  /** Open the "copy to other days / meals" dialog for these items. */
  onCopyTo?: (items: PlanItem[]) => void;
  /** What's on the clipboard (e.g. "Poha + 1 more"), if anything. */
  pasteLabel?: string | null;
  onPaste?: () => void;
}) {
  const items = day.meals[meal] ?? [];
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<string | null>(null);
  const [adding, setAdding] = useState(items.length === 0);
  const [altFor, setAltFor] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({});

  const target = targets.kcal * (targets.slotShare?.[meal] ?? 0);
  const tot = mealTotals(items, index);

  const suggestions = useMemo(
    () => (swapFor ? suggestSwaps(allDays, day.day, meal, swapFor, profile, prefs, pool, 8, index) : []),
    [swapFor, allDays, day.day, meal, profile, prefs, pool, index]
  );

  const update = (uid: string, patch: Partial<PlanItem>) =>
    onChange(items.map((i) => (i.uid === uid ? { ...i, ...patch, by: i.by === "auto" ? "coach" : i.by } : i)));

  // Alternatives ("have this OR that"): portion sized to match the main dish's energy.
  const altUnits = (alt: Dish, it: PlanItem) => {
    const main = index[it.dishId];
    const kcal = main ? main.perUnit.kcal * it.units : 0;
    return matchedUnits(alt, kcal) ?? (alt.perUnit.kcal > 0 && kcal > 0 ? snapUnits(alt, kcal / alt.perUnit.kcal) : alt.unit.default);
  };
  const setAlts = (it: PlanItem, alts: PlanAlt[]) => update(it.uid, { alts: alts.length ? alts : undefined });
  const makeMain = (it: PlanItem, i: number) => {
    const alts = [...(it.alts ?? [])];
    const [picked] = alts.splice(i, 1, { dishId: it.dishId, units: it.units });
    update(it.uid, { dishId: picked.dishId, units: picked.units, alts });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
        <div className="min-w-0">
          <div className="text-xs text-np-muted">
            Day {day.day + 1} · {fmtDate(day.date)}
          </div>
          <div className="mt-0.5 text-lg font-semibold tracking-tight text-np-fg">
            {MEAL_TIME_LABELS[meal]} {mealTime && <span className="text-sm font-normal text-np-muted">at {mealTime}</span>}
          </div>
        </div>
        <button
          onClick={onClose}
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-np-fill text-np-fg transition hover:bg-np-neutral"
          aria-label="Close editor"
        >
          <X size={16} strokeWidth={1.67} />
        </button>
      </div>
      {(onCopyTo || (pasteLabel && onPaste)) && (
        <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
          {onCopyTo && items.length > 0 && (
            <button className="btn-secondary h-8 gap-1.5 px-3 text-xs" onClick={() => onCopyTo(items)} title="Copy this meal to other days or meals">
              <Copy size={14} strokeWidth={1.67} /> Copy meal to…
            </button>
          )}
          {pasteLabel && onPaste && (
            <button className="btn-secondary h-8 gap-1.5 px-3 text-xs" onClick={onPaste} title="Paste copied dishes into this meal (⌘V)">
              <ClipboardPaste size={14} strokeWidth={1.67} /> Paste {pasteLabel}
            </button>
          )}
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5 pt-1">
        {target > 0 && <Meter label="Meal energy" value={tot.kcal} target={target} unit=" kcal" />}

        {pending.map((r) => (
          <div key={r.id} className="rounded-2xl bg-np-pending-bg p-4 text-sm">
            <div className="text-xs font-medium text-np-pending-fg">Client request · {r.clientName}</div>
            <div className="mt-1 font-medium text-np-fg">{describeRequest(r, index)}</div>
            {r.note && <div className="mt-1 text-np-neutral-fg">“{r.note}”</div>}
            <input
              className="input mt-3 h-9 py-1.5 text-xs"
              placeholder="Optional note to client"
              value={rejectNote[r.id] ?? ""}
              onChange={(e) => setRejectNote({ ...rejectNote, [r.id]: e.target.value })}
            />
            <div className="mt-3 flex gap-2">
              <button className="btn-primary h-8 px-3 text-xs" onClick={() => onResolve(r.id, "approve", rejectNote[r.id] ?? "")}>
                Approve & apply
              </button>
              <button className="btn-secondary h-8 px-3 text-xs" onClick={() => onResolve(r.id, "reject", rejectNote[r.id] ?? "")}>
                Decline
              </button>
            </div>
          </div>
        ))}

        <ul className="space-y-2">
          {items.map((it) => {
            const d = index[it.dishId];
            if (!d) return null;
            const n = scaled(d.perUnit, it.units);
            return (
              <li key={it.uid} className={`rounded-2xl border p-3 ${it.by === "client" ? "border-blue-200 bg-blue-50/40" : "border-np-line bg-white"}`}>
                <div className="flex items-start gap-2">
                  <span className="mt-1"><DietMark dish={d} /></span>
                  <button className="min-w-0 flex-1 text-left" onClick={() => setDetailFor(detailFor === it.uid ? null : it.uid)}>
                    <div className="text-sm font-medium text-np-fg">{d.name}</div>
                    <div className="mt-0.5 text-xs"><MacroLine kcal={n.kcal} protein={n.protein} carbs={n.carbs} fat={n.fat} /></div>
                  </button>
                  {onCopyTo && (
                    <button
                      className="flex size-7 items-center justify-center rounded-md text-np-subtle transition hover:bg-np-fill hover:text-np-fg"
                      onClick={() => onCopyTo([it])}
                      title="Copy this dish to other days or meals"
                      aria-label={`Copy ${d.name} to other days or meals`}
                    >
                      <Copy size={15} strokeWidth={1.67} />
                    </button>
                  )}
                  <button
                    className={`flex size-7 items-center justify-center rounded-md transition ${it.locked ? "bg-np-lime text-np-lime-fg" : "text-np-subtle hover:bg-np-fill hover:text-np-fg"}`}
                    onClick={() => update(it.uid, { locked: !it.locked })}
                    title={it.locked ? "Locked — kept when regenerating" : "Lock this dish"}
                    aria-label={it.locked ? "Unlock dish" : "Lock dish"}
                  >
                    {it.locked ? <Lock size={15} strokeWidth={1.67} /> : <LockOpen size={15} strokeWidth={1.67} />}
                  </button>
                  <button
                    className="flex size-7 items-center justify-center rounded-md text-np-subtle transition hover:bg-red-50 hover:text-red-600"
                    onClick={() => onChange(items.filter((i) => i.uid !== it.uid))}
                    aria-label={`Remove ${d.name}`}
                    title="Remove"
                  >
                    <X size={15} strokeWidth={1.67} />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="inline-flex h-8 items-center overflow-hidden rounded-lg border border-np-line bg-white">
                    <button
                      className="flex h-full w-8 items-center justify-center text-np-neutral-fg hover:bg-np-fill disabled:opacity-30"
                      disabled={it.units <= d.unit.min}
                      onClick={() => update(it.uid, { units: snapUnits(d, it.units - d.unit.step) })}
                      aria-label="Decrease portion"
                    >
                      <Minus size={14} strokeWidth={1.67} />
                    </button>
                    <span className="min-w-[92px] px-2 text-center text-xs font-medium text-np-fg">{formatPortion(d, it.units)}</span>
                    <button
                      className="flex h-full w-8 items-center justify-center text-np-neutral-fg hover:bg-np-fill disabled:opacity-30"
                      disabled={it.units >= d.unit.max}
                      onClick={() => update(it.uid, { units: snapUnits(d, it.units + d.unit.step) })}
                      aria-label="Increase portion"
                    >
                      <Plus size={14} strokeWidth={1.67} />
                    </button>
                  </div>
                  <button
                    className={`btn h-8 gap-1.5 px-3 text-xs ${swapFor === it.uid ? "bg-np-primary text-white" : "bg-np-fill text-np-fg hover:bg-np-neutral"}`}
                    onClick={() => setSwapFor(swapFor === it.uid ? null : it.uid)}
                  >
                    <ArrowLeftRight size={14} strokeWidth={1.67} /> Swap
                  </button>
                </div>
                {swapFor === it.uid && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestions.length === 0 && <span className="text-xs text-np-muted">No close alternatives for this profile.</span>}
                    {suggestions.map((s) => {
                      const sd = index[s.dishId];
                      return (
                        <Chip
                          key={s.dishId}
                          tone="brand"
                          onClick={() => {
                            update(it.uid, { dishId: s.dishId, units: s.units, locked: false });
                            setSwapFor(null);
                          }}
                        >
                          {sd?.name} · {sd ? formatPortion(sd, s.units) : ""} <span className="opacity-60">· {s.kcal} kcal · {s.reason}</span>
                        </Chip>
                      );
                    })}
                  </div>
                )}
                {(it.alts ?? []).map((a, ai) => {
                  const ad = index[a.dishId];
                  if (!ad) return null;
                  const an = scaled(ad.perUnit, a.units);
                  return (
                    <div key={`${a.dishId}-${ai}`} className="mt-2 rounded-xl bg-np-page p-2.5">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 rounded-md bg-np-neutral px-1.5 py-0.5 text-[10px] font-medium uppercase text-np-neutral-fg">or</span>
                        <span className="mt-1"><DietMark dish={ad} /></span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-np-fg">{ad.name}</div>
                          <div className="mt-0.5 text-xs"><MacroLine kcal={an.kcal} protein={an.protein} carbs={an.carbs} fat={an.fat} /></div>
                        </div>
                        <button
                          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-np-neutral-fg transition hover:bg-white hover:text-np-fg"
                          onClick={() => makeMain(it, ai)}
                          title="Make this the main choice (counted in totals)"
                        >
                          <ArrowUp size={13} strokeWidth={1.67} /> Main
                        </button>
                        <button
                          className="flex size-7 items-center justify-center rounded-md text-np-subtle transition hover:bg-red-50 hover:text-red-600"
                          onClick={() => setAlts(it, (it.alts ?? []).filter((_, j) => j !== ai))}
                          aria-label={`Remove option ${ad.name}`}
                        >
                          <X size={14} strokeWidth={1.67} />
                        </button>
                      </div>
                      <div className="mt-2 inline-flex h-7 items-center overflow-hidden rounded-lg border border-np-line bg-white">
                        <button
                          className="flex h-full w-7 items-center justify-center text-np-neutral-fg hover:bg-np-fill disabled:opacity-30"
                          disabled={a.units <= ad.unit.min}
                          onClick={() => setAlts(it, (it.alts ?? []).map((x, j) => (j === ai ? { ...x, units: snapUnits(ad, x.units - ad.unit.step) } : x)))}
                          aria-label="Decrease option portion"
                        >
                          <Minus size={13} strokeWidth={1.67} />
                        </button>
                        <span className="min-w-[84px] px-2 text-center text-[11px] font-medium text-np-fg">{formatPortion(ad, a.units)}</span>
                        <button
                          className="flex h-full w-7 items-center justify-center text-np-neutral-fg hover:bg-np-fill disabled:opacity-30"
                          disabled={a.units >= ad.unit.max}
                          onClick={() => setAlts(it, (it.alts ?? []).map((x, j) => (j === ai ? { ...x, units: snapUnits(ad, x.units + ad.unit.step) } : x)))}
                          aria-label="Increase option portion"
                        >
                          <Plus size={13} strokeWidth={1.67} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {(it.alts?.length ?? 0) > 0 && choices[`${day.day}:${it.uid}`] !== undefined && (
                  <div className="mt-2 text-xs text-blue-700">
                    ✓ Client had:{" "}
                    <b>
                      {(() => {
                        const c = choices[`${day.day}:${it.uid}`];
                        const id = c === 0 ? it.dishId : it.alts?.[c - 1]?.dishId;
                        return (id && index[id]?.name) ?? "—";
                      })()}
                    </b>
                  </div>
                )}
                {(it.alts?.length ?? 0) < MAX_ALTS && altFor !== it.uid && (
                  <button
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-np-neutral-fg transition hover:text-np-fg"
                    onClick={() => setAltFor(it.uid)}
                  >
                    <Plus size={13} strokeWidth={1.67} /> Add option (or…)
                  </button>
                )}
                {altFor === it.uid && (
                  <div className="mt-2 rounded-xl border border-np-line p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-np-fg">Option instead of {d.name}</span>
                      <button className="text-np-muted hover:text-np-fg" onClick={() => setAltFor(null)}>Close</button>
                    </div>
                    <DishPicker
                      dishes={pool.filter((x) => x.id !== it.dishId && !(it.alts ?? []).some((a) => a.dishId === x.id))}
                      meal={meal}
                      roles={[d.role]}
                      remainingKcal={n.kcal}
                      actionLabel="Add option"
                      onPick={(alt) => {
                        setAlts(it, [...(it.alts ?? []), { dishId: alt.id, units: altUnits(alt, it) }]);
                        setAltFor(null);
                      }}
                      maxHeight="16rem"
                    />
                  </div>
                )}
                {detailFor === it.uid && (
                  <div className="mt-3 rounded-xl bg-np-page p-3">
                    <DishDetail variant="coach" dish={d} units={it.units} onUseNew={(newId) => update(it.uid, { dishId: newId })} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div>
          {!adding ? (
            <button className="btn-secondary h-10 w-full rounded-xl" onClick={() => setAdding(true)}>
              <Plus size={16} strokeWidth={1.67} /> Add from food bank
            </button>
          ) : (
            <div className="rounded-2xl border border-np-line p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-sm font-medium text-np-fg">Add from food bank</div>
                {items.length > 0 && (
                  <button className="text-xs text-np-muted hover:text-np-fg" onClick={() => setAdding(false)}>
                    Close
                  </button>
                )}
              </div>
              <DishPicker
                dishes={pool}
                meal={meal}
                remainingKcal={Math.max(0, target - tot.kcal)}
                inMeal={items.map((i) => i.dishId)}
                onPick={(dish, units) => onChange([...items, { uid: newUid(), dishId: dish.id, units, by: "coach" }])}
                onUseNew={(newId, units) => onChange([...items, { uid: newUid(), dishId: newId, units, by: "coach" }])}
                maxHeight="22rem"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
