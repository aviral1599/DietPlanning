"use client";

import { MessageCircleMore } from "lucide-react";
import { describeRequest } from "@/lib/foodbank/changes";
import type { PortalRequestDTO } from "@/lib/foodbank/portal";
import type { Dish } from "@/lib/foodbank/types";
import RequestCard from "../requests/RequestCard";
import ScreenHeader from "../shell/ScreenHeader";

/** Requests: the client's change requests and their status, newest first. */
export default function RequestsTab({
  requests,
  index,
  coachName,
  onCancel,
}: {
  requests: PortalRequestDTO[];
  index: Record<string, Dish>;
  coachName: string;
  onCancel: (id: string) => void;
}) {
  return (
    <div className="tracking-[-0.04em]">
      <ScreenHeader title="My requests" />
      <div className="mt-4 px-4 pt-1">
        {requests.length === 0 ? (
          // The Figma "Customer/Empty state" with the title and button hidden.
          <div className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-[var(--customer-lime-bg)] text-[var(--customer-lime-fg)]">
              <MessageCircleMore className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="text-[14px] leading-5 text-muted-foreground">
              Want something different? Tap any dish in your plan and choose <b className="font-medium text-foreground">Request a change</b>.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((r) => (
              <RequestCard key={r.id} request={r} summary={describeRequest(r, index)} coachName={coachName} onWithdraw={() => onCancel(r.id)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
