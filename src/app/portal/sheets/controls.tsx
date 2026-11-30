"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { formatPortion, scaled, snapUnits } from "@/lib/foodbank/bank";
import type { Dish } from "@/lib/foodbank/types";
import { cn } from "@/lib/utils";
import PortalDietMark from "../today/PortalDietMark";

// Small building blocks of the request and add sheets, after the Figma
// "Customer components" (Radio, Radio row, Dish summary, Dish list row,
// Segmented control, Stepper, Category chip).

/** Muted 12 px heading above a block in a sheet ("Good alternatives", "How to make"). */
export function SheetLabel({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-[12px] leading-4 text-muted-foreground", className)} {...props} />;
}

/** The Figma "Customer/Radio": 16 px circle, black with a white tick when selected. */
export function RadioMark({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full border",
        checked ? "border-primary bg-primary text-primary-foreground" : "border-[var(--customer-control-border)] bg-white",
        className
      )}
    >
      {checked && <Check className="size-2.5" strokeWidth={3.6} />}
    </span>
  );
}

/** Box of a dish or radio row: 12 px radius, grey border, black border and a faint fill when picked. */
export function rowBox(selected: boolean) {
  return cn("rounded-xl border", selected ? "border-primary bg-muted/50" : "border-border bg-white");
}

/** Diet mark, dish name and one muted detail line: the left part of "Dish summary" and "Dish list row". */
export function DishLead({ dish, name, detail, truncate }: { dish: Dish; name?: ReactNode; detail: ReactNode; truncate?: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 gap-2.5">
      <PortalDietMark dish={dish} className="mt-[3px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("block text-[14px] font-medium leading-5", truncate && "truncate")}>{name ?? dish.name}</span>
        <span className={cn("block text-[12px] leading-4 text-muted-foreground", truncate && "truncate")}>{detail}</span>
      </span>
    </span>
  );
}

/** The dish a change is about, on a grey card (Figma "Customer/Dish summary"). */
export function DishSummary({ dish, units }: { dish: Dish; units: number }) {
  return (
    <div className="flex rounded-xl bg-[var(--customer-page)] p-3">
      <DishLead dish={dish} detail={formatPortion(dish, units)} />
    </div>
  );
}

/** Pill-shaped single choice (Figma "Customer/Segmented control"): black segment for the current one. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-[var(--customer-fill-subtle)] p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex h-8 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-[12px] font-medium leading-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A radio button on a bordered row (Figma "Customer/Radio row"). A real radio input underneath.
 * The row is `relative` so the visually hidden input is placed in it and scrolls with it:
 * otherwise the input sits against the fixed sheet, and tabbing to it leaves the row hidden.
 */
export function RadioRow({ name, checked, onSelect, children }: { name: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <label
      className={cn(
        rowBox(checked),
        "relative flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-[14px] leading-5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      <RadioMark checked={checked} />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

const stepButton =
  "flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-[18px] [&_svg]:[stroke-width:2.22]";

/**
 * Portion stepper (Figma "Customer/Stepper"): − / portion with kcal and protein / +, in the dish's own steps.
 * At a limit the button is aria-disabled and ignores presses, rather than `disabled`, so the
 * keyboard focus stays on it instead of dropping to <body>. It looks the same as disabled.
 */
export function Stepper({ dish, units, onChange }: { dish: Dish; units: number; onChange: (units: number) => void }) {
  const n = scaled(dish.perUnit, units);
  const atMin = units <= dish.unit.min;
  const atMax = units >= dish.unit.max;
  return (
    <div className="flex items-center gap-3 py-1">
      <button
        type="button"
        className={stepButton}
        onClick={() => !atMin && onChange(snapUnits(dish, units - dish.unit.step))}
        aria-disabled={atMin}
        aria-label="Less"
      >
        <Minus aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">
        <p className="text-[24px] font-medium leading-8 tracking-[-0.065em]">{formatPortion(dish, units)}</p>
        <p className="text-[12px] leading-4 tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground">{Math.round(n.kcal)}</span> kcal · P {Math.round(n.protein)}g
        </p>
      </div>
      <button
        type="button"
        className={stepButton}
        onClick={() => !atMax && onChange(snapUnits(dish, units + dish.unit.step))}
        aria-disabled={atMax}
        aria-label="More"
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}

/** Round filter chip (Figma "Customer/Category chip"): white with a grey border, black when on. */
export function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-3 text-[12px] font-medium leading-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white text-foreground hover:bg-accent"
      )}
    >
      {children}
    </button>
  );
}
