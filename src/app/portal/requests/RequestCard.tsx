import type { PortalRequestDTO } from "@/lib/foodbank/portal";
import { MEAL_TIME_LABELS, type MealTime } from "@/lib/types";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

// Request status (database) -> badge colour and label. "rejected" reads as "declined".
const STATUS: Record<string, { variant: "pending" | "approved" | "declined" | "cancelled"; label: string }> = {
  pending: { variant: "pending", label: "pending" },
  approved: { variant: "approved", label: "approved" },
  rejected: { variant: "declined", label: "declined" },
  cancelled: { variant: "cancelled", label: "cancelled" },
};

/**
 * One change request, the Figma "Customer/Request card" (node 2008:5079):
 * day, meal and date with the status badge, the change, the client's note,
 * the nutritionist's reply in a grey box, and Withdraw while it's pending.
 */
export default function RequestCard({
  request: r,
  summary,
  coachName,
  onWithdraw,
}: {
  request: PortalRequestDTO;
  summary: string;
  coachName: string;
  onWithdraw: () => void;
}) {
  const status = STATUS[r.status] ?? { variant: "cancelled", label: r.status };
  return (
    <li className="flex flex-col gap-2.5 rounded-[20px] bg-white p-4 text-[14px] leading-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-[12px] leading-4 text-muted-foreground">
            Day {r.day + 1} · {MEAL_TIME_LABELS[r.meal as MealTime]} · {new Date(r.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
          </p>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <p className="font-medium">{summary}</p>
      </div>
      {r.note && <p className="text-muted-foreground">Your note: “{r.note}”</p>}
      {r.coachNote && (
        <p className="rounded-xl bg-[var(--customer-page)] px-3 py-2.5">
          {coachName}: “{r.coachNote}”
        </p>
      )}
      {r.status === "pending" && (
        <div className="flex pt-0.5">
          <Button variant="outline" size="sm" onClick={onWithdraw}>
            Withdraw request
          </Button>
        </div>
      )}
    </li>
  );
}
