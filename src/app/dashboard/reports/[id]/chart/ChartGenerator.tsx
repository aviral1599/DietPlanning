"use client";

import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Chip, ChipGroup, Toggle } from "@/components/foodbank/ui";
import { INGREDIENTS } from "@/lib/foodbank/ingredients";
import { WEEKDAYS, nextMonday, type ChartPrefs, type ChartProfile } from "@/lib/foodbank/engine";
import { CUISINE_SHORT, type Cuisine, type Dish, type DishTag } from "@/lib/foodbank/types";
import type { DietPreference } from "@/lib/types";
import FoodSelector from "./FoodSelector";
import { BusyLabel, DateField, ExclusionSearch, FieldLabel, Stepper } from "./generator/parts";

const FOCUS: { value: DishTag; label: string }[] = [
  { value: "ir-friendly", label: "Insulin-friendly" },
  { value: "low-gi", label: "Low GI" },
  { value: "millet", label: "Millets" },
  { value: "high-fibre", label: "High fibre" },
  { value: "high-protein", label: "High protein" },
  { value: "iron-rich", label: "Iron-rich" },
  { value: "calcium-rich", label: "Calcium-rich" },
  { value: "traditional", label: "Traditional" },
  { value: "modern", label: "Modern / new" },
  { value: "quick", label: "Quick to cook" },
  { value: "budget", label: "Budget-friendly" },
  { value: "probiotic", label: "Probiotic" },
];
const AVOID: { value: DishTag; label: string }[] = [
  { value: "fried", label: "Fried" },
  { value: "heavy", label: "Heavy / rich" },
  { value: "festive", label: "Festive" },
  { value: "fasting", label: "Fasting foods" },
];

