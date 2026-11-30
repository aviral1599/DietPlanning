import type { ReactNode } from "react";

/** A meal (or "Exercise and supplements") inside an open day: label, time, then its chips. Figma "Customer/Plan meal" (node 2005:4760). */
export default function PlanMeal({ label, time, children }: { label: string; time?: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="flex items-baseline gap-1.5 text-[12px] leading-4 tracking-[-0.04em]">
        <span className="font-medium">{label}</span>
        {time && (
          <time dateTime={time} className="text-[var(--customer-text-subtle)]">
            {time}
          </time>
        )}
      </h3>
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
