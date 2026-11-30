import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import DayStatusRing from "../today/DayStatusRing";
import type { DayStatus } from "../today/week";

/**
 * One day on My Plan, the Figma "Customer/Day card" (node 2005:4818): status
 * ring, date, "Today" tag and totals; tap to open the day's meals. A <details>,
 * so each day opens and closes on its own, as before.
 */
export default function DayCard({
  title,
  summary,
  status,
  progress,
  isToday,
  defaultOpen,
  children,
}: {
  title: string;
  summary: string;
  status: DayStatus | null;
  /** For screen readers, e.g. "2 of 7 meals ticked". */
  progress: string;
  isToday: boolean;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group overflow-hidden rounded-[20px] bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <DayStatusRing status={status} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="text-[14px] font-medium leading-5 tracking-[-0.04em]">{title}</span>
            {isToday && (
              <span className="shrink-0 rounded-full bg-[var(--customer-lime-bg)] px-1.5 text-[11px] font-medium leading-4 tracking-[-0.04em] text-[var(--customer-status-approved-fg)]">
                Today
              </span>
            )}
          </span>
          <span className="block text-[12px] leading-4 tracking-[-0.04em] text-muted-foreground">{summary}</span>
          <span className="sr-only">, {progress}</span>
        </span>
        {/* 16 px chevron with the Figma 1.5 px stroke; it points up while the day is open */}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground group-open:rotate-180" strokeWidth={2.25} aria-hidden="true" />
      </summary>
      <div className="flex flex-col gap-5 border-t border-secondary px-4 pb-5 pt-4">{children}</div>
    </details>
  );
}
