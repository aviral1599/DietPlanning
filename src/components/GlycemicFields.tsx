"use client";

import { useId, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, CircleAlert } from "lucide-react";
import { interpretLabs, type LabTone } from "@/lib/glycemic";
import { GLYCEMIC_STATUS_LABELS, type DietType, type GlycemicLabs, type GlycemicStatus } from "@/lib/types";

const STATUS_HELP: Record<GlycemicStatus, string> = {
  none: "No known blood-sugar issue, or not tested.",
  "insulin-resistance": "High fasting insulin / HOMA-IR, acanthosis, central obesity or PCOS with normal glucose.",
  prediabetes: "HbA1c 5.7–6.4 %, fasting glucose 100–125 or 2-h glucose 140–199 mg/dL.",
};

const LAB_FIELDS: { key: keyof GlycemicLabs; label: string; unit: string; step: string; placeholder: string }[] = [
  { key: "hba1c", label: "HbA1c", unit: "%", step: "0.1", placeholder: "e.g. 5.9" },
  { key: "fastingGlucose", label: "Fasting glucose", unit: "mg/dL", step: "1", placeholder: "e.g. 108" },
  { key: "postprandialGlucose", label: "2-h glucose (PP)", unit: "mg/dL", step: "1", placeholder: "e.g. 150" },
  { key: "fastingInsulin", label: "Fasting insulin", unit: "µIU/mL", step: "0.1", placeholder: "e.g. 14" },
];

// Lab pill (Figma: Customer/Lab pill): a coloured dot, then the reading, then the band in the tone colour.
const TONE_DOT: Record<LabTone, string> = { ok: "bg-np-green", warn: "bg-orange-500", high: "bg-red-600" };
const TONE_TEXT: Record<LabTone, string> = { ok: "text-np-muted", warn: "text-orange-700", high: "text-red-600" };

/**
 * Blood-sugar status (insulin resistance / prediabetes) with optional lab
 * values. Interprets the labs live and offers to apply what they suggest.
 *
 * layout="box" (default) is a self-contained bordered box for use inside a
 * card; layout="section" leaves the card to the parent and shows a card-style
 * title and subtitle (Figma: New plan · Insulin resistance / prediabetes).
 */
