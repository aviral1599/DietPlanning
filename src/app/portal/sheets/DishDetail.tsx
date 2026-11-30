"use client";

import { formatPortion, INGREDIENT_MAP, scaled } from "@/lib/foodbank/bank";
import { cookedNote } from "@/lib/foodbank/cooked";
import { ALLERGEN_LABELS, CUISINE_LABELS, glBand, NUTRIENT_KEYS, NUTRIENT_META, ROLE_LABELS, tagLabel, type Dish } from "@/lib/foodbank/types";
import { DIET_TYPE_LABELS, FOOD_GROUP_LABELS, MEAL_TIME_LABELS, type DietType, type FoodGroup } from "@/lib/types";
import { cn } from "@/lib/utils";
import PortalDietMark from "../today/PortalDietMark";
import { Tag, type TagProps } from "../ui/tag";
import { SheetLabel } from "./controls";

// Tags the Figma "Customer/Tag" set has no tone for: high GI / GL (red before)
// and the coach's own dishes (blue before), in the matching customer colours.
const RED = "bg-[var(--customer-status-declined-bg)] text-[var(--customer-status-declined-fg)]";
const SKY = "bg-[var(--customer-sky-bg)] text-[var(--customer-sky-fg)]";

/** low = lime, medium = amber, high = red, like the coach's GI / GL chips. */
function levelTag(level: string): TagProps {
  return level === "low" ? { tone: "lime" } : level === "high" ? { className: RED } : { tone: "amber" };
}

const fmt = (v: number) => (Math.round(v * 10) / 10).toString();

/**
 * A dish's portion, nutrition and recipe in the portal style: the body of the
 * Figma "Dish details" sheet (diet, tags, nutrient tiles, ingredient rows,
 * exchanges, method and a grey facts box). Shows what the shared DishDetail
 * shows a client (no sources, no recipe editing).
 */
