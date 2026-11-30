import { Activity, Droplet, Pill, StickyNote, type LucideIcon } from "lucide-react";
import type { ChartEvent, EventKind } from "@/lib/foodbank/engine";
import { eventLabel, toHM, toMin } from "@/lib/foodbank/schedule";
import { cn } from "@/lib/utils";

/** Same icons and tints as Today's timeline. */
const KINDS: Record<EventKind, { Icon: LucideIcon; tint: string }> = {
  exercise: { Icon: Activity, tint: "bg-[var(--customer-amber-bg)] text-[var(--customer-amber-fg)]" },
  supplement: { Icon: Pill, tint: "bg-[var(--customer-violet-bg)] text-[var(--customer-violet-fg)]" },
  water: { Icon: Droplet, tint: "bg-[var(--customer-sky-bg)] text-[var(--customer-sky-fg)]" },
  note: { Icon: StickyNote, tint: "bg-[var(--customer-neutral-bg)] text-[var(--customer-neutral-fg)]" },
};

/** Exercise, supplement, water or note on a My Plan day, the Figma "Customer/Event chip" (node 2005:4759). */
export default function EventChip({ event }: { event: ChartEvent }) {
  const { Icon, tint } = KINDS[event.kind];
  const hm = toHM(toMin(event.time));
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-[10px] py-1.5 pl-2 pr-2.5 text-[12px] leading-4 tracking-[-0.04em]", tint)}>
      {/* 14 px icon with the Figma 1.5 px stroke */}
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.571} aria-hidden="true" />
      <span className="min-w-0 font-medium text-foreground">{eventLabel(event)}</span>
      <time dateTime={hm} className="shrink-0 text-muted-foreground">
        {hm}
      </time>
    </span>
  );
}
