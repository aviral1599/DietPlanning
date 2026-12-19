"use client";

import { useState } from "react";
import { ChevronDown, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ACTIVITY_OPTIONS,
  DIET_PREFERENCE_OPTIONS,
  INCOME_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/ui-options";
import GlycemicFields from "@/components/GlycemicFields";
import ConditionPicker from "@/components/ConditionPicker";
import { primaryCondition, toggleCondition } from "@/lib/conditions";
import { computeAssessment, defaultSettings } from "@/lib/nutrition";
import type { CalcResults, DietType, GlycemicLabs, GlycemicStatus, SubjectInfo } from "@/lib/types";

function Field({
  label,
  children,
  hint,
  htmlFor,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-np-muted">{hint}</p>}
    </div>
  );
}

/** Input with a unit inside on the right (Figma: Nutritionist/Input, trailing unit). */
function UnitInput({ unit, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { unit: string }) {
  return (
    <div className="relative">
      <input {...props} className="input h-10 pr-14 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-np-muted">{unit}</span>
    </div>
  );
}

/** Native select styled like the Figma Select: 40 tall, radius 12, chevron on the right. */
function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className="input h-10 appearance-none pr-10">
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-np-fg"
        strokeWidth={1.67}
      />
    </div>
  );
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      {title && <h2 className="mb-5 text-base font-medium text-np-fg">{title}</h2>}
      {children}
    </section>
  );
}