export default function GlycemicFields({
  conditions,
  status,
  labs,
  onStatus,
  onLabs,
  onSetDiabetes,
  layout = "box",
}: {
  conditions: DietType[];
  status: GlycemicStatus;
  labs: GlycemicLabs;
  onStatus: (s: GlycemicStatus) => void;
  onLabs: (l: GlycemicLabs) => void;
  onSetDiabetes?: () => void;
  layout?: "box" | "section";
}) {
  const id = useId();
  const interp = interpretLabs(labs);
  const isDiabetes = conditions.includes("diabetes");
  const hasLabs = Object.values(labs).some((v) => v != null);
  const [labsOpen, setLabsOpen] = useState(hasLabs);
  const suggestion =
    interp.suggested && interp.suggested !== "diabetes" && interp.suggested !== "none" && interp.suggested !== status && !isDiabetes
      ? interp.suggested
      : null;
  const section = layout === "section";

  return (
    <div className={section ? "" : "rounded-2xl border border-np-line p-4"}>
      {section ? (
        <div>
          <h2 id={`${id}-label`} className="text-base font-medium text-np-fg">
            Insulin resistance / prediabetes
          </h2>
          <p className="mt-1 text-sm text-np-muted">Shapes food choices on top of the selected conditions</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div id={`${id}-label`} className="text-sm font-medium text-np-fg">
            Insulin resistance / prediabetes
          </div>
          <span className="text-xs text-np-muted">Shapes food choices on top of the selected conditions</span>
        </div>
      )}

      {isDiabetes ? (
        <p className={`text-xs text-np-muted ${section ? "mt-5" : "mt-2"}`}>
          Covered by the Diabetes condition — blood-sugar-friendly planning is already on.
        </p>
      ) : (
        <>
          {/* Segmented control (Figma: Customer/Segmented control) */}
          <div
            role="radiogroup"
            aria-labelledby={`${id}-label`}
            className={`inline-flex max-w-full flex-wrap gap-1 rounded-full bg-np-fill p-1 ${section ? "mt-5" : "mt-3"}`}
          >
            {(Object.keys(GLYCEMIC_STATUS_LABELS) as GlycemicStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={status === s}
                onClick={() => onStatus(s)}
                className={`h-8 rounded-full px-3 text-xs font-medium transition ${
                  status === s ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
                }`}
              >
                {GLYCEMIC_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-np-muted">{STATUS_HELP[status]}</p>
          {conditions.includes("insulin-resistance") && status === "none" && (
            <p className="mt-1 text-xs text-orange-700">
              Insulin resistance is selected as a condition, so this will be saved as “Insulin resistance”.
            </p>
          )}
        </>
      )}

      {/* Lab values: disclosure, then a grey panel with the inputs, the readings and any advice */}
      <div className="mt-4 border-t border-np-line pt-4">
        <button
          type="button"
          aria-expanded={labsOpen}
          aria-controls={`${id}-labs`}
          onClick={() => setLabsOpen((o) => !o)}
          className="flex items-center gap-2 text-left"
        >
          {labsOpen ? (
            <ChevronDown className="size-4 text-np-fg" strokeWidth={1.67} />
          ) : (
            <ChevronRight className="size-4 text-np-fg" strokeWidth={1.67} />
          )}
          <span className="text-sm font-medium text-np-fg">Lab values (optional)</span>
          <span className="hidden text-xs text-np-subtle sm:inline">HbA1c, glucose and fasting insulin</span>
        </button>

        {labsOpen && (
          <div id={`${id}-labs`} className="mt-3 flex flex-col gap-4 rounded-2xl bg-np-page p-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {LAB_FIELDS.map((f) => (
                <div key={f.key}>
                  <label htmlFor={`${id}-${f.key}`} className="label">
                    {f.label}
                  </label>
                  <div className="relative">
                    <input
                      id={`${id}-${f.key}`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={f.step}
                      className="input h-10 pr-16 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      placeholder={f.placeholder}
                      value={labs[f.key] ?? ""}
                      onChange={(e) =>
                        onLabs({ ...labs, [f.key]: e.target.value === "" ? null : Number(e.target.value) })
                      }
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-np-muted">
                      {f.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {interp.findings.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-live="polite">
                {interp.findings.map((f) => (
                  <span
                    key={f.key}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs leading-4"
                  >
                    <span className={`size-1.5 shrink-0 rounded-full ${TONE_DOT[f.tone]}`} />
                    <span className="font-medium text-np-fg">
                      {f.label} {f.value}
                    </span>
                    <span className={TONE_TEXT[f.tone]}>· {f.band}</span>
                  </span>
                ))}
              </div>
            )}

            {suggestion && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-np-pending-bg px-4 py-3 text-sm text-np-pending-fg">
                <CircleAlert className="size-4 shrink-0" strokeWidth={1.67} />
                <span className="flex-1">
                  Labs point to <span className="font-medium">{GLYCEMIC_STATUS_LABELS[suggestion].toLowerCase()}</span>.
                </span>
                <button type="button" onClick={() => onStatus(suggestion)} className="btn-secondary h-7 px-2.5 text-xs">
                  Set as {GLYCEMIC_STATUS_LABELS[suggestion]}
                </button>
              </div>
            )}
            {interp.suggested === "diabetes" && !isDiabetes && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                <AlertTriangle className="size-4 shrink-0" strokeWidth={1.67} />
                <span className="flex-1">
                  These values are in the <span className="font-medium">diabetes range</span>. Confirm with a
                  physician; consider the Diabetes condition.
                </span>
                {onSetDiabetes && (
                  <button type="button" onClick={onSetDiabetes} className="btn-secondary h-7 px-2.5 text-xs">
                    Switch condition to Diabetes
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
