"use client";

import { useEffect, useMemo, useState } from "react";
import DishDetail from "@/components/foodbank/DishDetail";
import { INGREDIENT_MAP, suitsCondition } from "@/lib/foodbank/bank";
import { useDishes, type CustomDishRow } from "@/lib/foodbank/client";
import { INGREDIENTS } from "@/lib/foodbank/ingredients";
import { CUISINE_SHORT, ROLE_LABELS, type Cuisine, type Dish, type DishRole, type DishTag } from "@/lib/foodbank/types";
import { DIET_TYPE_LABELS, FOOD_GROUP_LABELS, type DietType, type FoodGroup } from "@/lib/types";
import CustomDishEditor from "./CustomDishEditor";
import dynamic from "next/dynamic";
import { ChevronDown, Copy, Pencil, Plus, Search, SearchX, Trash2, X } from "lucide-react";
import { ConfirmDialog, DishCard, DishDialog, FilterChip, FilterRow } from "./browse/parts";

const NvifTable = dynamic(() => import("./NvifTable"), {
  loading: () => <div className="card p-6 text-sm text-np-muted">Loading reference tables…</div>,
});
import { RecipeContext } from "@/components/foodbank/RecipeEditor";
import { useRecipeBank } from "@/components/foodbank/useRecipeBank";

const DIETS = [
  { value: "veg", label: "Vegetarian" },
  { value: "egg", label: "Contains egg" },
  { value: "nonveg", label: "Non-veg" },
  { value: "vegan", label: "Vegan" },
  { value: "jain", label: "Jain" },
] as const;

const TAGS: { value: DishTag; label: string }[] = [
  { value: "ir-friendly", label: "Insulin-friendly" },
  { value: "low-carb", label: "Low-carb (LCHF)" },
  { value: "anti-inflammatory", label: "Anti-inflammatory" },
  { value: "high-protein", label: "High protein" },
  { value: "high-fibre", label: "High fibre" },
  { value: "low-gi", label: "Low GI" },
  { value: "millet", label: "Millet" },
  { value: "low-cal", label: "Low calorie" },
  { value: "iron-rich", label: "Iron-rich" },
  { value: "calcium-rich", label: "Calcium-rich" },
  { value: "probiotic", label: "Probiotic" },
  { value: "traditional", label: "Traditional" },
  { value: "modern", label: "Modern" },
  { value: "quick", label: "Quick" },
  { value: "budget", label: "Budget" },
  { value: "fasting", label: "Fasting" },
];

// Default browsing order: main meals first, drinks and condiments last.
const ROLE_ORDER: DishRole[] = ["breakfast", "one-pot", "dal", "protein", "sabzi", "staple", "salad", "raita", "soup", "snack", "fruit", "sweet", "beverage", "nuts", "side"];

const CONDITIONS: DietType[] = ["insulin-resistance", "diabetes", "pcos", "weight-loss", "weight-gain", "hypertension", "pregnancy", "high-protein", "renal"];

