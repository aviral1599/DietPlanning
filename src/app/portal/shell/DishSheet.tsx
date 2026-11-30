"use client";

import { useState } from "react";
import { fmtDate } from "@/lib/foodbank/client";
import type { ChartDay, PlanItem } from "@/lib/foodbank/engine";
import type { Dish } from "@/lib/foodbank/types";
import { MEAL_TIME_LABELS, type MealTime } from "@/lib/types";
import DishDetail from "../sheets/DishDetail";
import SheetFrame from "../sheets/SheetFrame";
import { Button } from "../ui/button";

export interface DishSheetTarget {
  item: PlanItem;
  meal: MealTime;
  day: ChartDay;
}

/** Bottom sheet with a dish's portion, nutrition and recipe, plus "Request a change" (Figma "Dish details"). */
export default function DishSheet({
  target,
  index,
  canRequest,
  pendingUids,
  onClose,
  onRequest,
  onCloseAutoFocus,
}: {
  target: DishSheetTarget | null;
  index: Record<string, Dish>;
  canRequest: boolean;
  pendingUids: Set<string | null>;
  onClose: () => void;
  onRequest: (target: DishSheetTarget) => void;
  /** Where the focus goes once the sheet has closed (see SheetFrame). */
  onCloseAutoFocus?: (event: Event) => void;
}) {
  // Keep showing the last dish while the sheet slides away.
  const [shown, setShown] = useState<DishSheetTarget | null>(target);
  if (target && target !== shown) setShown(target);
  const dish = shown ? index[shown.item.dishId] : undefined;
  const open = !!target && !!index[target.item.dishId];
  const pending = !!shown && pendingUids.has(shown.item.uid);
  if (!shown || !dish) return null;

  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      title={dish.name}
      subtitle={`${MEAL_TIME_LABELS[shown.meal]} · ${fmtDate(shown.day.date, { weekday: "long", day: "numeric", month: "long" })}`}
      footer={
        canRequest && (
          <Button size="lg" className="w-full" disabled={pending} onClick={() => onRequest(shown)}>
            {pending ? "Change already requested" : "Request a change"}
          </Button>
        )
      }
    >
      <DishDetail dish={dish} units={shown.item.units} />
    </SheetFrame>
  );
}
