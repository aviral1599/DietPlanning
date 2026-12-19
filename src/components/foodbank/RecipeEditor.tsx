"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { computeDish, dishToData, INGREDIENT_MAP } from "@/lib/foodbank/bank";
import { cookedNote } from "@/lib/foodbank/cooked";
import {
  ALLERGEN_LABELS,
  GROCERY_CATEGORY,
  NUTRIENT_KEYS,
  NUTRIENT_META,
  type Allergen,
  type AnimalSource,
  type CustomDishData,
  type CustomIngredientData,
  type Dish,
  type Ingredient,
  type IngredientGroup,
} from "@/lib/foodbank/types";
import { FOOD_GROUP_LABELS, type FoodGroup } from "@/lib/types";
import { ArrowLeftRight, CopyPlus, Pencil, Plus, RotateCcw, Search, UserRound, X } from "lucide-react";
import { Field, PickChip, Select, SaveChoice, UnitInput } from "@/app/dashboard/food-bank/edit/fields";

// ---------------------------------------------------------------------------
// What a screen lets the coach do with an edited recipe. Provided by the
// diet chart (all three options) and the food bank (save as new / replace).
// ---------------------------------------------------------------------------

export interface RecipeActions {
  /** Built-in + this coach's own ingredients, for the "add ingredient" search. */
  ingredients: Ingredient[];
  addIngredient: (data: Omit<CustomIngredientData, "kind">) => Promise<Ingredient>;
  saveNew: (base: Dish, data: CustomDishData) => Promise<string>;
  replace: (base: Dish, data: CustomDishData) => Promise<void>;
  /** Only inside a client's chart: a version used every time in this chart. */
  forClient?: (base: Dish, data: CustomDishData) => Promise<string>;
  restore?: (dish: Dish) => Promise<void>;
}

export const RecipeContext = createContext<RecipeActions | null>(null);
export const useRecipeActions = () => useContext(RecipeContext);

const fmt = (v: number) => (Math.round(v * 10) / 10).toString();
const fmt2 = (v: number) => (Math.round(v * 100) / 100).toString();

/**
 * Ingredients table for a dish. With recipe actions available it can switch
 * to edit mode: change grams, remove, add (from the list or brand-new), see
 * nutrition update live, then save the result.
 */
