"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { DishDialog, Field, NutrientTile, PickChip, Select, Switch, Tag, UnitInput } from "./edit/fields";
import { computeDish, formatPortion, scaled } from "@/lib/foodbank/bank";
import { INGREDIENT_MAP } from "@/lib/foodbank/bank";
import { cookedNote } from "@/lib/foodbank/cooked";
import { CUISINE_LABELS, NUTRIENT_KEYS, NUTRIENT_META, ROLE_LABELS, tagLabel, type Cuisine, type Dish, type DishRole, type DishTag, type Nutrients } from "@/lib/foodbank/types";
import { DIET_TYPE_LABELS, MEAL_TIMES, MEAL_TIME_LABELS, type DietType, type MealTime } from "@/lib/types";

const STYLE_TAGS: { value: DishTag; label: string }[] = [
  { value: "traditional", label: "Traditional" },
  { value: "modern", label: "Modern" },
  { value: "fusion", label: "Fusion" },
  { value: "comfort", label: "Comfort" },
  { value: "festive", label: "Festive" },
  { value: "quick", label: "Quick" },
  { value: "no-cook", label: "No-cook" },
  { value: "steamed", label: "Steamed" },
  { value: "baked", label: "Baked" },
  { value: "grilled", label: "Grilled" },
  { value: "fried", label: "Fried" },
  { value: "fermented", label: "Fermented" },
  { value: "millet", label: "Millet" },
  { value: "light", label: "Light" },
  { value: "heavy", label: "Heavy" },
  { value: "kid-friendly", label: "Kid-friendly" },
  { value: "fasting", label: "Fasting" },
];

const CONDITIONS = Object.keys(DIET_TYPE_LABELS).filter((k) => k !== "general") as DietType[];

