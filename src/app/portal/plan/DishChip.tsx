import { Check } from "lucide-react";
import { formatPortion } from "@/lib/foodbank/bank";
import type { PlanItem } from "@/lib/foodbank/engine";
import type { Dish } from "@/lib/foodbank/types";
import PortalDietMark from "../today/PortalDietMark";

/**
 * One dish on a My Plan day, the Figma "Customer/Dish chip" (node 2005:4729):
 * name · portion, then "or" and each alternative. A tick when the client ticked
 * which option they had, an amber dot while a change request is pending.
 * Tapping it opens the dish sheet.
 */
export default function DishChip({
  item,
  index,
  ticked,
  pending,
  onOpen,
}: {
  item: PlanItem;
  index: Record<string, Dish>;
  ticked: boolean;
  pending: boolean;
  onOpen: () => void;
}) {
  const dish = index[item.dishId];
  if (!dish) return null;
  const alts = (item.alts ?? []).map((a) => index[a.dishId]).filter((d): d is Dish => !!d);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex max-w-full items-start gap-1.5 rounded-[10px] bg-secondary py-1.5 pl-2 pr-2.5 text-left text-[12px] leading-4 tracking-[-0.04em] outline-none transition-colors hover:bg-[var(--customer-neutral-bg)] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <PortalDietMark dish={dish} className="mt-px" />
      {/* 270 px is the Figma text's max width, so long chips wrap where they do there. */}
      <span className="min-w-0 max-w-[270px]">
        <span className="font-medium">{dish.name}</span>
        <span className="text-[var(--customer-text-subtle)]"> · {formatPortion(dish, item.units)}</span>
        {alts.map((a, i) => (
          <span key={i}>
            <span className="font-medium text-[var(--customer-text-subtle)]"> or </span>
            {a.name}
          </span>
        ))}
      </span>
      {ticked && (
        <span title="You ticked an option" className="mt-0.5 shrink-0">
          <Check className="h-3 w-3" strokeWidth={4} aria-hidden="true" />
          <span className="sr-only">, you ticked an option</span>
        </span>
      )}
      {pending && (
        <span title="Change requested" className="ml-0.5 mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#e17100]">
          <span className="sr-only">, change requested</span>
        </span>
      )}
    </button>
  );
}
