"use client";

import { useId } from "react";
import { Info } from "lucide-react";
import { CONDITION_PRIORITY, conflictsWith, toggleCondition } from "@/lib/conditions";
import { DIET_TYPE_LABELS, type DietType } from "@/lib/types";

// Display order: "none" first, then goals, then conditions.
const ORDER: DietType[] = [
  "general",
  "weight-loss",
  "weight-gain",
  "high-protein",
  "diabetes",
  "insulin-resistance",
  "pcos",
  "hypothyroid",
  "hypertension",
  "renal",
  "pregnancy",
  "lactation",
];

/** Short, sentence-case chip text (Figma: New plan · Conditions / goals). */
const CHIP_LABELS: Record<DietType, string> = {
  general: "General / balanced",
  "weight-loss": "Weight loss",
  "weight-gain": "Weight gain",
  "high-protein": "High protein",
  diabetes: "Diabetes",
  "insulin-resistance": "Insulin resistance / prediabetes",
  pcos: "PCOS",
  hypothyroid: "Hypothyroidism",
  hypertension: "Hypertension (DASH)",
  renal: "Renal / kidney",
  pregnancy: "Pregnancy",
  lactation: "Lactation",
};
const chipLabel = (c: DietType) => CHIP_LABELS[c] ?? DIET_TYPE_LABELS[c];

/**
 * Multi-select for conditions / goals. Picking a condition that can't go
 * with another (weight loss vs gain, pregnancy vs lactation, diabetes vs
 * insulin resistance) swaps it; "General / Balanced" clears the rest.
 *
 * layout="inline" (default) shows a small label row; layout="section" shows
 * a card-style title and subtitle (Figma: New plan · Conditions / goals).
 */
export default function ConditionPicker({
  value,
  onChange,
  label = "Conditions / goals",
  layout = "inline",
}: {
  value: DietType[];
  onChange: (next: DietType[]) => void;
  label?: string;
  layout?: "inline" | "section";
}) {
  const id = useId();
  const selected = value.length ? value : (["general"] as DietType[]);
  const primary = [...selected].sort((a, b) => CONDITION_PRIORITY.indexOf(a) - CONDITION_PRIORITY.indexOf(b))[0];

  return (
    <div>
      {layout === "section" ? (
        <div>
          <h2 id={`${id}-label`} className="text-base font-medium text-np-fg">
            {label}
          </h2>
          <p className="mt-1 text-sm text-np-muted">Select all that apply</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span id={`${id}-label`} className="label mb-0">
            {label}
          </span>
          <span className="text-xs text-np-muted">Select all that apply</span>
        </div>
      )}
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        className={`flex flex-wrap gap-2 ${layout === "section" ? "mt-5" : "mt-2"}`}
      >
        {ORDER.map((c) => {
          const on = selected.includes(c);
          const swaps = !on && c !== "general" ? conflictsWith(c).filter((x) => selected.includes(x)) : [];
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggleCondition(selected, c))}
              title={swaps.length ? `Replaces ${swaps.map((x) => DIET_TYPE_LABELS[x]).join(", ")}` : undefined}
              className={`inline-flex h-8 items-center rounded-full border px-3 text-[13px] transition ${
                on
                  ? "border-np-primary bg-np-primary text-white"
                  : "border-np-line bg-white text-np-fg hover:border-np-subtle"
              }`}
            >
              {chipLabel(c)}
            </button>
          );
        })}
      </div>
      {selected.length > 1 && (
        <p className="mt-3 flex items-start gap-2 text-xs leading-4 text-np-muted">
          <Info className="mt-px size-4 shrink-0" strokeWidth={1.67} />
          <span>
            Calculations combine all of them: highest protein need, lowest fat share, and no calorie deficit in
            pregnancy, lactation or kidney disease. Primary:{" "}
            <span className="font-medium text-np-fg">{DIET_TYPE_LABELS[primary]}</span>.
          </span>
        </p>
      )}
    </div>
  );
}