export default function IngredientsSection({
  dish,
  units,
  showSources,
  onUseNew,
}: {
  dish: Dish;
  units: number;
  showSources: boolean;
  /** "Save as new dish" inside a chart also puts the new dish here. */
  onUseNew?: (newId: string) => void;
}) {
  const actions = useRecipeActions();
  const [editing, setEditing] = useState(false);
  const entries = Object.entries(dish.ingredients);
  if (!entries.length && !actions) return null;

  if (editing && actions) {
    return <RecipeEditor dish={dish} units={units} actions={actions} onClose={() => setEditing(false)} onUseNew={onUseNew} />;
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-np-fg">
          Ingredients (raw weight)
          {entries.some(([k]) => cookedNote(k, 1)) && <span className="ml-1 font-normal text-np-muted">· cooked weight shown for pulses & grains</span>}
        </div>
        {actions && (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-np-fg hover:underline"
            onClick={() => setEditing(true)}
          >
            <Pencil className="size-3.5" strokeWidth={1.67} />
            Edit ingredients
          </button>
        )}
      </div>
      {entries.length > 0 ? (
        <ul className="divide-y divide-np-line rounded-xl border border-np-line">
          {entries.map(([k, g]) => {
            const ing = INGREDIENT_MAP[k];
            return (
              <li key={k} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 text-np-fg">{ing?.name ?? k}</span>
                {showSources && <span className="hidden text-[11px] text-np-subtle sm:inline">{ing?.source}</span>}
                <span className="whitespace-nowrap text-right tabular-nums text-np-neutral-fg">
                  {fmt(g * units)} {ing?.liquid ? "ml" : "g"}
                  {cookedNote(k, g * units) && <span className="block text-[11px] text-np-muted">{cookedNote(k, g * units)}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-np-muted">No ingredient list — nutrition was entered manually.</p>
      )}
      {actions?.restore && dish.replaces && dish.replaceActive && (
        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-np-neutral-fg hover:underline"
          onClick={() => actions.restore?.(dish)}
        >
          <RotateCcw className="size-3.5" strokeWidth={1.67} />
          Restore the original food bank recipe
        </button>
      )}
    </div>
  );
}

function RecipeEditor({
  dish,
  units,
  actions,
  onClose,
  onUseNew,
}: {
  dish: Dish;
  units: number;
  actions: RecipeActions;
  onClose: () => void;
  onUseNew?: (newId: string) => void;
}) {
  // Quantities are edited for the portion shown (e.g. 2 rotis) and stored per unit.
  // `orig`/`qty0` remember the starting value so untouched rows keep their exact amount.
  const [rows, setRows] = useState<{ key: string; qty: string; qty0?: string; orig?: number }[]>(
    Object.entries(dish.ingredients).map(([key, g]) => ({ key, qty: fmt2(g * units), qty0: fmt2(g * units), orig: g }))
  );
  const [q, setQ] = useState("");
  const [newIng, setNewIng] = useState(false);
  const [name, setName] = useState(dish.name);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const perUnit = useMemo(() => {
    const out: Record<string, number> = {};
    for (const r of rows) {
      if (r.orig != null && r.qty === r.qty0) {
        out[r.key] = r.orig;
        continue;
      }
      const v = Number(r.qty);
      if (Number.isFinite(v) && v > 0) out[r.key] = Math.round((v / units) * 1000) / 1000;
    }
    return out;
  }, [rows, units]);

  const changed = rows.length !== Object.keys(dish.ingredients).length || rows.some((r) => r.orig == null || r.qty !== r.qty0);
  const incomplete = rows.some((r) => !(Number(r.qty) > 0));
  const preview = useMemo(() => {
    try {
      return computeDish({ ...dish, ingredients: perUnit });
    } catch {
      return null;
    }
  }, [dish, perUnit]);
  const before = dish.perUnit;
  const after = preview?.perUnit;

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return actions.ingredients.filter((i) => i.name.toLowerCase().includes(t) && !rows.some((r) => r.key === i.key)).slice(0, 8);
  }, [q, actions.ingredients, rows]);

  const data = (): CustomDishData => ({ ...dishToData(dish), name: name.trim() || dish.name, ingredients: perUnit });

  const run = async (label: string, fn: () => Promise<void>) => {
    setError(null);
    if (!name.trim()) return setError("Give the dish a name.");
    if (!Object.keys(perUnit).length) return setError("Add at least one ingredient.");
    setBusy(label);
    try {
      await fn();
      onClose();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not save.");
    } finally {
      setBusy(null);
    }
  };

  const icon = "size-5";
  return (
    <div className="rounded-[20px] border border-np-line bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-np-fg">
          Edit ingredients · for {units} {units <= 1 ? dish.unit.label : dish.unit.plural}
        </div>
        <button type="button" className="btn btn-subtle h-8 px-3" onClick={onClose}>
          Cancel
        </button>
      </div>

      {rows.length > 0 && (
        <ul className="divide-y divide-np-line">
          {rows.map((r, i) => {
            const ing = INGREDIENT_MAP[r.key];
            const ok = Number(r.qty) > 0;
            return (
              <li key={r.key} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-np-fg">{ing?.name ?? r.key}</div>
                  {cookedNote(r.key, Number(r.qty)) && (
                    <div className="text-xs text-np-muted">Raw weight · {cookedNote(r.key, Number(r.qty))}</div>
                  )}
                </div>
                <UnitInput
                  className="w-[88px] shrink-0"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  aria-label={`Quantity of ${ing?.name ?? r.key}`}
                  unit={ing?.liquid ? "ml" : "g"}
                  invalid={!ok}
                  value={r.qty}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))}
                />
                <button
                  type="button"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-np-fg hover:bg-np-fill hover:text-red-600"
                  aria-label={`Remove ${ing?.name ?? r.key}`}
                  onClick={() => setRows(rows.filter((_, j) => j !== i))}
                >
                  <X className="size-4" strokeWidth={1.67} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
        <input
          className="input h-10 pl-9"
          placeholder="Search to add an ingredient, e.g. paneer, flax, ghee"
          aria-label="Add an ingredient"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {matches.length > 0 && (
          <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-np-line bg-white py-1 shadow-lg">
            {matches.map((m) => (
              <li key={m.key}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-np-fill"
                  onClick={() => {
                    setRows([...rows, { key: m.key, qty: "" }]);
                    setQ("");
                  }}
                >
                  <span className="text-np-fg">{m.name}</span>
                  <span className="text-xs text-np-muted">{m.source === "Added by coach" ? "my ingredient" : `${Math.round(m.per100.kcal)} kcal/100 g`}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {!newIng ? (
        <button type="button" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-np-fg hover:underline" onClick={() => setNewIng(true)}>
          <Plus className="size-4" strokeWidth={1.67} />
          Not in the list? Add a new ingredient
        </button>
      ) : (
        <NewIngredientForm
          initialName={q}
          onCancel={() => setNewIng(false)}
          onSave={async (d) => {
            const ing = await actions.addIngredient(d);
            setRows((r) => [...r, { key: ing.key, qty: "" }]);
            setNewIng(false);
            setQ("");
          }}
        />
      )}

      {after && (
        <div className="mt-3 rounded-xl bg-np-fill px-3 py-2.5">
          <div className="text-sm font-medium tabular-nums text-np-fg">
            {Math.round(after.kcal * units)} kcal · P {fmt(after.protein * units)} g · C {fmt(after.carbs * units)} g · F {fmt(after.fat * units)} g
          </div>
          {changed && (
            <div className="text-xs tabular-nums text-np-muted">
              Was {Math.round(before.kcal * units)} kcal · P {fmt(before.protein * units)} g
            </div>
          )}
        </div>
      )}

      {changed && (
        <div className="mt-4 space-y-3 border-t border-np-line pt-4">
          <Field label="Dish name" htmlFor={`rn-${dish.id}`}>
            <input id={`rn-${dish.id}`} className="input h-10" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {incomplete && <p className="text-xs text-np-pending-fg">Enter a quantity for every ingredient (or remove it).</p>}
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex flex-col gap-2">
            {actions.forClient && (
              <SaveChoice
                primary
                icon={<UserRound className={icon} strokeWidth={1.67} />}
                title={busy === "client" ? "Saving…" : "Customised for this client"}
                sub="Used every time this dish appears in this client’s chart"
                disabled={!!busy || incomplete}
                onClick={() => run("client", async () => void (await actions.forClient!(dish, data())))}
              />
            )}
            <SaveChoice
              icon={<CopyPlus className={icon} strokeWidth={1.67} />}
              title={busy === "new" ? "Saving…" : "Save as a new dish"}
              sub={<>Added to your food bank{onUseNew ? " and used here" : ""}; the original stays</>}
              disabled={!!busy || incomplete}
              onClick={() =>
                run("new", async () => {
                  const id = await actions.saveNew(dish, data());
                  onUseNew?.(id);
                })
              }
            />
            <SaveChoice
              icon={<ArrowLeftRight className={icon} strokeWidth={1.67} />}
              title={busy === "replace" ? "Saving…" : "Replace this dish"}
              sub="In your food bank and all your clients’ charts"
              disabled={!!busy || incomplete}
              onClick={() => {
                const msg = dish.custom
                  ? `Update “${dish.name}”? Every chart that uses it will show the new recipe.`
                  : `Replace “${dish.name}” with your version? It replaces the dish in your food bank, new charts and all your clients’ existing charts. You can restore the original from the Food Bank later.`;
                if (confirm(msg)) run("replace", () => actions.replace(dish, data()));
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Brand-new ingredient (saved to the coach's own ingredient list)
// ---------------------------------------------------------------------------

const GROUPS = Object.keys(GROCERY_CATEGORY) as IngredientGroup[];
const groupLabel = (g: IngredientGroup) => (g === "OTHER" ? "Other (spices, condiments, drinks…)" : FOOD_GROUP_LABELS[g as FoodGroup]);
const FOOD_TYPES: { value: "" | AnimalSource; label: string }[] = [
  { value: "", label: "Plant-based" },
  { value: "dairy", label: "Dairy" },
  { value: "egg", label: "Egg" },
  { value: "meat", label: "Meat / poultry" },
  { value: "fish", label: "Fish / seafood" },
  { value: "honey", label: "Honey" },
];
const MAIN_NUTRIENTS = ["kcal", "protein", "carbs", "fat", "fibre"] as const;

function NewIngredientForm({
  initialName,
  onSave,
  onCancel,
}: {
  initialName: string;
  onSave: (d: Omit<CustomIngredientData, "kind">) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [group, setGroup] = useState<IngredientGroup>("OTHER");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [animal, setAnimal] = useState<"" | AnimalSource>("");
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [root, setRoot] = useState(false);
  const [liquid, setLiquid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!name.trim()) return setError("Name is required.");
    const per100 = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, Number(vals[k]) || 0])) as unknown as CustomIngredientData["per100"];
    if (!per100.kcal && !per100.protein && !per100.carbs && !per100.fat) return setError("Enter the nutrition per 100 g.");
    setBusy(true);
    try {
      await onSave({ name: name.trim(), group, per100, animal: animal || undefined, allergens, root, liquid });
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not save the ingredient.");
    } finally {
      setBusy(false);
    }
  };

  const numInput = (k: (typeof NUTRIENT_KEYS)[number]) => (
    <Field key={k} label={NUTRIENT_META[k].label} htmlFor={`ni-${k}`}>
      <UnitInput
        id={`ni-${k}`}
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        unit={NUTRIENT_META[k].unit}
        value={vals[k] ?? ""}
        onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
      />
    </Field>
  );

  return (
    <div className="mt-3 space-y-4 rounded-xl bg-np-fill p-4">
      <div>
        <div className="text-sm font-medium text-np-fg">New ingredient</div>
        <div className="text-xs text-np-muted">Saved to your ingredient list</div>
      </div>
      <Field label="Name" htmlFor="ni-name">
        <input id="ni-name" className="input h-10" placeholder="e.g. Whey protein (unflavoured)" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Food group" htmlFor="ni-group">
          <Select id="ni-group" value={group} onChange={(e) => setGroup(e.target.value as IngredientGroup)}>
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {groupLabel(g)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Food type" htmlFor="ni-type">
          <Select id="ni-type" value={animal} onChange={(e) => setAnimal(e.target.value as "" | AnimalSource)}>
            {FOOD_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-medium text-np-fg">Per 100 {liquid ? "ml" : "g"}</div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{MAIN_NUTRIENTS.map(numInput)}</div>
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-np-neutral-fg">Minerals & vitamins (optional)</summary>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {NUTRIENT_KEYS.filter((k) => !(MAIN_NUTRIENTS as readonly string[]).includes(k)).map(numInput)}
          </div>
        </details>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-medium text-np-fg">Contains allergens</div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ALLERGEN_LABELS) as Allergen[]).map((a) => (
            <PickChip key={a} danger active={allergens.includes(a)} onClick={() => setAllergens(allergens.includes(a) ? allergens.filter((x) => x !== a) : [...allergens, a])}>
              {ALLERGEN_LABELS[a]}
            </PickChip>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-np-fg">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-np-primary" checked={root} onChange={(e) => setRoot(e.target.checked)} /> Grows underground (not Jain)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-np-primary" checked={liquid} onChange={(e) => setLiquid(e.target.checked)} /> Liquid (measured in ml)
        </label>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>
          {busy ? "Saving…" : "Save ingredient"}
        </button>
      </div>
    </div>
  );
}