export default function CustomDishEditor({
  base,
  editId,
  onClose,
  onSaved,
}: {
  base?: Dish;
  editId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(base ? (editId ? base.name : `${base.name} (custom)`) : "");
  const [local, setLocal] = useState(base?.local ?? "");
  const [role, setRole] = useState<DishRole>(base?.role ?? "sabzi");
  const [cuisine, setCuisine] = useState<Cuisine>(base?.cuisine ?? "pan-indian");
  const [region, setRegion] = useState(base?.region ?? "");
  const [slots, setSlots] = useState<MealTime[]>(base?.slots ?? ["lunch", "dinner"]);
  const [unit, setUnit] = useState(base?.unit ?? { label: "katori", plural: "katoris", default: 1, step: 0.5, min: 0.5, max: 2.5, note: "" });
  const [ingredients, setIngredients] = useState<Record<string, number>>(base?.ingredients ?? {});
  const [tags, setTags] = useState<DishTag[]>(base?.tags ?? []);
  const [gi, setGi] = useState<string>(base?.gi ?? "");
  const [freq, setFreq] = useState<string>(base?.freq ?? "regular");
  const [goodFor, setGoodFor] = useState<DietType[]>(base?.goodFor ?? []);
  const [avoidFor, setAvoidFor] = useState<DietType[]>(base?.avoidFor ?? []);
  const [method, setMethod] = useState(base?.method ?? "");
  const [manual, setManual] = useState(false);
  const [manualVals, setManualVals] = useState<Partial<Record<keyof Nutrients, string>>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = useMemo(() => {
    const t = search.trim().toLowerCase();
    if (!t) return [];
    // Built-in ingredients plus the coach's own (registered in INGREDIENT_MAP).
    return Object.values(INGREDIENT_MAP).filter((i) => i.name.toLowerCase().includes(t) && !(i.key in ingredients)).slice(0, 8);
  }, [search, ingredients]);

  const manualPerUnit = useMemo(() => {
    if (!manual) return null;
    const o: Partial<Nutrients> = {};
    for (const k of NUTRIENT_KEYS) if (manualVals[k] !== undefined && manualVals[k] !== "") o[k] = Number(manualVals[k]);
    return Object.keys(o).length ? o : null;
  }, [manual, manualVals]);

  const preview = useMemo(
    () =>
      computeDish(
        { id: "preview", name: name || "Preview", cuisine, role, slots, unit, ingredients, tags },
        { manualPerUnit }
      ),
    [name, cuisine, role, slots, unit, ingredients, tags, manualPerUnit]
  );
  const portion = scaled(preview.perUnit, unit.default);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(editId ? `/api/foodbank/dishes/${editId}` : "/api/foodbank/dishes", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, local, role, cuisine, region, slots, unit, ingredients, tags,
          gi: gi || undefined, freq, goodFor, avoidFor, method, manualPerUnit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const conditionOptions = CONDITIONS.map((c) => ({ value: c, label: DIET_TYPE_LABELS[c] }));

  return (
    <DishDialog
      onClose={onClose}
      title={editId ? "Edit custom dish" : "New custom dish"}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-red-600">{error}</span>
          <div className="flex gap-2">
            <button className="btn btn-subtle" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save dish"}</button>
          </div>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Field label="Dish name" htmlFor="dn">
            <input id="dn" className="input h-10" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ragi Mudde" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Local name (optional)" htmlFor="dl">
              <input id="dl" className="input h-10" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="e.g. Kothimbir vadi" />
            </Field>
            <Field label="Region (optional)" htmlFor="dreg">
              <input id="dreg" className="input h-10" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="e.g. Karnataka" />
            </Field>
            <Field label="Category" htmlFor="dr">
              <Select id="dr" value={role} onChange={(e) => setRole(e.target.value as DishRole)}>
                {(Object.keys(ROLE_LABELS) as DishRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </Select>
            </Field>
            <Field label="Cuisine" htmlFor="dc">
              <Select id="dc" value={cuisine} onChange={(e) => setCuisine(e.target.value as Cuisine)}>
                {(Object.keys(CUISINE_LABELS) as Cuisine[]).map((c) => <option key={c} value={c}>{CUISINE_LABELS[c]}</option>)}
              </Select>
            </Field>
          </div>

          <ChipField
            label="Suitable meal times"
            options={MEAL_TIMES.map((m) => ({ value: m, label: MEAL_TIME_LABELS[m] }))}
            value={slots}
            onChange={setSlots}
          />

          <div>
            <div className="mb-3 text-sm font-medium text-np-fg">Portion unit</div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Unit" htmlFor="du">
                <input id="du" className="input h-10" value={unit.label} onChange={(e) => setUnit({ ...unit, label: e.target.value })} placeholder="katori" />
              </Field>
              <Field label="Plural" htmlFor="dup">
                <input id="dup" className="input h-10" value={unit.plural} onChange={(e) => setUnit({ ...unit, plural: e.target.value })} placeholder="katoris" />
              </Field>
              <Field label="Note" htmlFor="dun">
                <input id="dun" className="input h-10" value={unit.note ?? ""} onChange={(e) => setUnit({ ...unit, note: e.target.value })} placeholder="≈150 g cooked" />
              </Field>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {(["default", "step", "min", "max"] as const).map((k) => (
                <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)} htmlFor={`du-${k}`}>
                  <UnitInput id={`du-${k}`} type="number" step="0.5" min="0" value={unit[k]} onChange={(e) => setUnit({ ...unit, [k]: Number(e.target.value) })} />
                </Field>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium text-np-fg">Ingredients per 1 {unit.label || "unit"} (raw weight)</div>
              <Switch checked={manual} onChange={setManual} label="Enter nutrition manually" />
            </div>
            {!manual && (
              <>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
                  <input
                    className="input h-10 pl-9"
                    placeholder="Search to add an ingredient, e.g. moong, ghee, spinach"
                    aria-label="Add an ingredient"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {matches.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-np-line bg-white py-1 shadow-lg">
                      {matches.map((i) => (
                        <button key={i.key} className="flex w-full justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-np-fill" onClick={() => { setIngredients({ ...ingredients, [i.key]: 10 }); setSearch(""); }}>
                          <span className="text-np-fg">{i.name}</span>
                          <span className="text-xs text-np-muted">{Math.round(i.per100.kcal)} kcal/100 g</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <ul className="mt-3 divide-y divide-np-line rounded-xl border border-np-line">
                  {Object.entries(ingredients).map(([k, g]) => {
                    const ing = INGREDIENT_MAP[k];
                    return (
                      <li key={k} className="flex items-center gap-2 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm text-np-fg">{ing?.name ?? k}</div>
                          {cookedNote(k, g) && <div className="text-xs text-np-muted">Raw weight · {cookedNote(k, g)}</div>}
                        </div>
                        <UnitInput
                          className="w-[88px] shrink-0"
                          type="number"
                          min="0"
                          step="1"
                          unit={ing?.liquid ? "ml" : "g"}
                          value={g}
                          onChange={(e) => setIngredients({ ...ingredients, [k]: Number(e.target.value) })}
                          aria-label={`${ing?.name} grams`}
                        />
                        <button
                          className="flex size-8 shrink-0 items-center justify-center rounded-md text-np-fg hover:bg-np-fill hover:text-red-600"
                          onClick={() => { const n = { ...ingredients }; delete n[k]; setIngredients(n); }}
                          aria-label={`Remove ${ing?.name}`}
                        >
                          <X className="size-4" strokeWidth={1.67} />
                        </button>
                      </li>
                    );
                  })}
                  {Object.keys(ingredients).length === 0 && <li className="px-3 py-6 text-center text-sm text-np-muted">No ingredients yet</li>}
                </ul>
              </>
            )}
            {manual && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {NUTRIENT_KEYS.map((k) => (
                    <Field key={k} label={NUTRIENT_META[k].label} htmlFor={`mv-${k}`}>
                      <UnitInput
                        id={`mv-${k}`}
                        type="number"
                        min="0"
                        step="0.1"
                        unit={NUTRIENT_META[k].unit}
                        value={manualVals[k] ?? ""}
                        onChange={(e) => setManualVals({ ...manualVals, [k]: e.target.value })}
                      />
                    </Field>
                  ))}
                </div>
                <p className="mt-3 text-xs text-np-muted">Values per 1 {unit.label || "unit"}, e.g. from a product label.</p>
              </>
            )}
          </div>

          <ChipField label="Tags" options={STYLE_TAGS} value={tags} onChange={setTags} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Glycaemic index" htmlFor="gi">
              <Select id="gi" value={gi} onChange={(e) => setGi(e.target.value)}>
                <option value="">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </Select>
            </Field>
            <Field label="How often in plans" htmlFor="fq">
              <Select id="fq" value={freq} onChange={(e) => setFreq(e.target.value)}>
                <option value="daily">Daily staple</option><option value="regular">Regular (2–3×/week)</option><option value="weekly">Weekly</option><option value="occasional">Occasional treat</option>
              </Select>
            </Field>
          </div>
          <ChipField label="Especially good for" options={conditionOptions} value={goodFor} onChange={setGoodFor} />
          <ChipField label="Avoid for" options={conditionOptions} value={avoidFor} onChange={setAvoidFor} danger />
          <Field label="Method" htmlFor="mt">
            <textarea id="mt" className="input min-h-[88px]" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Short cooking instructions for the client" />
          </Field>
        </div>

        <div>
          <div className="sticky top-0 rounded-[20px] bg-np-page p-4">
            <div className="text-xs text-np-muted">Live nutrition · {formatPortion(preview, unit.default)}</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {NUTRIENT_KEYS.map((k) => (
                <NutrientTile
                  key={k}
                  label={NUTRIENT_META[k].label}
                  value={k === "kcal" || NUTRIENT_META[k].unit !== "g" ? Math.round(portion[k]) : portion[k].toFixed(1)}
                  unit={NUTRIENT_META[k].unit}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {preview.diet.vegetarian ? <Tag tone="lime">Vegetarian</Tag> : <Tag tone="red">Non-veg / egg</Tag>}
              {preview.diet.vegan && <Tag tone="lime">Vegan</Tag>}
              {preview.diet.jain && <Tag tone="lime">Jain</Tag>}
              {preview.autoTags.map((t) => <Tag key={t} tone={t === "ir-friendly" ? "amber" : "neutral"}>{tagLabel(t)}</Tag>)}
              {preview.allergens.map((a) => <Tag key={a} tone="red">{a}</Tag>)}
            </div>
            <p className="mt-3 text-xs text-np-muted">Diet suitability, allergens and nutrition tags are derived automatically from the ingredients.</p>
          </div>
        </div>
      </div>
    </DishDialog>
  );
}

/** Labelled multi-select chip row (same selection logic as the shared ChipGroup). */
function ChipField<T extends string>({
  label,
  options,
  value,
  onChange,
  danger,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (v: T[]) => void;
  danger?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 text-xs font-medium text-np-fg">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <PickChip key={o.value} danger={danger} active={on} onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}>
              {o.label}
            </PickChip>
          );
        })}
      </div>
    </div>
  );
}
