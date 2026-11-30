"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Search, SlidersHorizontal } from "lucide-react";
import { sizeFor, TAG_FILTERS } from "@/components/foodbank/DishPicker";
import { formatPortion, INGREDIENT_MAP, scaled } from "@/lib/foodbank/bank";
import { CUISINE_SHORT, ROLE_LABELS, type Cuisine, type Dish, type DishRole, type DishTag } from "@/lib/foodbank/types";
import type { MealTime } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { DishLead, FilterChip, rowBox } from "./controls";
import DishDetail from "./DishDetail";

/**
 * The food bank search in the request and add sheets, in the portal style:
 * search field, category chips, count with "More filters", dish rows with
 * "Choose" (the picked dish stays in the list with a black border and a tick)
 * and "Show more". Searches, filters, sorts and sizes portions exactly like
 * the shared DishPicker.
 */
export default function DishPicker({
  dishes,
  meal,
  roles,
  remainingKcal,
  pickedId,
  onPick,
  actionLabel = "Choose",
}: {
  dishes: Dish[];
  meal?: MealTime;
  roles?: DishRole[];
  /** Energy left to fill in the meal; used to rank and pre-size portions. */
  remainingKcal?: number;
  /** The dish picked so far, shown ticked in the list. */
  pickedId?: string;
  onPick: (dish: Dish, units: number) => void;
  actionLabel?: string;
}) {
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState<DishRole[]>(roles ?? []);
  const [cuisineF, setCuisineF] = useState<Cuisine[]>([]);
  const [tagF, setTagF] = useState<string[]>([]);
  const [mealOnly, setMealOnly] = useState(!!meal);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(40);
  const filtersId = useId();
  const chipRow = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  // Row to focus after "Show more": the first new one. The button itself has moved 40 rows
  // down by then, so keeping the focus there would make the next Tab skip the new rows.
  const focusRow = useRef<number | null>(null);
  useEffect(() => {
    if (focusRow.current === null) return;
    list.current?.children[focusRow.current]?.querySelector<HTMLElement>("button")?.focus();
    focusRow.current = null;
  }, [limit]);

  // The category chips scroll sideways. A category that starts picked (Swap > Browse picks the
  // dish's own) can sit past the right edge, so bring it into view once.
  useEffect(() => {
    const row = chipRow.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chip) return;
    const overflow = chip.getBoundingClientRect().right - (row.getBoundingClientRect().right - 16);
    if (overflow > 0) row.scrollLeft += overflow;
  }, []);

  // Same rules as the shared DishPicker. Teas, coffees and other drinks can be added to any meal by hand.
  const suits = (d: Dish) => !meal || !mealOnly || d.slots.includes(meal) || d.role === "beverage";

  const availableRoles = useMemo(() => {
    const s = new Set<DishRole>();
    dishes.forEach((d) => suits(d) && s.add(d.role));
    return Array.from(s);
  }, [dishes, meal, mealOnly]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = dishes.filter((d) => {
      if (!suits(d)) return false;
      if (roleF.length && !roleF.includes(d.role) && !(d.fills ?? []).some((r) => roleF.includes(r))) return false;
      if (cuisineF.length && !cuisineF.includes(d.cuisine)) return false;
      for (const t of tagF) {
        if (!d.allTags.includes(t as DishTag)) return false;
      }
      if (terms.length) {
        const hay = `${d.name} ${d.local ?? ""} ${d.region ?? ""} ${d.cuisine} ${ROLE_LABELS[d.role]} ${Object.keys(d.ingredients)
          .map((k) => INGREDIENT_MAP[k]?.name ?? k)
          .join(" ")}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    if (remainingKcal && remainingKcal > 0) {
      // closest default-portion energy to the remaining gap first
      list.sort(
        (a, b) =>
          Math.abs(a.perUnit.kcal * a.unit.default - remainingKcal) - Math.abs(b.perUnit.kcal * b.unit.default - remainingKcal)
      );
    } else {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [dishes, q, roleF, cuisineF, tagF, meal, mealOnly, remainingKcal]);

  const cuisines = Object.keys(CUISINE_SHORT) as Cuisine[];
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const extraFilters = cuisineF.length + tagF.length;

  return (
    <div className="flex flex-col gap-4">
      {/* No focus ring: the field takes the focus when the add sheet opens, and the caret shows it. */}
      <label className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[var(--customer-fill-subtle)] px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" strokeWidth={2.5} aria-hidden="true" />
        <input
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] leading-5 text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Search dishes or ingredients — e.g. paneer, ragi, dosa"
          aria-label="Search dishes or ingredients"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(40);
          }}
          // autoFocus covers "Browse the full food bank"; data-autofocus lets SheetFrame focus it when the sheet opens.
          autoFocus
          data-autofocus
        />
      </label>

      {availableRoles.length > 0 && (
        <div ref={chipRow} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {availableRoles.map((r) => (
            <FilterChip key={r} on={roleF.includes(r)} onClick={() => setRoleF(toggle(roleF, r))}>
              {ROLE_LABELS[r]}
            </FilterChip>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <p className="min-w-0 text-[12px] leading-4 text-muted-foreground">
            {results.length} dish{results.length === 1 ? "" : "es"}
            {remainingKcal && remainingKcal > 0 ? ` · sorted by fit for ~${Math.round(remainingKcal)} kcal` : ""}
          </p>
          <Button variant="subtle" size="sm" aria-expanded={filtersOpen} aria-controls={filtersId} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal aria-hidden="true" />
            More filters{extraFilters > 0 ? ` (${extraFilters})` : ""}
          </Button>
        </div>
        {filtersOpen && (
          <div id={filtersId} className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              {cuisines.map((c) => (
                <FilterChip key={c} on={cuisineF.includes(c)} onClick={() => setCuisineF(toggle(cuisineF, c))}>
                  {CUISINE_SHORT[c]}
                </FilterChip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TAG_FILTERS.map((t) => (
                <FilterChip key={t.value} on={tagF.includes(t.value)} onClick={() => setTagF(toggle(tagF, t.value))}>
                  {t.label}
                </FilterChip>
              ))}
            </div>
            {meal && (
              <label className="flex cursor-pointer items-center gap-2.5 text-[14px] leading-5">
                <Checkbox
                  checked={mealOnly}
                  onCheckedChange={(v) => setMealOnly(v === true)}
                  className="h-5 w-5 rounded-[5px] border-[var(--customer-control-border)] shadow-none data-[state=checked]:border-primary [&_svg]:h-3 [&_svg]:w-3 [&_svg]:[stroke-width:3.5]"
                />
                Only dishes suited to this meal
              </label>
            )}
          </div>
        )}
      </div>

      <ul ref={list} className="flex flex-col gap-1.5">
        {results.slice(0, limit).map((d) => {
          const units = sizeFor(d, remainingKcal);
          const n = scaled(d.perUnit, units);
          const picked = pickedId === d.id;
          const expanded = open === d.id;
          return (
            <li key={d.id} className={cn(rowBox(picked), "px-3 py-2.5")}>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : d.id)}
                  className="flex min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <DishLead
                    dish={d}
                    truncate
                    name={
                      <>
                        {d.name}
                        {d.custom && (
                          <span className="ml-1.5 rounded bg-[var(--customer-sky-bg)] px-1 text-[10px] font-normal text-[var(--customer-sky-fg)]">custom</span>
                        )}
                      </>
                    }
                    detail={
                      <span className="tabular-nums">
                        {formatPortion(d, units)} · <span className="font-medium text-foreground">{Math.round(n.kcal)}</span> kcal · P {Math.round(n.protein)}g ·{" "}
                        {CUISINE_SHORT[d.cuisine]}
                      </span>
                    }
                  />
                </button>
                <button
                  type="button"
                  aria-label={`${actionLabel} ${d.name}`}
                  aria-pressed={picked}
                  onClick={() => onPick(d, units)}
                  className={cn(
                    picked
                      ? "flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      : buttonVariants({ variant: "outline", size: "sm" })
                  )}
                >
                  {picked ? <Check className="size-2.5" strokeWidth={3.6} aria-hidden="true" /> : actionLabel}
                </button>
              </div>
              {expanded && (
                <div className="mt-3 border-t border-muted pt-3">
                  <DishDetail dish={d} units={units} />
                </div>
              )}
            </li>
          );
        })}
        {results.length === 0 && <li className="py-8 text-center text-[14px] leading-5 text-[var(--customer-text-subtle)]">No dishes match these filters.</li>}
      </ul>
      {results.length > limit && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            focusRow.current = limit;
            setLimit(limit + 40);
          }}
        >
          Show more
        </Button>
      )}
    </div>
  );
}