export default function FoodBankBrowser() {
  const [customRows, setCustomRows] = useState<CustomDishRow[]>([]);
  const [tab, setTab] = useState<"dishes" | "ingredients" | "nvif">("dishes");
  const [q, setQ] = useState("");
  const [roles, setRoles] = useState<DishRole[]>([]);
  const [cuisines, setCuisines] = useState<Cuisine[]>([]);
  const [diets, setDiets] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [conditions, setConditions] = useState<DietType[]>([]);
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [open, setOpen] = useState<Dish | null>(null);
  const [editing, setEditing] = useState<{ base?: Dish; id?: string } | null>(null);
  const [limit, setLimit] = useState(60);

  const load = () =>
    fetch("/api/foodbank/dishes")
      .then((r) => r.json())
      .then((d) => setCustomRows(d.dishes ?? []));
  useEffect(() => {
    load();
  }, []);

  const { all, custom, ingredients: customIngredients } = useDishes(customRows);
  const recipeActions = useRecipeBank({ customIngredients, setCustomRows });
  const myDishCount = custom.filter((d) => !d.hidden).length;

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = all.filter((d) => {
      if (onlyCustom && !d.custom) return false;
      if (roles.length && !roles.includes(d.role)) return false;
      if (cuisines.length && !cuisines.includes(d.cuisine)) return false;
      if (diets.length) {
        const ok = diets.some((x) =>
          x === "veg" ? d.diet.vegetarian : x === "egg" ? d.diet.eggetarian && !d.diet.vegetarian : x === "nonveg" ? !d.diet.eggetarian : x === "vegan" ? d.diet.vegan : d.diet.jain
        );
        if (!ok) return false;
      }
      for (const t of tags) if (!d.allTags.includes(t as DishTag)) return false;
      for (const c of conditions) if (!suitsCondition(d, c)) return false;
      if (terms.length) {
        const hay = `${d.name} ${d.local ?? ""} ${d.region ?? ""} ${Object.keys(d.ingredients).map((k) => INGREDIENT_MAP[k]?.name ?? k).join(" ")}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    return list.sort(
      (a, b) =>
        Number(!!b.custom) - Number(!!a.custom) ||
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
        a.name.localeCompare(b.name)
    );
  }, [all, q, roles, cuisines, diets, tags, conditions, onlyCustom]);

  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const activeFilters = roles.length + cuisines.length + diets.length + tags.length + conditions.length + (onlyCustom ? 1 : 0);

  // Same delete as before; the browser confirm() became a dialog.
  const [confirmDelete, setConfirmDelete] = useState<Dish | null>(null);
  const [deleting, setDeleting] = useState(false);
  const removeCustom = async (d: Dish) => {
    setDeleting(true);
    try {
      await fetch(`/api/foodbank/dishes/${d.id}`, { method: "DELETE" });
    } finally {
      setDeleting(false);
    }
    setConfirmDelete(null);
    setOpen(null);
    load();
  };
  const clearFilters = () => {
    setRoles([]);
    setCuisines([]);
    setDiets([]);
    setTags([]);
    setConditions([]);
    setOnlyCustom(false);
  };

  const TABS = [
    { id: "dishes", label: "Dishes" },
    { id: "ingredients", label: "Ingredients" },
    { id: "nvif", label: "NIN 1989 reference" },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-np-fg">Food bank</h1>
          <p className="mt-1 text-sm text-np-muted">
            {all.length} dishes ({myDishCount} custom) · {INGREDIENTS.length + customIngredients.length} ingredients · nutrition computed from IFCT 2017 (ICMR-NIN)
          </p>
        </div>
        <button className="btn-primary gap-1.5" onClick={() => setEditing({})}>
          <Plus className="size-4" strokeWidth={1.67} />
          New dish
        </button>
      </div>

      <div role="tablist" className="inline-flex w-fit items-center gap-1 rounded-full bg-white p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-8 rounded-full px-3.5 text-sm font-medium transition ${
              tab === t.id ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "nvif" ? (
        <NvifTable />
      ) : tab === "ingredients" ? (
        <IngredientsTable />
      ) : (
        <>
          <div className="card flex flex-col gap-4 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
                <input
                  className="input h-10 pl-10"
                  placeholder="Search dishes or ingredients, e.g. ragi, paneer, Kerala, sprouts"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setLimit(60);
                  }}
                />
              </div>
              {(q || activeFilters > 0) && (
                <>
                  <span className="text-sm tabular-nums text-np-fg">{results.length} dishes</span>
                  {activeFilters > 0 && (
                    <button className="btn-subtle h-8 gap-1 px-3 text-xs" onClick={clearFilters}>
                      <X className="size-3.5" strokeWidth={1.67} />
                      Clear {activeFilters} filter{activeFilters > 1 ? "s" : ""}
                    </button>
                  )}
                </>
              )}
            </div>
            <FilterRow label="Category">
              {(Object.keys(ROLE_LABELS) as DishRole[]).map((r) => (
                <FilterChip key={r} active={roles.includes(r)} onClick={() => toggle(roles, r, setRoles)}>{ROLE_LABELS[r]}</FilterChip>
              ))}
            </FilterRow>
            <FilterRow label="Cuisine">
              {(Object.keys(CUISINE_SHORT) as Cuisine[]).map((c) => (
                <FilterChip key={c} active={cuisines.includes(c)} onClick={() => toggle(cuisines, c, setCuisines)}>{CUISINE_SHORT[c]}</FilterChip>
              ))}
            </FilterRow>
            <FilterRow label="Diet">
              {DIETS.map((d) => (
                <FilterChip key={d.value} active={diets.includes(d.value)} onClick={() => toggle(diets, d.value as string, setDiets)}>{d.label}</FilterChip>
              ))}
              <FilterChip active={onlyCustom} onClick={() => setOnlyCustom(!onlyCustom)}>My custom dishes</FilterChip>
            </FilterRow>
            <FilterRow label="Nutrition">
              {TAGS.map((t) => (
                <FilterChip key={t.value} active={tags.includes(t.value)} onClick={() => toggle(tags, t.value as string, setTags)}>{t.label}</FilterChip>
              ))}
            </FilterRow>
            <FilterRow label="Good for">
              {CONDITIONS.map((c) => (
                <FilterChip key={c} active={conditions.includes(c)} onClick={() => toggle(conditions, c, setConditions)}>{DIET_TYPE_LABELS[c]}</FilterChip>
              ))}
            </FilterRow>
          </div>

          {results.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
                <SearchX className="size-5" strokeWidth={1.67} />
              </div>
              <div className="mt-4 text-base font-medium text-np-fg">{q ? `No dishes match “${q}”` : "No dishes match these filters"}</div>
              <p className="mt-1 text-sm text-np-muted">
                Try another dish, ingredient or region, or clear the {q ? "search" : "filters"} to see all {all.length} dishes.
              </p>
              <button
                className="btn-secondary mt-5 h-8 px-3"
                onClick={() => {
                  if (q) setQ("");
                  else clearFilters();
                  setLimit(60);
                }}
              >
                {q ? "Clear search" : "Clear filters"}
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, limit).map((d) => (
                <DishCard key={d.id} dish={d} onOpen={() => setOpen(d)} />
              ))}
            </div>
          )}
          {results.length > limit && (
            <div className="text-center">
              <button className="btn-secondary gap-1.5" onClick={() => setLimit(limit + 60)}>
                <ChevronDown className="size-4" strokeWidth={1.67} />
                Show more ({results.length - limit} more)
              </button>
            </div>
          )}
        </>
      )}

      <DishDialog
        dish={open}
        onClose={() => setOpen(null)}
        footer={
          open && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {open.custom ? (
                <>
                  <button className="btn h-8 gap-1.5 px-3 text-red-600 hover:bg-red-50" onClick={() => setConfirmDelete(open)}>
                    <Trash2 className="size-4" strokeWidth={1.67} />
                    Delete
                  </button>
                  <button className="btn-primary h-8 gap-1.5 px-3" onClick={() => { setEditing({ base: open, id: open.id }); setOpen(null); }}>
                    <Pencil className="size-4" strokeWidth={1.67} />
                    Edit dish
                  </button>
                </>
              ) : (
                <button className="btn-primary h-8 gap-1.5 px-3" onClick={() => { setEditing({ base: open }); setOpen(null); }}>
                  <Copy className="size-4" strokeWidth={1.67} />
                  Duplicate &amp; customise
                </button>
              )}
            </div>
          )
        }
      >
        {open && (
          <RecipeContext.Provider
            value={{
              ...recipeActions,
              // Close the dialog after saving so the list shows the result.
              saveNew: async (b, d) => {
                const id = await recipeActions.saveNew(b, d);
                setOpen(null);
                return id;
              },
              replace: async (b, d) => {
                await recipeActions.replace(b, d);
                setOpen(null);
              },
              restore: async (d) => {
                await recipeActions.restore?.(d);
                setOpen(null);
              },
            }}
          >
            <DishDetail dish={open} variant="coach" />
          </RecipeContext.Provider>
        )}
      </DishDialog>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete this custom dish?"
        description={<>“{confirmDelete?.name}” will be deleted from your food bank. Charts that use it will show it as missing. This can&apos;t be undone.</>}
        confirmLabel="Delete dish"
        busy={deleting}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && removeCustom(confirmDelete)}
      />

      {editing && (
        <CustomDishEditor
          base={editing.base}
          editId={editing.id}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

const TH = "h-10 px-3 text-left text-xs font-medium text-np-muted whitespace-nowrap";
const TD = "px-3 py-3 tabular-nums text-np-fg";

function IngredientsTable() {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string>("");
  const rows = INGREDIENTS.filter(
    (i) => (!group || i.group === group) && (!q || `${i.name} ${i.source}`.toLowerCase().includes(q.toLowerCase()))
  );
  const groups = Array.from(new Set(INGREDIENTS.map((i) => i.group)));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-[320px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-np-fg" strokeWidth={1.67} />
          <input className="input h-10 bg-white pl-10" placeholder="Search ingredient" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input h-10 w-auto min-w-[200px] bg-white" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Food group">
          <option value="">All groups</option>
          {groups.map((g) => (
            <option key={g} value={g}>
              {g === "OTHER" ? "Condiments & other" : FOOD_GROUP_LABELS[g as FoodGroup]}
            </option>
          ))}
        </select>
        <span className="text-xs text-np-muted">Per 100 g edible portion (100 ml for liquids)</span>
      </div>
      <div className="card overflow-hidden px-3 py-2">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-np-line">
                {["Ingredient", "kcal", "Protein", "Fat", "Carbs", "Fibre", "Ca mg", "Fe mg", "Na mg", "K mg", "Vit C", "Source"].map((h, i) => (
                  <th key={h} className={`${TH} ${i > 0 && i < 11 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.key} className="border-b border-np-line last:border-0">
                  <td className="whitespace-nowrap px-3 py-3 text-np-fg">{i.name}</td>
                  <td className={`${TD} text-right`}>{Math.round(i.per100.kcal)}</td>
                  <td className={`${TD} text-right`}>{i.per100.protein.toFixed(1)}</td>
                  <td className={`${TD} text-right`}>{i.per100.fat.toFixed(1)}</td>
                  <td className={`${TD} text-right`}>{i.per100.carbs.toFixed(1)}</td>
                  <td className={`${TD} text-right`}>{i.per100.fibre.toFixed(1)}</td>
                  <td className={`${TD} text-right`}>{Math.round(i.per100.calcium)}</td>
                  <td className={`${TD} text-right`}>{i.per100.iron.toFixed(1)}</td>
                  <td className={`${TD} text-right`}>{Math.round(i.per100.sodium)}</td>
                  <td className={`${TD} text-right`}>{Math.round(i.per100.potassium)}</td>
                  <td className={`${TD} text-right`}>{Math.round(i.per100.vitaminC)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-np-muted">{i.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="py-10 text-center text-sm text-np-muted">No ingredients match.</div>}
        </div>
      </div>
    </div>
  );
}
