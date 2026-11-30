"use client";

import { Download } from "lucide-react";
import { fmtDate } from "@/lib/foodbank/client";
import { dayTotals, type ChartDay, type PlanItem } from "@/lib/foodbank/engine";
import { mealTimeOn, toHM, toMin } from "@/lib/foodbank/schedule";
import type { ChartDTO } from "@/lib/foodbank/server";
import type { Dish } from "@/lib/foodbank/types";
import { MEAL_TIMES, MEAL_TIME_LABELS, type MealTime } from "@/lib/types";
import DayCard from "../plan/DayCard";
import DishChip from "../plan/DishChip";
import EventChip from "../plan/EventChip";
import PlanMeal from "../plan/PlanMeal";
import ScreenHeader from "../shell/ScreenHeader";
import { dayProgress, dayStatus } from "../today/week";
import { Button } from "../ui/button";
import { WeekChips } from "../ui/week-chips";

/**
 * My Plan (Figma node 2005:4819): the whole plan a week at a time. Each day
 * shows the same status ring as Today's week strip and opens to its meals,
 * exercise and supplements. Tapping a dish opens it in the dish sheet.
 */
export default function PlanTab({
  chart,
  index,
  week,
  onWeekChange,
  todayStr,
  checks,
  choices,
  pendingUids,
  onOpen,
}: {
  chart: ChartDTO;
  index: Record<string, Dish>;
  week: number;
  onWeekChange: (week: number) => void;
  todayStr: string | null;
  checks: Record<string, true>;
  choices: Record<string, number>;
  pendingUids: Set<string | null>;
  onOpen: (item: PlanItem, meal: MealTime, day: ChartDay) => void;
}) {
  const weeks = Math.ceil(chart.days.length / 7);
  const w = Math.min(week, Math.max(0, weeks - 1));
  const lastDate = chart.days[chart.days.length - 1]?.date ?? chart.startDate;
  return (
    <div className="tracking-[-0.04em]">
      <ScreenHeader
        title={chart.title}
        subtitle={`${fmtDate(chart.startDate, { day: "numeric", month: "short" })} – ${fmtDate(lastDate, { day: "numeric", month: "short", year: "numeric" })}`}
        action={
          <Button asChild variant="outline" size="sm" className="tracking-[-0.04em]">
            <a href="/api/portal/chart/pdf" target="_blank" rel="noopener noreferrer">
              <Download aria-hidden="true" />
              Download PDF
            </a>
          </Button>
        }
      />

      {weeks > 1 && (
        <div className="mt-4 px-4">
          <WeekChips count={weeks} value={w} onChange={onWeekChange} />
        </div>
      )}

      <div className="mt-4 space-y-3 px-4 pt-1">
        {chart.days.slice(w * 7, w * 7 + 7).map((d) => {
          const t = dayTotals(d, index);
          const { ticked, total } = dayProgress(d, checks);
          const events = [...(d.events ?? [])].sort((a, b) => toMin(a.time) - toMin(b.time));
          return (
            <DayCard
              key={d.day}
              title={fmtDate(d.date, { weekday: "long", day: "numeric", month: "short" })}
              summary={`${Math.round(t.kcal)} kcal · ${Math.round(t.protein)} g protein`}
              status={dayStatus(d, checks, todayStr)}
              progress={`${ticked} of ${total} meals ticked`}
              isToday={d.date === todayStr}
              defaultOpen={d.date === todayStr}
            >
              {MEAL_TIMES.filter((m) => d.meals[m]?.length).map((m) => (
                <PlanMeal key={m} label={MEAL_TIME_LABELS[m]} time={toHM(toMin(mealTimeOn(d, m, chart.mealTimes)))}>
                  {d.meals[m].map((it) => (
                    <DishChip
                      key={it.uid}
                      item={it}
                      index={index}
                      ticked={choices[`${d.day}:${it.uid}`] !== undefined}
                      pending={pendingUids.has(it.uid)}
                      onOpen={() => onOpen(it, m, d)}
                    />
                  ))}
                </PlanMeal>
              ))}
              {events.length > 0 && (
                <PlanMeal label="Exercise and supplements">
                  {events.map((e) => (
                    <EventChip key={e.uid} event={e} />
                  ))}
                </PlanMeal>
              )}
            </DayCard>
          );
        })}
      </div>
    </div>
  );
}
