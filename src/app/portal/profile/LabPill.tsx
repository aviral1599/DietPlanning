import type { LabTone } from "@/lib/glycemic";
import { cn } from "@/lib/utils";

// Dot and range colours per Figma variant: Normal, Warning, Out of range.
// The Warning dot is the Figma "tailwind/amber-600" variable (no customer/* one).
const TONES: Record<LabTone, { dot: string; range: string }> = {
  ok: { dot: "bg-[var(--customer-lime-fg)]", range: "text-muted-foreground" },
  warn: { dot: "bg-[#e17100]", range: "text-[var(--customer-status-pending-fg)]" },
  high: { dot: "bg-[var(--customer-status-declined-fg)]", range: "text-[var(--customer-status-declined-fg)]" },
};

/**
 * One lab result, the Figma "Customer/Lab pill" (node 2008:4938): white 28 px
 * pill with a status dot, the value in medium and the range after it.
 */
export default function LabPill({ value, range, tone }: { value: string; range: string; tone: LabTone }) {
  const t = TONES[tone];
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white py-1.5 pl-2 pr-2.5 text-[12px] leading-4">
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", t.dot)} />
      {/* The space only keeps the copied text readable; flex drops it from the layout. */}
      <span className="font-medium">{value}</span>{" "}
      <span className={t.range}>· {range}</span>
    </span>
  );
}