export default function IntakeForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [conditions, setConditions] = useState<DietType[]>(["general"]);
  const dietType = primaryCondition(conditions);
  const diabetic = conditions.includes("diabetes");
  const [glycemicStatus, setGlycemicStatus] = useState<GlycemicStatus>("none");
  const [labs, setLabs] = useState<GlycemicLabs>({});
  const [form, setForm] = useState<Record<string, unknown>>({});

  // Live estimate of the energy target as the form is filled in.
  let estimate: CalcResults | null = null;
  const subj = {
    clientName: "",
    age: Number(form.age ?? 0),
    sex: (form.sex as SubjectInfo["sex"]) ?? "male",
    heightCm: Number(heightCm || 0),
    weightKg: Number(form.weightKg ?? 0),
    activityLevel: (form.activityLevel as SubjectInfo["activityLevel"]) ?? "sedentary",
    incomeGroup: "middle",
    allergies: "",
    dietType,
    conditions,
    dietPreference: "vegetarian",
    objective: "",
    glycemicStatus: diabetic ? "none" : conditions.includes("insulin-resistance") && glycemicStatus === "none" ? "insulin-resistance" : glycemicStatus,
    labs,
  } satisfies SubjectInfo;
  if (subj.age > 0 && subj.heightCm >= 50 && subj.weightKg >= 2) {
    estimate = computeAssessment(subj, defaultSettings(subj));
  }

  function changeConditions(next: DietType[]) {
    setConditions(next);
    if (next.includes("insulin-resistance") && glycemicStatus === "none") setGlycemicStatus("insulin-resistance");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      clientName: fd.get("clientName"),
      age: Number(fd.get("age")),
      sex: fd.get("sex"),
      heightCm: Number(fd.get("heightCm")),
      weightKg: Number(fd.get("weightKg")),
      activityLevel: fd.get("activityLevel"),
      incomeGroup: fd.get("incomeGroup"),
      allergies: fd.get("allergies"),
      dietType,
      conditions,
      dietPreference: fd.get("dietPreference"),
      objective: fd.get("objective"),
      glycemicStatus: diabetic ? "none" : glycemicStatus,
      labs,
    };
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create the plan.");
        return;
      }
      router.push(`/dashboard/reports/${data.id}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const heightM = heightCm ? (Number(heightCm) / 100).toFixed(2) : "—";

  const fmtSigned = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} kcal`;

  return (
    <form
      onSubmit={handleSubmit}
      onChange={(e) => setForm(Object.fromEntries(new FormData(e.currentTarget)))}
      className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <Section title="Client details">
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-4">
            <Field label="Name" htmlFor="clientName" className="sm:col-span-2">
              <input id="clientName" name="clientName" className="input h-10" placeholder="Full name" required />
            </Field>
            <Field label="Age" htmlFor="age">
              <UnitInput id="age" name="age" type="number" min={1} max={120} placeholder="e.g. 34" unit="years" required />
            </Field>
            <Field label="Sex" htmlFor="sex">
              <Select id="sex" name="sex" defaultValue="male">
                {SEX_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Height" htmlFor="heightCm" hint={heightCm ? `= ${heightM} metres` : undefined}>
              <UnitInput
                id="heightCm"
                name="heightCm"
                type="number"
                step="0.1"
                min={50}
                max={250}
                placeholder="e.g. 162"
                unit="cm"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
              />
            </Field>
            <Field label="Weight" htmlFor="weightKg">
              <UnitInput id="weightKg" name="weightKg" type="number" step="0.1" min={2} max={400} placeholder="e.g. 70" unit="kg" required />
            </Field>
            <Field label="Activity level" htmlFor="activityLevel" className="sm:col-span-2">
              <Select id="activityLevel" name="activityLevel" defaultValue="sedentary">
                {ACTIVITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Income group" htmlFor="incomeGroup" className="sm:col-span-2">
              <Select id="incomeGroup" name="incomeGroup" defaultValue="middle">
                {INCOME_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Type of diet (preference)" htmlFor="dietPreference" className="sm:col-span-2">
              <Select id="dietPreference" name="dietPreference" defaultValue="vegetarian">
                {DIET_PREFERENCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Section>

        <Section>
          <ConditionPicker value={conditions} onChange={changeConditions} layout="section" />
        </Section>

        <Section>
          <GlycemicFields
            layout="section"
            conditions={conditions}
            status={glycemicStatus}
            labs={labs}
            onStatus={setGlycemicStatus}
            onLabs={setLabs}
            onSetDiabetes={() => changeConditions(toggleCondition(conditions, "diabetes"))}
          />
        </Section>

        <Section title="Allergies and objective">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Food allergies" htmlFor="allergies" hint="Comma-separated, e.g. peanuts, lactose">
              <input id="allergies" name="allergies" className="input h-10" placeholder="None" />
            </Field>
            <Field label="Objective / case study" htmlFor="objective">
              <textarea
                id="objective"
                name="objective"
                rows={3}
                className="input min-h-[84px] resize-y"
                placeholder="e.g. Weight reduction for a 34-yr PCOS client…"
              />
            </Field>
          </div>
        </Section>
      </div>

      {/* Estimate side card: live numbers, then the form actions */}
      <aside className="card flex flex-col gap-4 p-6 lg:sticky lg:top-24">
        <div>
          <h2 className="text-base font-medium text-np-fg">Estimate</h2>
          <p className="mt-1 text-sm text-np-muted">Updates live as you type</p>
        </div>

        {estimate ? (
          <div className="flex flex-col gap-4" aria-live="polite">
            <div>
              <div className="text-xs text-np-muted">Approximate daily target</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[40px] font-light leading-[44px] tracking-[-0.02em] text-np-fg tabular-nums">
                  {estimate.energy}
                </span>
                <span className="text-sm text-np-muted">kcal/day</span>
              </div>
            </div>
            <dl className="flex flex-col gap-3 rounded-2xl bg-np-page px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-np-muted">BMI</dt>
                <dd className="text-right font-medium tabular-nums text-np-fg">
                  {estimate.bmi} · {estimate.bmiCategory}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-np-muted">BMR</dt>
                <dd className="font-medium tabular-nums text-np-fg">{estimate.bmr} kcal</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-np-muted">TEE</dt>
                <dd className="font-medium tabular-nums text-np-fg">{estimate.tee} kcal</dd>
              </div>
              {estimate.goalAdjustment !== 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-np-muted">Goal</dt>
                  <dd className="font-medium tabular-nums text-np-fg">{fmtSigned(estimate.goalAdjustment)}</dd>
                </div>
              )}
            </dl>
            <p className="text-xs leading-4 text-np-muted">
              Mifflin–St Jeor BMR × activity × 1.1 (SDA), minus the goal deficit. You can change the target or any
              parameter on the next screen.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl bg-np-page p-4">
            <Target className="size-5 text-np-muted" strokeWidth={1.67} />
            <p className="text-sm text-np-muted">
              BMI, BMR and the daily target appear here once age, height and weight are filled in.
            </p>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button type="button" onClick={() => router.push("/dashboard")} className="btn-secondary h-11 rounded-xl">
            Cancel
          </button>
          <button type="submit" className="btn-primary h-11 flex-1 rounded-xl" disabled={loading}>
            {loading ? "Calculating…" : "Generate plan"}
          </button>
        </div>
      </aside>
    </form>
  );
}