export default function ChartGenerator({
  initial,
  dietPreference,
  dishes,
  profile,
  clientName,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<ChartPrefs>;
  dietPreference: DietPreference;
  dishes: Dish[];
  profile: ChartProfile;
  clientName: string;
  busy?: boolean;
  submitLabel: string;
  onSubmit: (prefs: Partial<ChartPrefs>) => void;
  onCancel?: () => void;
}) {
  const [days, setDays] = useState<number>(initial?.days ?? 7);
  const [startDate, setStartDate] = useState(initial?.startDate ?? nextMonday());
  const [cuisines, setCuisines] = useState<Cuisine[]>(initial?.cuisines ?? []);
  const [nonVegDays, setNonVegDays] = useState<number[]>(initial?.nonVegDays ?? (dietPreference === "non-vegetarian" ? [2, 4, 5, 6] : []));
  const [focusTags, setFocus] = useState<DishTag[]>(initial?.focusTags ?? []);
  const [avoidTags, setAvoid] = useState<DishTag[]>(initial?.avoidTags ?? []);
  const [exIng, setExIng] = useState<string[]>(initial?.excludeIngredients ?? []);
  const [exDish, setExDish] = useState<string[]>(initial?.excludeDishes ?? []);
  const [em, setEm] = useState(initial?.includeEarlyMorning ?? true);
  const [bt, setBt] = useState(initial?.includeBedtime ?? true);
  const [search, setSearch] = useState("");
  const [preferred, setPreferred] = useState<string[]>(initial?.preferDishes ?? []);
  const [step, setStep] = useState<1 | 2>(1);

  const collect = (): Partial<ChartPrefs> => ({
    days,
    startDate,
    cuisines,
    nonVegDays,
    focusTags,
    avoidTags,
    excludeIngredients: exIng,
    excludeDishes: exDish,
    preferDishes: preferred.filter((id) => !exDish.includes(id)),
    includeEarlyMorning: em,
    includeBedtime: bt,
  });

  const matches = useMemo(() => {
    const t = search.trim().toLowerCase();
    if (t.length < 2) return [];
    const ing = INGREDIENTS.filter((i) => i.name.toLowerCase().includes(t) && !exIng.includes(i.key))
      .slice(0, 6)
      .map((i) => ({ kind: "ing" as const, key: i.key, label: i.name }));
    const ds = dishes.filter((d) => d.name.toLowerCase().includes(t) && !exDish.includes(d.id))
      .slice(0, 6)
      .map((d) => ({ kind: "dish" as const, key: d.id, label: d.name }));
    return [...ing, ...ds];
  }, [search, dishes, exIng, exDish]);

  const ingName = (k: string) => INGREDIENTS.find((i) => i.key === k)?.name ?? k;
  const dishName = (k: string) => dishes.find((d) => d.id === k)?.name ?? k;

  const steps = <Stepper step={step} onStep={setStep} included={preferred.length} excluded={exDish.length} />;

  if (step === 2) {
    return (
      <div className="space-y-5">
        {steps}
        <FoodSelector
          dishes={dishes}
          profile={profile}
          prefs={{ focusTags, avoidTags, cuisines, excludeIngredients: exIng }}
          clientName={clientName}
          preferred={preferred}
          excluded={exDish}
          onChange={(p, e) => {
            setPreferred(p);
            setExDish(e);
          }}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-np-line pt-5">
          <button className="btn-primary" disabled={busy} onClick={() => onSubmit(collect())}>
            <BusyLabel busy={busy}>{submitLabel}</BusyLabel>
          </button>
          <button className="btn-secondary" onClick={() => setStep(1)} disabled={busy}>
            <ArrowLeft size={16} strokeWidth={1.67} aria-hidden="true" />
            Back to settings
          </button>
          <span className="text-xs text-np-subtle">Included foods are used often but still rotated; excluded foods never appear.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {steps}
      <div className="flex flex-wrap gap-x-6 gap-y-5">
        <div>
          <FieldLabel>Duration</FieldLabel>
          <ChipGroup
            single
            options={[
              { value: "7", label: "1 week" },
              { value: "14", label: "2 weeks" },
              { value: "28", label: "Monthly (4 weeks)" },
            ]}
            value={[String(days)]}
            onChange={(v) => setDays(Number(v[0]))}
          />
        </div>
        <div>
          <FieldLabel htmlFor="startDate">Start date</FieldLabel>
          <DateField id="startDate" value={startDate} onChange={setStartDate} />
        </div>
        <div className="min-w-[280px] flex-1">
          <FieldLabel hint="None = mix of everything">Preferred cuisines</FieldLabel>
          <ChipGroup
            options={(Object.keys(CUISINE_SHORT) as Cuisine[]).map((c) => ({ value: c, label: CUISINE_SHORT[c] }))}
            value={cuisines}
            onChange={setCuisines}
          />
        </div>
      </div>

      {dietPreference === "non-vegetarian" && (
        <div>
          <FieldLabel hint="Chicken / fish / mutton appear only on these days; eggs any day">Non-veg days</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <Chip key={w} active={nonVegDays.includes(i)} onClick={() => setNonVegDays(nonVegDays.includes(i) ? nonVegDays.filter((x) => x !== i) : [...nonVegDays, i])}>
                {w}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-10">
        <div className="min-w-0 flex-1">
          <FieldLabel>Focus on</FieldLabel>
          <ChipGroup options={FOCUS} value={focusTags} onChange={setFocus} />
        </div>
        <div className="lg:max-w-[380px] lg:shrink-0">
          <FieldLabel>Avoid</FieldLabel>
          <ChipGroup options={AVOID} value={avoidTags} onChange={setAvoid} />
        </div>
      </div>

      <div>
        <FieldLabel hint="Dislikes, intolerances">Exclude ingredients or dishes</FieldLabel>
        <ExclusionSearch
          search={search}
          onSearch={setSearch}
          matches={matches}
          tokens={[
            ...exIng.map((k) => ({ kind: "ing" as const, key: k, label: ingName(k) })),
            ...exDish.map((k) => ({ kind: "dish" as const, key: k, label: dishName(k) })),
          ]}
          onPick={(m) => {
            if (m.kind === "ing") setExIng([...exIng, m.key]);
            else setExDish([...exDish, m.key]);
            setSearch("");
          }}
          onRemove={(t) => (t.kind === "ing" ? setExIng(exIng.filter((x) => x !== t.key)) : setExDish(exDish.filter((x) => x !== t.key)))}
        />
      </div>

      <div className="flex flex-wrap gap-6">
        <Toggle checked={em} onChange={setEm} label="Early-morning drink" />
        <Toggle checked={bt} onChange={setBt} label="Bedtime drink" />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-np-line pt-5">
        <button className="btn-primary" disabled={busy} onClick={() => setStep(2)}>
          Next: choose foods
        </button>
        <button className="btn-secondary" disabled={busy} onClick={() => onSubmit(collect())}>
          <BusyLabel busy={busy}>{`Skip and ${submitLabel.charAt(0).toLowerCase()}${submitLabel.slice(1)}`}</BusyLabel>
        </button>
        {onCancel && (
          <button className="btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
        <span className="text-xs text-np-subtle">Diet preference, allergies and condition from the assessment are always respected.</span>
      </div>
    </div>
  );
}
