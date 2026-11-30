"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatPortion, scaled } from "@/lib/foodbank/bank";
import { fmtDate } from "@/lib/foodbank/client";
import { suggestSwaps, type ChartDay, type ChartPrefs, type ChartProfile, type PlanItem } from "@/lib/foodbank/engine";
import type { Dish } from "@/lib/foodbank/types";
import { MEAL_TIME_LABELS, type MealTime } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { DishLead, DishSummary, RadioMark, RadioRow, rowBox, SegmentedControl, SheetLabel, Stepper } from "./controls";
import DishPicker from "./DishPicker";
import SheetFrame from "./SheetFrame";

type Action = "swap" | "portion" | "remove" | "add";

export interface RequestTarget {
  item: PlanItem | null; // null => add to meal
  meal: MealTime;
  day: ChartDay;
}

interface FormProps {
  chartId: string;
  days: ChartDay[];
  index: Record<string, Dish>;
  pool: Dish[];
  profile: ChartProfile;
  prefs: ChartPrefs;
  onClose: () => void;
  onSubmitted: () => void;
  /** Where the focus goes once the sheet has closed (see SheetFrame). */
  onCloseAutoFocus?: (event: Event) => void;
}

const MODES: { value: Action; label: string }[] = [
  { value: "swap", label: "Swap" },
  { value: "portion", label: "Change portion" },
  { value: "remove", label: "Remove" },
];

/**
 * Bottom sheet to ask the nutritionist for a change: "Request a change" for a
 * planned dish (swap, change portion or remove) or "Add to <meal>" when the
 * item is null. Keeps the last target on screen while it slides away, and
 * every new target starts with a fresh form.
 */
export default function RequestSheet({ target, ...props }: FormProps & { target: RequestTarget | null }) {
  const [shown, setShown] = useState<RequestTarget | null>(target);
  const [opened, setOpened] = useState(0);
  if (target && target !== shown) {
    setShown(target);
    setOpened(opened + 1);
  }
  if (!shown) return null;
  return <RequestForm key={opened} open={!!target} target={shown} {...props} />;
}

function RequestForm({
  open,
  target,
  chartId,
  days,
  index,
  pool,
  profile,
  prefs,
  onClose,
  onSubmitted,
  onCloseAutoFocus,
}: FormProps & { open: boolean; target: RequestTarget }) {
  const { day, meal, item } = target;
  const dish = item ? index[item.dishId] : undefined;
  const [action, setAction] = useState<Action>(item ? "swap" : "add");
  const [toDish, setToDish] = useState<{ dish: Dish; units: number } | null>(null);
  const [units, setUnits] = useState(item?.units ?? 1);
  const [scope, setScope] = useState<"this" | "all">("this");
  const [note, setNote] = useState("");
  const [browse, setBrowse] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestions = useMemo(
    () => (item && action === "swap" ? suggestSwaps(days, day.day, meal, item.uid, profile, prefs, pool, 6) : []),
    [item, action, days, day.day, meal, profile, prefs, pool]
  );

  const canSubmit =
    action === "remove" ||
    (action === "portion" && dish && units !== item?.units) ||
    ((action === "swap" || action === "add") && !!toDish);

  const submit = async () => {
    // One send per sheet. Radix keeps a closing sheet clickable while it slides
    // away, so ignore taps once it is closing, and keep `sending` on after a
    // successful send (only a failed send turns it off again).
    if (sending || !open) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/portal/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chartId,
          day: day.day,
          meal,
          action,
          scope,
          targetUid: item?.uid,
          toDishId: toDish?.dish.id,
          units: action === "portion" ? units : toDish?.units,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSubmitted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your request.");
      setSending(false);
    }
  };

  const mealLabel = MEAL_TIME_LABELS[meal];

  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      title={item ? "Request a change" : `Add to ${mealLabel}`}
      subtitle={`${fmtDate(day.date, { weekday: "long", day: "numeric", month: "long" })} · ${mealLabel}`}
      footer={
        <>
          {error && (
            <p role="alert" className="rounded-xl bg-[var(--customer-status-declined-bg)] px-3 py-2 text-[12px] leading-4 text-[var(--customer-status-declined-fg)]">
              {error}
            </p>
          )}
          <Button size="lg" className="w-full" disabled={!canSubmit || sending} onClick={submit}>
            {sending ? "Sending…" : "Send to my nutritionist"}
          </Button>
          <p className="text-center text-[12px] leading-4 text-muted-foreground">Your plan changes once your nutritionist approves.</p>
        </>
      }
    >
      {dish && item && <DishSummary dish={dish} units={item.units} />}

      {item && (
        <SegmentedControl
          label="What to change"
          value={action}
          options={MODES}
          onChange={(a) => {
            setAction(a);
            setToDish(null);
          }}
        />
      )}

      {action === "portion" && dish && <Stepper dish={dish} units={units} onChange={setUnits} />}

      {(action === "swap" || action === "add") &&
        (suggestions.length > 0 && !browse ? (
          <section className="flex flex-col gap-2">
            <SheetLabel>Good alternatives</SheetLabel>
            <div className="flex flex-col gap-1.5">
              {suggestions.map((s) => {
                const d = index[s.dishId];
                if (!d) return null;
                const on = toDish?.dish.id === d.id;
                return (
                  <button
                    key={s.dishId}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setToDish({ dish: d, units: s.units })}
                    className={cn(rowBox(on), "flex items-center gap-2.5 px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring")}
                  >
                    <DishLead dish={d} truncate detail={`${formatPortion(d, s.units)} · ${s.kcal} kcal · ${s.reason}`} />
                    <RadioMark checked={on} />
                  </button>
                );
              })}
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                // As before, the full food bank starts with nothing picked.
                setBrowse(true);
                setToDish(null);
              }}
            >
              <Search aria-hidden="true" />
              Browse the full food bank
            </Button>
          </section>
        ) : (
          <DishPicker
            dishes={pool}
            meal={meal}
            roles={dish ? [dish.role] : undefined}
            remainingKcal={dish && item ? scaled(dish.perUnit, item.units).kcal : undefined}
            pickedId={toDish?.dish.id}
            onPick={(d, u) => setToDish({ dish: d, units: u })}
            actionLabel="Choose"
          />
        ))}

      {item && (action === "swap" || action === "remove") && (
        <div className="flex flex-col gap-1.5">
          <RadioRow name="scope" checked={scope === "this"} onSelect={() => setScope("this")}>
            Only on this day
          </RadioRow>
          <RadioRow name="scope" checked={scope === "all"} onSelect={() => setScope("all")}>
            Every time {dish?.name ?? "this dish"} appears in my plan
          </RadioRow>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="reqnote" className="text-[12px] leading-4 text-muted-foreground">
          Note for your nutritionist (optional)
        </label>
        <Textarea
          id="reqnote"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. I don’t enjoy bitter gourd / I eat out on Tuesdays"
          maxLength={500}
        />
      </div>
    </SheetFrame>
  );
}
