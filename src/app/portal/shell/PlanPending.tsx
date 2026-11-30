import { Salad } from "lucide-react";
import { Button } from "../ui/button";

/**
 * Shown on every tab except Profile until the nutritionist shares a plan: the
 * Figma "Customer/Empty state" (node 2005:1298), centred in the space above
 * the tab bar like the "Today · plan being prepared" frame.
 */
export default function PlanPending({ coachName, onViewProfile }: { coachName: string; onViewProfile: () => void }) {
  return (
    // Fills the screen inside the shell's padding (92 px at the bottom: 69 px tab
    // bar + 23 px). The 23 px on top moves the centre to the middle of the space
    // above the tab bar.
    <div className="flex min-h-[calc(100dvh-92px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col justify-center px-4 pt-[23px] tracking-[-0.04em]">
      <div className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-[var(--customer-lime-bg)] text-[var(--customer-lime-fg)]">
          <Salad className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-[16px] font-medium leading-[22px]">Your plan is being prepared</h2>
          <p className="text-[14px] leading-5 text-muted-foreground">
            {coachName} is putting together your personalised diet chart. You’ll see it here as soon as it’s shared.
          </p>
        </div>
        <div className="pt-1">
          <Button variant="outline" onClick={onViewProfile}>
            View my profile
          </Button>
        </div>
      </div>
    </div>
  );
}
