"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { GLYCEMIC_STATUS_LABELS, NutritionSettings, SubjectInfo, type ActivityLevel, type DietType } from "@/lib/types";
import {
  ACTIVITY_PA_FACTOR,
  activityMultiplier,
  autoGoalAdjustment,
  BMR_METHOD_LABELS,
  bmrFormula,
  computeAssessment,
  defaultSettings,
  energySuggestions,
  IBW_METHOD_LABELS,
} from "@/lib/nutrition";
import GlycemicFields from "@/components/GlycemicFields";
import ConditionPicker from "@/components/ConditionPicker";
import { conditionsLabel, primaryCondition, subjectConditions, toggleCondition } from "@/lib/conditions";
import { hasLabs, interpretLabs, type LabTone } from "@/lib/glycemic";
import {
  ACTIVITY_OPTIONS,
  BMR_METHOD_OPTIONS,
  DIET_PREFERENCE_OPTIONS,
  IBW_METHOD_OPTIONS,
  INCOME_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/ui-options";
import type { LoadedReport } from "./ReportWorkspace";
import { MacroDonut, RdaBars } from "./workspace/AssessmentCharts";

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const optLabel = (opts: { value: string; label: string }[], v: string) =>
  (opts.find((o) => o.value === v)?.label ?? capitalize(v)).replace(/\s*\(.*\)$/, "");

/** KPI tile (Figma: Example · KPI tiles): label, big value with a small unit, muted note. */
function Stat({ label, value, unit, sub }: { label: string; value: string | number; unit?: string; sub?: string }) {
  return (
    <div className="card min-w-0 p-4">
      <div className="text-xs text-np-muted">{label}</div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-medium leading-7 tracking-[-0.02em] text-np-fg">{value}</span>
        {unit && <span className="truncate text-sm text-np-muted">{unit}</span>}
      </div>
      {sub && <div className="mt-1 truncate text-xs text-np-muted">{sub}</div>}
    </div>
  );
}

/** Card with a title and optional description (Figma: Nutritionist/Card). */
function Card({
  title,
  desc,
  action,
  children,
  className = "",
  flush,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={`card ${flush ? "overflow-hidden py-6" : "p-6"} ${className}`}>
      <div className={`flex items-start justify-between gap-4 ${flush ? "px-6" : ""}`}>
        <div className="min-w-0">
          <h3 className="text-base font-medium text-np-fg">{title}</h3>
          {desc && <p className="mt-1 text-sm text-np-muted">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const LAB_DOT: Record<LabTone, string> = { ok: "bg-np-green", warn: "bg-orange-600", high: "bg-red-600" };
const LAB_TEXT: Record<LabTone, string> = { ok: "text-np-muted", warn: "text-orange-700", high: "text-red-600" };

export default function AssessmentTab({
  report,
  onRecompute,
  saving,
}: {
  report: LoadedReport;
  onRecompute: (s: SubjectInfo, settings: Partial<NutritionSettings>) => void;
  saving: boolean;
}) {
  const { results, subject, settings } = report;
  const [editing, setEditing] = useState(false);
  const [s, setS] = useState<SubjectInfo>(subject);
  const [cfg, setCfg] = useState<NutritionSettings>(settings);

  // Changing the client's details moves the formula settings that still sit
  // at their recommended values along with them (activity always follows).
  const changeSubject = (next: SubjectInfo) => {
    const before = defaultSettings(s);
    const after = defaultSettings(next);
    setCfg((c) => ({
      ...c,
      activityFactor: next.activityLevel !== s.activityLevel ? after.activityFactor : c.activityFactor,
      proteinPerKg: c.proteinPerKg === before.proteinPerKg ? after.proteinPerKg : c.proteinPerKg,
      fatPercent: c.fatPercent === before.fatPercent ? after.fatPercent : c.fatPercent,
    }));
    setS(next);
  };
  const upd = (k: keyof SubjectInfo, v: string | number) => changeSubject({ ...s, [k]: v } as SubjectInfo);
  const updCfg = (k: keyof NutritionSettings, v: number | string | null) =>
    setCfg((p) => ({ ...p, [k]: v }));

  const suggestions = useMemo(() => energySuggestions(subject, results), [subject, results]);
  const manual = results.energySource === "manual";
  const applyEnergy = (kcal: number | null) => onRecompute(subject, { ...settings, energyOverride: kcal });

  // Reports made before the Nov 2026 formula update used Harris–Benedict with
  // a 40 % sedentary activity factor, which over-estimates energy.
  const LEGACY_PA: Record<string, number> = { sedentary: 0.4, moderate: 0.6, heavy: 1.0 };
  const legacy = settings.bmrMethod === "harris-benedict" && settings.activityFactor === LEGACY_PA[subject.activityLevel];
  const recommended = defaultSettings(subject);
  const legacyFix: Partial<NutritionSettings> = { bmrMethod: recommended.bmrMethod, activityFactor: recommended.activityFactor };
  const legacyPreview = legacy ? computeAssessment(subject, { ...settings, ...legacyFix }) : null;

  // Live preview while editing.
  const preview = useMemo(() => {
    if (!editing || !s.heightCm || !s.weightKg || !s.age) return null;
    try {
      return computeAssessment(s, cfg);
    } catch {
      return null;
    }
  }, [editing, s, cfg]);
  const autoAdj = autoGoalAdjustment(s);

  const gStatus = subject.glycemicStatus ?? "none";
  const labInterp = interpretLabs(subject.labs ?? {});
  const diabetic = subjectConditions(subject).includes("diabetes");
  const showGlycemic = (gStatus !== "none" && !diabetic) || hasLabs(subject.labs);

  const conds = subjectConditions(subject);
  const target = Math.round(results.tee + results.goalAdjustment);
  const energyNote = manual
    ? "Set by coach"
    : results.energyFloored
      ? "Raised to the safe minimum"
      : results.goalAdjustment !== 0
      ? `${Math.abs(results.goalAdjustment)} ${results.goalAdjustment < 0 ? "below" : "above"} TEE`
      : "Total energy expenditure";
  const ws = results.weightStatus;
  const wsUnit = Math.abs(ws) < 2 ? "kg · at IBW" : ws < 0 ? "kg above IBW" : "kg below IBW";

  return (
    <div className="flex flex-col gap-6">
      {showGlycemic && (
        <section className="card p-6">
          <h3 className="text-base font-medium text-np-fg">
            Blood sugar: {(diabetic ? "Diabetes" : GLYCEMIC_STATUS_LABELS[gStatus]).toLowerCase()}
          </h3>
          {gStatus !== "none" && !diabetic && (
            <p className="mt-1 text-sm text-np-muted">
              Diet charts for this client favour insulin-friendly, low-GI dishes, pair every carbohydrate with protein or fibre, and leave out sweets and juices.
            </p>
          )}
          {labInterp.findings.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 rounded-xl bg-np-page p-3">
              {labInterp.findings.map((f) => (
                <span key={f.key} className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs">
                  <span className={`size-1.5 rounded-full ${LAB_DOT[f.tone]}`} />
                  <span className="font-medium text-np-fg">
                    {f.label} {f.value}
                  </span>
                  <span className={LAB_TEXT[f.tone]}>· {f.band}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {legacy && legacyPreview && (
        <section className="card flex flex-wrap items-center gap-4 p-6">
          <span className="size-2 shrink-0 rounded-full bg-np-amber" />
          <div className="min-w-0 flex-1">
            <div className="text-base font-medium text-np-fg">This plan uses the older energy formula</div>
            <p className="mt-1 text-sm text-np-muted">
              Harris–Benedict with activity at {Math.round(settings.activityFactor * 100)}% of BMR gives a high target ({results.energy} kcal).
              The updated method (Mifflin–St Jeor, {Math.round(recommended.activityFactor * 100)}% for {subject.activityLevel}) gives{" "}
              <strong className="font-medium text-np-fg">{legacyPreview.energy} kcal</strong>.
            </p>
          </div>
          <button className="btn-primary" disabled={saving} onClick={() => onRecompute(subject, { ...settings, ...legacyFix })}>
            Use updated formula
          </button>
        </section>
      )}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="IBW" value={results.ibw} unit="kg" sub={results.ibwMethodLabel} />
        <Stat label="BMI" value={results.bmi} sub={results.bmiCategory} />
        <Stat label="BMR" value={results.bmr} unit="kcal" sub={results.bmrMethodLabel} />
        <Stat label="Target energy" value={results.energy} unit="kcal/day" sub={energyNote} />
        <Stat label="Weight status" value={Math.round(Math.abs(ws) * 10) / 10} unit={wsUnit} sub={`Current weight ${subject.weightKg} kg`} />
        <Stat
          label="Protein"
          value={results.protein.grams}
          unit="g"
          sub={`${results.protein.kcal} kcal · ${settings.proteinPerKg} g/kg ${settings.proteinBasis === "ideal" ? "IBW" : "body wt"}`}
        />
      </div>

      {/* Energy requirement | macro split + RDA vs planned */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Energy requirement" desc={`${BMR_METHOD_LABELS[settings.bmrMethod]}, ${subject.activityLevel} activity`}>
          <div className="divide-y divide-np-line">
            <Row k="BMR (basal metabolic rate)" note={`${BMR_METHOD_LABELS[settings.bmrMethod]}: ${bmrFormula(subject.sex, settings.bmrMethod)} (wt kg, ht cm)`} v={`${results.bmr} kcal`} />
            <Row k={`+ Physical activity (${Math.round(settings.activityFactor * 100)}% of BMR)`} note={`Activity: ${subject.activityLevel}`} v={`${results.pa} kcal`} />
            <Row k={`+ SDA / thermic effect (${Math.round(settings.sdaFactor * 100)}%)`} note="10% of (BMR + activity)" v={`${results.sda} kcal`} />
            <Row
              k="= Total energy expenditure (TEE)"
              note={`= BMR × ${activityMultiplier(settings.activityFactor, settings.sdaFactor)}`}
              v={`${results.tee} kcal`}
            />
            {results.goalAdjustment !== 0 && (
              <Row
                k={`Goal adjustment (${results.goalAdjustment > 0 ? "surplus" : "deficit"})`}
                note={settings.goalAdjustment != null ? "Set by coach" : "Automatic for the condition / BMI"}
                v={`${results.goalAdjustment > 0 ? "+" : "−"}${Math.abs(results.goalAdjustment)} kcal`}
              />
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-np-lime px-3.5 py-3 text-np-lime-fg">
            <div>
              <div className="text-sm">Target energy</div>
              {(manual || results.energyFloored) && (
                <div className="text-xs opacity-80">
                  {manual
                    ? `Set by coach (formula gives ${target} kcal)`
                    : "Raised to the safe minimum (1200 kcal women / 1500 kcal men)"}
                </div>
              )}
            </div>
            <span className="text-sm font-medium tabular-nums">{results.energy} kcal</span>
          </div>

          {/* Suggested targets */}
          <div className="mt-4 rounded-xl bg-np-page p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-xs font-medium text-np-fg">Suggested targets</div>
              <span className="text-xs text-np-muted">Click to use · recalculates the plan</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((g) => {
                const active = Math.abs(g.kcal - results.energy) < 15;
                return (
                  <button
                    key={g.key}
                    type="button"
                    disabled={saving || active}
                    onClick={() => applyEnergy(g.kcal)}
                    title={g.note}
                    aria-pressed={active}
                    className={`flex items-center gap-3 rounded-[10px] border bg-white px-2.5 py-2 text-left transition disabled:cursor-default ${
                      active ? "border-np-fg" : "border-np-line hover:border-np-muted"
                    }`}
                  >
                    <div>
                      <div className="text-sm text-np-fg">{g.kcal} kcal</div>
                      <div className="text-[11px] leading-4 text-np-muted">{g.label}</div>
                    </div>
                    {active && <Check className="size-4 text-np-fg" strokeWidth={1.67} />}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CustomEnergy current={results.energy} disabled={saving} onApply={applyEnergy} />
              {manual && (
                <button type="button" className="btn-ghost h-10 px-3" disabled={saving} onClick={() => applyEnergy(null)}>
                  <RotateCcw className="size-4" strokeWidth={1.67} />
                  Back to formula ({target} kcal)
                </button>
              )}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-6">
          <Card title="Macro split (by energy)" desc={`Share of the ${results.energy} kcal target`}>
            <MacroDonut results={results} />
          </Card>
          <Card title="RDA vs planned (MRDA)" desc="Each pair is scaled to its own nutrient, so small values stay readable">
            <RdaBars results={results} />
          </Card>
        </div>
      </div>

      {/* Macro distribution | RDA comparison tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Macronutrient distribution" desc={`Grams and share of the ${results.energy} kcal target`} flush>
          <Table
            head={["Nutrient", "Grams", "Kcal", "% energy"]}
            rows={[
              ["Protein", `${settings.proteinPerKg} g/kg ${settings.proteinBasis} wt`, results.protein],
              ["Fat", `${Math.round(settings.fatPercent * 100)}% of energy`, results.fat],
              ["Carbohydrate", "Remainder", results.cho],
            ].map(([name, note, m]) => {
              const mm = m as { grams: number; kcal: number; percent: number };
              return [
                <TwoLine key="n" main={name as string} sub={note as string} />,
                `${mm.grams} g`,
                `${mm.kcal}`,
                `${mm.percent}%`,
              ];
            })}
          />
          <p className="mt-4 px-6 text-xs text-np-muted">CHO = [Energy − (Protein × 4 + Fat × 9)] ÷ 4</p>
        </Card>

        <Card title="Comparison with ICMR RDA" desc="RDA vs modified RDA (MRDA, planned)" flush>
          <Table
            head={["Nutrient", "RDA", "MRDA (planned)", "Difference"]}
            rows={results.rdaComparison.map((r) => [
              <span key="n" className="capitalize">
                {r.nutrient.toLowerCase()}
              </span>,
              `${r.rda} ${r.unit}`,
              `${r.mrda} ${r.unit}`,
              <span key="d" className={r.difference < 0 ? "text-red-600" : "text-[#65802a]"}>
                {r.difference > 0 ? "+" : r.difference < 0 ? "−" : ""}
                {Math.abs(r.difference)} {r.unit}
              </span>,
            ])}
          />
        </Card>
      </div>

      {/* Subject details and formula settings */}
      <Card
        title="Subject details and formula settings"
        desc="Change the client's details or the formula, then recalculate the plan."
        action={
          <button
            className="btn-secondary h-8 shrink-0 px-3 text-xs"
            onClick={() => {
              if (!editing) {
                setS(subject);
                setCfg(settings);
              }
              setEditing((e) => !e);
            }}
          >
            {editing ? <X className="size-4" strokeWidth={1.67} /> : <SlidersHorizontal className="size-4" strokeWidth={1.67} />}
            {editing ? "Close" : "Edit and recalculate"}
          </button>
        }
      >
        {!editing ? (
          <div className="divide-y divide-np-line">
            <Facts
              items={[
                ["Height", `${subject.heightCm} cm`],
                ["Weight", `${subject.weightKg} kg`],
                ["Activity", capitalize(subject.activityLevel)],
                ["Income group", optLabel(INCOME_OPTIONS, subject.incomeGroup)],
                ["Diet preference", optLabel(DIET_PREFERENCE_OPTIONS, subject.dietPreference)],
                ["Allergies", subject.allergies?.trim() || "None"],
                ["Conditions", conditionsLabel(conds).split(" + ").join(", ")],
              ]}
            />
            <Facts
              items={[
                ["BMR method", BMR_METHOD_LABELS[settings.bmrMethod]],
                ["IBW method", IBW_METHOD_LABELS[settings.ibwMethod].replace(/\s*\(.*\)$/, "")],
                ["Protein basis", settings.proteinBasis === "ideal" ? "Ideal body weight" : "Actual body weight"],
                ["Protein", `${settings.proteinPerKg} g/kg`],
                ["Fat", `${Math.round(settings.fatPercent * 100)}% of energy`],
                ["Activity", `${Math.round(settings.activityFactor * 100)}% of BMR`],
                ["SDA / thermic effect", `${Math.round(settings.sdaFactor * 100)}%`],
              ]}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <L label="Name">
                <input className="input h-10" value={s.clientName} onChange={(e) => upd("clientName", e.target.value)} />
              </L>
              <L label="Age">
                <input className="input h-10" type="number" value={s.age} onChange={(e) => upd("age", Number(e.target.value))} />
              </L>
              <L label="Sex">
                <Select value={s.sex} opts={SEX_OPTIONS} onChange={(v) => upd("sex", v)} />
              </L>
              <L label="Height (cm)">
                <input className="input h-10" type="number" value={s.heightCm} onChange={(e) => upd("heightCm", Number(e.target.value))} />
              </L>
              <L label="Weight (kg)">
                <input className="input h-10" type="number" value={s.weightKg} onChange={(e) => upd("weightKg", Number(e.target.value))} />
              </L>
              <L label="Activity">
                <Select value={s.activityLevel} opts={ACTIVITY_OPTIONS} onChange={(v) => upd("activityLevel", v)} />
              </L>
              <L label="Income group">
                <Select value={s.incomeGroup} opts={INCOME_OPTIONS} onChange={(v) => upd("incomeGroup", v)} />
              </L>
              <L label="Diet preference">
                <Select value={s.dietPreference} opts={DIET_PREFERENCE_OPTIONS} onChange={(v) => upd("dietPreference", v)} />
              </L>
              <div className="sm:col-span-3">
                <ConditionPicker
                  value={subjectConditions(s)}
                  onChange={(next) => changeSubject({ ...s, conditions: next, dietType: primaryCondition(next) })}
                />
              </div>
              <div className="sm:col-span-3">
                <GlycemicFields
                  conditions={subjectConditions(s)}
                  status={s.glycemicStatus ?? "none"}
                  labs={s.labs ?? {}}
                  onStatus={(v) => changeSubject({ ...s, glycemicStatus: v })}
                  onLabs={(v) => setS((p) => ({ ...p, labs: v }))}
                  onSetDiabetes={() => {
                    const next = toggleCondition(subjectConditions(s), "diabetes");
                    changeSubject({ ...s, conditions: next, dietType: primaryCondition(next) });
                  }}
                />
              </div>
              <L label="Allergies">
                <input className="input h-10" value={s.allergies} onChange={(e) => upd("allergies", e.target.value)} />
              </L>
              <L label="Objective / case study">
                <input className="input h-10" value={s.objective} onChange={(e) => upd("objective", e.target.value)} />
              </L>
            </div>

            <div className="rounded-xl bg-np-page p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-medium text-np-fg">Calculation parameters</div>
                <button type="button" className="btn-ghost h-8 px-2.5 text-xs" onClick={() => setCfg(defaultSettings(s))}>
                  <RotateCcw className="size-3.5" strokeWidth={1.5} />
                  Reset to recommended
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <L label="BMR method">
                  <Select value={cfg.bmrMethod} opts={BMR_METHOD_OPTIONS} onChange={(v) => updCfg("bmrMethod", v)} />
                </L>
                <L label="IBW method">
                  <Select value={cfg.ibwMethod} opts={IBW_METHOD_OPTIONS} onChange={(v) => updCfg("ibwMethod", v)} />
                </L>
                <L label="Protein basis">
                  <Select
                    value={cfg.proteinBasis}
                    opts={[
                      { value: "ideal", label: "Ideal body weight" },
                      { value: "actual", label: "Actual body weight" },
                    ]}
                    onChange={(v) => updCfg("proteinBasis", v)}
                  />
                </L>
                <L label={`Activity (% of BMR) · ${Math.round(cfg.activityFactor * 100)}%`}>
                  <input className="input h-10" type="number" step="0.05" min={0} max={1.5} value={cfg.activityFactor} onChange={(e) => updCfg("activityFactor", Number(e.target.value))} />
                  <Hint>
                    Recommended for {s.activityLevel}: {ACTIVITY_PA_FACTOR[s.activityLevel as ActivityLevel]} · TEE = BMR ×{" "}
                    {activityMultiplier(cfg.activityFactor, cfg.sdaFactor)}
                  </Hint>
                </L>
                <L label={`SDA / thermic effect · ${Math.round(cfg.sdaFactor * 100)}%`}>
                  <input className="input h-10" type="number" step="0.01" min={0} max={0.2} value={cfg.sdaFactor} onChange={(e) => updCfg("sdaFactor", Number(e.target.value))} />
                  <Hint>Usually 0.10</Hint>
                </L>
                <L label="Goal adjustment (kcal)">
                  <input
                    className="input h-10"
                    type="number"
                    step="50"
                    value={cfg.goalAdjustment ?? ""}
                    placeholder={`auto (${autoAdj > 0 ? "+" : ""}${autoAdj})`}
                    onChange={(e) => updCfg("goalAdjustment", e.target.value === "" ? null : Number(e.target.value))}
                  />
                  <Hint>Negative for loss, e.g. −300 / −500. Blank = automatic.</Hint>
                </L>
                <L label="Protein g/kg">
                  <input className="input h-10" type="number" step="0.1" value={cfg.proteinPerKg} onChange={(e) => updCfg("proteinPerKg", Number(e.target.value))} />
                </L>
                <L label={`Fat % of energy (${Math.round(cfg.fatPercent * 100)}%)`}>
                  <input className="input h-10" type="number" step="0.01" value={cfg.fatPercent} onChange={(e) => updCfg("fatPercent", Number(e.target.value))} />
                </L>
                <L label="Target energy (kcal)">
                  <input
                    className="input h-10"
                    type="number"
                    step="10"
                    value={cfg.energyOverride ?? ""}
                    placeholder="auto from formula"
                    onChange={(e) => updCfg("energyOverride", e.target.value ? Number(e.target.value) : null)}
                  />
                  <Hint>Type a number to set it yourself. Blank = formula.</Hint>
                </L>
              </div>

              {preview && (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-white px-4 py-3 text-sm text-np-fg">
                  <span className="text-xs font-medium text-np-muted">Preview</span>
                  <span>BMR {preview.bmr}</span>
                  <span>TEE {preview.tee}</span>
                  {preview.goalAdjustment !== 0 && <span>Goal {preview.goalAdjustment > 0 ? "+" : ""}{preview.goalAdjustment}</span>}
                  <span className="rounded-full bg-np-lime px-2.5 py-0.5 font-medium text-np-lime-fg">Target {preview.energy} kcal</span>
                  <span className="text-xs text-np-muted">
                    P {preview.protein.grams} g · F {preview.fat.grams} g · C {preview.cho.grams} g
                  </span>
                  {preview.energyFloored && <span className="text-xs text-orange-700">raised to the safe minimum</span>}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-np-muted">
                Recalculating regenerates the assessment and the auto-drafted menu and analysis from the new inputs.
              </p>
              <button className="btn-primary" disabled={saving} onClick={() => onRecompute(s, cfg)}>
                {saving ? "Recalculating…" : "Recalculate plan"}
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Row({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
      <div className="min-w-0">
        <div className="text-sm text-np-fg">{k}</div>
        {note && <div className="text-xs text-np-muted">{note}</div>}
      </div>
      <div className="shrink-0 text-sm tabular-nums text-np-fg">{v}</div>
    </div>
  );
}

function TwoLine({ main, sub }: { main: string; sub: string }) {
  return (
    <div>
      <div className="text-sm text-np-fg">{main}</div>
      <div className="text-xs text-np-muted">{sub}</div>
    </div>
  );
}

/** Table inside a card (Figma: Nutritionist/Table): muted header, first column left, numbers right. */
function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-np-line">
            {head.map((h, i) => (
              <th key={h} className={`h-10 px-6 text-xs font-medium text-np-muted ${i === 0 ? "text-left" : "text-right"}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={ri < rows.length - 1 ? "border-b border-np-line" : ""}>
              {r.map((c, i) => (
                <td key={i} className={`h-14 px-6 tabular-nums text-np-fg ${i === 0 ? "text-left" : "text-right"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 py-4 first:pt-0 last:pb-0 md:grid-cols-4 xl:grid-cols-7">
      {items.map(([k, v], i) => (
        <div key={`${k}-${i}`} className="min-w-0">
          <dt className="text-xs text-np-muted">{k}</dt>
          <dd className="mt-0.5 truncate text-sm text-np-fg" title={v}>
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function Select({
  value,
  opts,
  onChange,
}: {
  value: string;
  opts: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select className="input h-10" value={value} onChange={(e) => onChange(e.target.value)}>
      {opts.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-[11px] text-np-muted">{children}</p>;
}

function CustomEnergy({ current, disabled, onApply }: { current: number; disabled: boolean; onApply: (kcal: number) => void }) {
  const [v, setV] = useState("");
  const n = Number(v);
  const ok = v !== "" && Number.isFinite(n) && n >= 800 && n <= 5000 && Math.round(n) !== Math.round(current);
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onApply(Math.round(n));
      }}
    >
      <label className="flex h-10 w-[136px] items-center gap-1 rounded-xl border border-np-line bg-white px-3 focus-within:border-np-fg">
        <input
          type="number"
          min={800}
          max={5000}
          step={10}
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder="Custom"
          aria-label="Custom target energy in kcal"
          className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 text-sm text-np-fg outline-none placeholder:text-np-subtle [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="text-sm text-np-muted">kcal</span>
      </label>
      <button type="submit" disabled={disabled || !ok} className="btn-secondary h-10 px-3">
        Set
      </button>
    </form>
  );
}