export default function DishDetail({ dish, units }: { dish: Dish; units?: number }) {
  const u = units ?? dish.unit.default;
  const n = scaled(dish.perUnit, u);
  const one = dish.perUnit;
  const diet = dish.diet;
  const nonVeg = !diet.eggetarian;
  const dietLabel = nonVeg ? "Non-vegetarian" : diet.eggetarian && !diet.vegetarian ? "Contains egg" : diet.vegan ? "Vegan" : "Vegetarian";
  const gl = dish.glPerUnit * u;
  const ingredients = Object.entries(dish.ingredients);
  const exchanges = Object.entries(dish.exchanges).filter(([, v]) => (v ?? 0) * u >= 0.1);

  return (
    <div className="flex flex-col gap-4 text-[14px] leading-5">
      <p className="flex items-center gap-1.5 text-[12px] leading-4 text-muted-foreground">
        <PortalDietMark dish={dish} />
        <span>
          {dietLabel}
          {dish.local && ` · ${dish.local}`}
        </span>
      </p>

      <div className="flex flex-wrap gap-1.5">
        {dish.custom && !dish.hidden && !dish.replaces && <Tag className={SKY}>Custom</Tag>}
        {dish.hidden && <Tag tone="amber">Customised for this client</Tag>}
        {dish.replaces && dish.replaceActive && <Tag className={SKY}>My version</Tag>}
        <Tag>{ROLE_LABELS[dish.role]}</Tag>
        <Tag>
          {CUISINE_LABELS[dish.cuisine]}
          {dish.region ? ` · ${dish.region}` : ""}
        </Tag>
        {dish.gi && <Tag {...levelTag(dish.gi)}>GI: {dish.gi}</Tag>}
        {dish.glPerUnit > 0 && (
          <Tag
            {...levelTag(glBand(gl))}
            title="Estimated glycaemic load of this portion (GI category × available carbohydrate). ≤10 low, 11–19 medium, ≥20 high."
          >
            GL ≈ {Math.round(gl)} ({glBand(gl)})
          </Tag>
        )}
        {dish.allTags.map((t) => (
          <Tag key={t} tone={t === "ir-friendly" ? "amber" : "lime"}>
            {tagLabel(t)}
          </Tag>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <SheetLabel>
          Nutrition — {formatPortion(dish, u)}
          {dish.unit.note && (
            <span className="text-[var(--customer-text-subtle)]">
              {" "}
              ({dish.unit.note}
              {u !== 1 ? " per unit" : ""})
            </span>
          )}
        </SheetLabel>
        <div className="grid grid-cols-3 gap-2">
          {NUTRIENT_KEYS.map((k) => (
            <div key={k} className="flex min-w-0 flex-col gap-0.5 rounded-xl bg-[var(--customer-page)] px-3 py-2.5">
              <span className="truncate text-[12px] leading-4 text-muted-foreground">{NUTRIENT_META[k].label}</span>
              <span className="flex items-baseline gap-[3px]">
                <span className="text-[16px] font-medium leading-[22px] tabular-nums">
                  {k === "kcal" || NUTRIENT_META[k].unit === "mg" || NUTRIENT_META[k].unit === "µg" ? Math.round(n[k]) : n[k].toFixed(1)}
                </span>
                <span className="text-[12px] leading-4 text-muted-foreground">{NUTRIENT_META[k].unit}</span>
              </span>
            </div>
          ))}
        </div>
        {u !== 1 && (
          <p className="text-[12px] leading-4 text-[var(--customer-text-subtle)]">
            Per 1 {dish.unit.label}: {Math.round(one.kcal)} kcal · P {one.protein.toFixed(1)} g · C {one.carbs.toFixed(1)} g · F {one.fat.toFixed(1)} g
          </p>
        )}
      </section>

      {ingredients.length > 0 && (
        <section className="flex flex-col gap-1">
          <SheetLabel>
            Ingredients (raw weight)
            {ingredients.some(([k]) => cookedNote(k, 1)) && (
              <span className="text-[var(--customer-text-subtle)]"> · cooked weight shown for pulses & grains</span>
            )}
          </SheetLabel>
          <ul>
            {ingredients.map(([k, g], i) => {
              const ing = INGREDIENT_MAP[k];
              const cooked = cookedNote(k, g * u);
              return (
                <li key={k} className={cn("flex items-center gap-3 py-2", i > 0 && "border-t border-muted")}>
                  <span className="min-w-0 flex-1">{ing?.name ?? k}</span>
                  <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                    {fmt(g * u)} {ing?.liquid ? "ml" : "g"}
                    {cooked && <span className="block text-[12px] leading-4 text-[var(--customer-text-subtle)]">{cooked}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {Object.keys(dish.exchanges).length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] leading-4 text-muted-foreground">Exchanges:</span>
          {exchanges.map(([g, v]) => (
            <Tag key={g}>
              {FOOD_GROUP_LABELS[g as FoodGroup]} × {(Math.round((v ?? 0) * u * 10) / 10).toString()}
            </Tag>
          ))}
        </div>
      )}

      {dish.method && (
        <section className="flex flex-col gap-1">
          <SheetLabel>How to make</SheetLabel>
          <p>{dish.method}</p>
        </section>
      )}

      <div className="flex flex-col gap-1.5 rounded-xl bg-[var(--customer-page)] p-3">
        <p>
          <span className="font-medium text-muted-foreground">Suitable for:</span>{" "}
          {[diet.vegetarian && "Vegetarian", diet.eggetarian && !diet.vegetarian && "Eggetarian", diet.vegan && "Vegan", diet.jain && "Jain", !diet.eggetarian && "Non-veg"]
            .filter(Boolean)
            .join(", ")}
        </p>
        <p>
          <span className="font-medium text-muted-foreground">Meals:</span> {dish.slots.map((s) => MEAL_TIME_LABELS[s]).join(", ")}
        </p>
        {dish.allergens.length > 0 && (
          <p>
            <span className="font-medium text-[var(--customer-status-declined-fg)]">Contains:</span> {dish.allergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
          </p>
        )}
        {dish.goodFor && dish.goodFor.length > 0 && (
          <p>
            <span className="font-medium text-[var(--customer-status-approved-fg)]">Good for:</span>{" "}
            {dish.goodFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}
          </p>
        )}
        {dish.avoidFor && dish.avoidFor.length > 0 && (
          <p>
            <span className="font-medium text-[var(--customer-amber-fg)]">Avoid in:</span> {dish.avoidFor.map((d) => DIET_TYPE_LABELS[d as DietType]).join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}
