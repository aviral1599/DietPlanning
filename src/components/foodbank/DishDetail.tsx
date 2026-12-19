"use client";

import { DIET_TYPE_LABELS, FOOD_GROUP_LABELS, type DietType, type FoodGroup, MEAL_TIME_LABELS } from "@/lib/types";
import { formatPortion, scaled } from "@/lib/foodbank/bank";
import IngredientsSection from "./RecipeEditor";
import { ALLERGEN_LABELS, CUISINE_LABELS, glBand, NUTRIENT_KEYS, NUTRIENT_META, ROLE_LABELS, tagLabel, type Dish } from "@/lib/foodbank/types";
import { Chip, DietMark } from "./ui";

export default function DishDetail({
  dish,
  units,
  showSources = true,
  onUseNew,
  variant = "default",
}: {
  dish: Dish;
  units?: number;
  showSources?: boolean;
  /** In a chart: "Save as new dish" also puts the new dish in this spot. */
  onUseNew?: (newId: string) => void;
  /** "coach": the two-column food bank layout (Figma "Food bank · dish details"). Other callers keep the default. */
  variant?: "default" | "coach";
}) {
  if (variant === "coach") return <CoachDishDetail dish={dish} units={units} showSources={showSources} onUseNew={onUseNew} />;
  const u = units ?? dish.unit.default;
  const n = scaled(dish.perUnit, u);
  const one = dish.perUnit;
  const diet = dish.diet;

  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <DietMark dish={dish} size={14} />
        <span className="font-semibold text-slate-900">{dish.name}</span>
        {dish.local && <span className="text-slate-400">· {dish.local}</span>}
        {dish.custom && !dish.hidden && !dish.replaces && <Chip look="classic" size="sm" tone="blue">Custom</Chip>}
        {dish.hidden && <Chip look="classic" size="sm" tone="amber">Customised for this client</Chip>}
        {dish.replaces && dish.replaceActive && <Chip look="classic" size="sm" tone="blue">My version</Chip>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip look="classic" size="sm">{ROLE_LABELS[dish.role]}</Chip>
        <Chip look="classic" size="sm">{CUISINE_LABELS[dish.cuisine]}{dish.region ? ` · ${dish.region}` : ""}</Chip>
        {dish.gi && <Chip look="classic" size="sm" tone={dish.gi === "low" ? "brand" : dish.gi === "high" ? "red" : "amber"}>GI: {dish.gi}</Chip>}
        {dish.glPerUnit > 0 && (
          <Chip look="classic"
            size="sm"
            tone={glBand(dish.glPerUnit * u) === "low" ? "brand" : glBand(dish.glPerUnit * u) === "high" ? "red" : "amber"}
            title="Estimated glycaemic load of this portion (GI category × available carbohydrate). ≤10 low, 11–19 medium, ≥20 high."
          >
            GL ≈ {Math.round(dish.glPerUnit * u)} ({glBand(dish.glPerUnit * u)})
          </Chip>
        )}
        {dish.allTags.map((t) => (
          <Chip look="classic" key={t} size="sm" tone={t === "ir-friendly" ? "amber" : "brand"}>{tagLabel(t)}</Chip>
        ))}
      </div>

      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Nutrition — {formatPortion(dish, u)}
          {dish.unit.note && <span className="font-normal normal-case text-slate-400"> ({dish.unit.note}{u !== 1 ? " per unit" : ""})</span>}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {NUTRIENT_KEYS.map((k) => (
            <div key={k} className="rounded-lg bg-slate-50 px-2.5 py-1.5">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">{NUTRIENT_META[k].label}</div>
              <div className="font-semibold tabular-nums text-slate-800">
                {k === "kcal" || NUTRIENT_META[k].unit === "mg" || NUTRIENT_META[k].unit === "µg" ? Math.round(n[k]) : n[k].toFixed(1)}
                <span className="ml-0.5 text-[10px] font-normal text-slate-400">{NUTRIENT_META[k].unit}</span>
              </div>
            </div>
          ))}
        </div>
        {u !== 1 && (
          <div className="mt-1 text-[11px] text-slate-400">
            Per 1 {dish.unit.label}: {Math.round(one.kcal)} kcal · P {one.protein.toFixed(1)} g · C {one.carbs.toFixed(1)} g · F {one.fat.toFixed(1)} g
          </div>
        )}
      </div>

      <IngredientsSection dish={dish} units={u} showSources={showSources} onUseNew={onUseNew} />

      {Object.keys(dish.exchanges).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Exchanges:</span>
          {Object.entries(dish.exchanges)
            .filter(([, v]) => (v ?? 0) * u >= 0.1)
            .map(([g, v]) => (
              <Chip look="classic" key={g} size="sm">
                {FOOD_GROUP_LABELS[g as FoodGroup]} × {(Math.round((v ?? 0) * u * 10) / 10).toString()}
              </Chip>
            ))}
        </div>
      )}

      {dish.method && (
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">How to make</div>
          <p className="leading-relaxed text-slate-600">{dish.method}</p>
        </div>
      )}

      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <span className="font-semibold text-slate-500">Suitable for: </span>
          <span className="text-slate-600">
            {[diet.vegetarian && "Vegetarian", diet.eggetarian && !diet.vegetarian && "Eggetarian", diet.vegan && "Vegan", diet.jain && "Jain", !diet.eggetarian && "Non-veg"]
              .filter(Boolean)
              .join(", ")}
          </span>
        </div>
        <div>
          <span className="font-semibold text-slate-500">Meals: </span>
          <span className="text-slate-600">{dish.slots.map((s) => MEAL_TIME_LABELS[s]).join(", ")}</span>
        </div>
        {dish.allergens.length > 0 && (
          <div>
            <span className="font-semibold text-red-600">Contains: </span>
            <span className="text-slate-600">{dish.allergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}</span>
          </div>
        )}
        {dish.goodFor && dish.goodFor.length > 0 && (
          <div>
            <span className="font-semibold text-brand-700">Good for: </span>
            <span className="text-slate-600">{dish.goodFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}</span>
          </div>
        )}
        {dish.avoidFor && dish.avoidFor.length > 0 && (
          <div>
            <span className="font-semibold text-amber-700">Avoid in: </span>
            <span className="text-slate-600">{dish.avoidFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Coach layout (food bank dialog): tags, then ingredients + method on the left
 * and the nutrition panel + facts on the right.
 * ------------------------------------------------------------------------- */

type Tone = "lime" | "amber" | "red" | "neutral";

function Tag({ tone = "neutral", title, children }: { tone?: Tone; title?: string; children: React.ReactNode }) {
  const cls =
    tone === "lime"
      ? "bg-np-lime text-np-lime-fg"
      : tone === "amber"
        ? "bg-np-pending-bg text-np-pending-fg"
        : tone === "red"
          ? "bg-red-50 text-red-700"
          : "bg-np-fill text-np-fg";
  return (
    <span title={title} className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs leading-4 ${cls}`}>
      {children}
    </span>
  );
}

const bandTone = (b: string): Tone => (b === "low" ? "lime" : b === "high" ? "red" : "amber");

function Fact({ label, children, tone }: { label: string; children: React.ReactNode; tone?: "red" }) {
  return (
    <div>
      <div className={`text-xs leading-4 ${tone === "red" ? "text-red-600" : "text-np-muted"}`}>{label}</div>
      <div className="mt-0.5 text-sm leading-5 text-np-fg">{children}</div>
    </div>
  );
}

function CoachDishDetail({
  dish,
  units,
  showSources,
  onUseNew,
}: {
  dish: Dish;
  units?: number;
  showSources: boolean;
  onUseNew?: (newId: string) => void;
}) {
  const u = units ?? dish.unit.default;
  const n = scaled(dish.perUnit, u);
  const one = dish.perUnit;
  const diet = dish.diet;
  const gl = dish.glPerUnit * u;
  const fmt = (k: (typeof NUTRIENT_KEYS)[number]) =>
    k === "kcal" || NUTRIENT_META[k].unit === "mg" || NUTRIENT_META[k].unit === "µg" ? Math.round(n[k]) : n[k].toFixed(1);

  return (
    <div className="flex flex-col gap-5 text-sm text-np-fg">
      {/* Tags */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 flex items-center">
          <DietMark dish={dish} size={14} />
        </span>
        {dish.custom && !dish.hidden && !dish.replaces && <Tag>Custom</Tag>}
        {dish.hidden && <Tag tone="amber">Customised for this client</Tag>}
        {dish.replaces && dish.replaceActive && <Tag>My version</Tag>}
        {dish.gi && <Tag tone={bandTone(dish.gi)}>GI: {dish.gi}</Tag>}
        {dish.glPerUnit > 0 && (
          <Tag
            tone={bandTone(glBand(gl))}
            title="Estimated glycaemic load of this portion (GI category × available carbohydrate). ≤10 low, 11–19 medium, ≥20 high."
          >
            GL ≈ {Math.round(gl)} ({glBand(gl)})
          </Tag>
        )}
        {dish.allTags.map((t) => (
          <Tag key={t} tone={t === "ir-friendly" ? "amber" : t === "fried" ? "neutral" : "lime"}>
            {tagLabel(t)}
          </Tag>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: ingredients, method, exchanges */}
        <div className="flex min-w-0 flex-col gap-5">
          <IngredientsSection dish={dish} units={u} showSources={showSources} onUseNew={onUseNew} />

          {dish.method && (
            <div>
              <div className="mb-1 text-xs text-np-muted">How to make</div>
              <p className="leading-relaxed text-np-fg">{dish.method}</p>
            </div>
          )}

          {Object.keys(dish.exchanges).length > 0 && (
            <div>
              <div className="mb-1.5 text-xs text-np-muted">Exchanges</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(dish.exchanges)
                  .filter(([, v]) => (v ?? 0) * u >= 0.1)
                  .map(([g, v]) => (
                    <Tag key={g}>
                      {FOOD_GROUP_LABELS[g as FoodGroup]} × {(Math.round((v ?? 0) * u * 10) / 10).toString()}
                    </Tag>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: nutrition panel and facts */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-np-page p-4">
            <div className="mb-3 text-sm text-np-muted">
              Nutrition · {formatPortion(dish, u)}
              {dish.unit.note && <span className="text-np-subtle"> ({dish.unit.note}{u !== 1 ? " per unit" : ""})</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NUTRIENT_KEYS.map((k) => (
                <div key={k} className="rounded-xl bg-white px-3 py-2.5">
                  <div className="text-xs text-np-muted">{NUTRIENT_META[k].label}</div>
                  <div className="mt-0.5 text-base font-medium tabular-nums text-np-fg">
                    {fmt(k)}
                    <span className="ml-0.5 text-xs font-normal text-np-muted">{NUTRIENT_META[k].unit}</span>
                  </div>
                </div>
              ))}
            </div>
            {u !== 1 && (
              <div className="mt-3 text-xs text-np-muted">
                Per 1 {dish.unit.label}: {Math.round(one.kcal)} kcal · P {one.protein.toFixed(1)} g · C {one.carbs.toFixed(1)} g · F{" "}
                {one.fat.toFixed(1)} g
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 px-1">
            <Fact label="Suitable for">
              {[diet.vegetarian && "Vegetarian", diet.eggetarian && !diet.vegetarian && "Eggetarian", diet.vegan && "Vegan", diet.jain && "Jain", !diet.eggetarian && "Non-veg"]
                .filter(Boolean)
                .join(", ")}
            </Fact>
            <Fact label="Meals">{dish.slots.map((s) => MEAL_TIME_LABELS[s]).join(", ")}</Fact>
            {dish.allergens.length > 0 && (
              <Fact label="Contains" tone="red">
                {dish.allergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
              </Fact>
            )}
            {dish.goodFor && dish.goodFor.length > 0 && (
              <Fact label="Good for">{dish.goodFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}</Fact>
            )}
            {dish.avoidFor && dish.avoidFor.length > 0 && (
              <Fact label="Avoid in">{dish.avoidFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}</Fact>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
