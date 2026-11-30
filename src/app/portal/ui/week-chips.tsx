// "Week 1 · Week 2" switch, the Figma "Customer/Week chips" (node 2005:889):
// a white pill with 4 px padding holding 32 px chips; the selected one is
// black. Scrolls sideways if a long plan has more weeks than fit. Portal-only.
import { cn } from "@/lib/utils";

export function WeekChips({
  count,
  value,
  onChange,
  className,
}: {
  count: number;
  value: number;
  onChange: (week: number) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Weeks"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-card p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={value === i}
          onClick={() => onChange(i)}
          className={cn(
            "h-8 shrink-0 whitespace-nowrap rounded-full px-4 text-[12px] font-medium leading-4 tracking-[-0.04em] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#a1a1a1]",
            value === i ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          Week {i + 1}
        </button>
      ))}
    </div>
  );
}
