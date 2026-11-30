import { Sparkles } from "lucide-react";
import { Button } from "../ui/button";

/**
 * "{coach} has updated your plan", shown when the plan version is newer than
 * this device last saw. The Figma "Customer/Banner" (node 2005:1289).
 */
export default function UpdatedBanner({ coachName, onDismiss }: { coachName: string; onDismiss: () => void }) {
  return (
    // Padding, not margin, above the banner: a top margin here would collapse
    // through the shell and show the page's own background above the app.
    <div className="px-4 pt-4 tracking-[-0.04em]">
      <div role="status" className="flex items-center gap-3 rounded-[18px] bg-white py-2.5 pl-2.5 pr-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--customer-lime-bg)] text-[var(--customer-lime-fg)]">
          {/* 2.25 on the 24 px grid = the Figma 1.5 px stroke at 16 px. */}
          <Sparkles className="size-4" strokeWidth={2.25} aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-[12px] leading-4">{coachName} has updated your plan.</p>
        <Button variant="subtle" size="sm" onClick={onDismiss}>
          Got it
        </Button>
      </div>
    </div>
  );
}
