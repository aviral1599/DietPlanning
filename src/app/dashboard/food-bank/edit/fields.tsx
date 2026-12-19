"use client";

import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useId, type ReactNode } from "react";

/*
 * Small form pieces for the food-bank dish editors, styled to the Figma
 * "Nutritionist" components (Field, Input with unit, Select, chip, tag,
 * save choice). Purely visual: each wraps a native control.
 */

const NO_SPIN = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

/** Label above a control, with optional helper text below (Figma: Field). */
export function Field({ label, htmlFor, helper, children, className = "" }: { label?: ReactNode; htmlFor?: string; helper?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      {label != null && (
        <label htmlFor={htmlFor} className="text-xs font-medium text-np-fg">
          {label}
        </label>
      )}
      {children}
      {helper != null && <p className="text-xs text-np-muted">{helper}</p>}
    </div>
  );
}

/** 40px input with the unit inside on the right (Figma: Input, trailing unit). */
export function UnitInput({ unit, invalid, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { unit?: string; invalid?: boolean }) {
  return (
    <div className={`relative ${className}`}>
      <input
        {...props}
        className={`input h-10 ${unit ? "pr-12" : ""} ${NO_SPIN} ${invalid ? "border-np-amber focus:border-np-amber" : ""}`}
      />
      {unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-np-muted">{unit}</span>}
    </div>
  );
}

/** Native select, 40 tall, chevron on the right (Figma: Select). */
export function Select({ children, className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select {...props} className="input h-10 appearance-none pr-10">
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
    </div>
  );
}

/** Toggle chip: white with a border, black when on. */
export function PickChip({ active, onClick, children, danger }: { active: boolean; onClick: () => void; children: ReactNode; danger?: boolean }) {
  const on = danger ? "border-red-600 bg-red-600 text-white" : "border-np-primary bg-np-primary text-white";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-8 items-center whitespace-nowrap rounded-full border px-3 text-sm transition ${
        active ? on : "border-np-line bg-white text-np-fg hover:border-np-subtle"
      }`}
    >
      {children}
    </button>
  );
}

/** Read-only tag (Figma: Tag): lime for suitability, amber for warnings, grey otherwise. */
export function Tag({ tone = "neutral", children }: { tone?: "lime" | "amber" | "red" | "neutral"; children: ReactNode }) {
  const tones = {
    lime: "bg-np-lime text-np-lime-fg",
    amber: "bg-np-pending-bg text-np-pending-fg",
    red: "bg-red-50 text-red-700",
    neutral: "bg-np-neutral text-np-neutral-fg",
  };
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

/** One way to save an edited recipe (Figma: Meal editor / Save choice). */
export function SaveChoice({
  icon,
  title,
  sub,
  primary,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  title: ReactNode;
  sub: ReactNode;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
        primary ? "border-np-primary bg-np-primary text-white hover:bg-black" : "border-np-line bg-white text-np-fg hover:border-np-subtle"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className={`block text-xs ${primary ? "text-white/70" : "text-np-muted"}`}>{sub}</span>
      </span>
      <ChevronRight className={`size-4 shrink-0 ${primary ? "text-white/70" : "text-np-muted"}`} strokeWidth={1.67} />
    </button>
  );
}

/** One figure in a live-nutrition grid (white tile on the grey panel). */
export function NutrientTile({ label, value, unit }: { label: ReactNode; value: ReactNode; unit: ReactNode }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2.5">
      <div className="text-xs text-np-muted">{label}</div>
      <div className="mt-0.5 text-lg font-medium leading-6 tabular-nums text-np-fg">
        {value}
        <span className="ml-0.5 text-xs font-normal text-np-muted">{unit}</span>
      </div>
    </div>
  );
}

/** On/off switch, black when on (Figma: Switch). Same behaviour as the shared Toggle. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  const id = useId();
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm text-np-fg">
      <span
        role="switch"
        aria-checked={checked}
        aria-labelledby={label ? id : undefined}
        tabIndex={0}
        onClick={() => onChange(!checked)}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            onChange(!checked);
          }
        }}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-np-primary" : "bg-np-line"}`}
      >
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label && <span id={id}>{label}</span>}
    </label>
  );
}

/** Large dialog for the dish editors (Figma: Food bank dialog): radius 20, title, close, footer. */
export function DishDialog({ title, onClose, footer, children }: { title: ReactNode; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[20px] bg-white shadow-xl sm:max-w-[1040px] sm:rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 pb-2 pt-5">
          <div className="text-lg font-medium tracking-[-0.01em] text-np-fg">{title}</div>
          <button onClick={onClose} className="flex size-8 items-center justify-center rounded-md text-np-fg hover:bg-np-fill" aria-label="Close">
            <X className="size-4" strokeWidth={1.67} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
        {footer && <div className="border-t border-np-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}
