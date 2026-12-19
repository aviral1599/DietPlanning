"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CircleCheck, Loader2 } from "lucide-react";
import { scaled } from "@/lib/foodbank/bank";
import { addDays } from "@/lib/foodbank/engine";
import { fmtDate, useDishes, type CustomDishRow } from "@/lib/foodbank/client";
import { MEAL_TIME_LABELS, type MealTime } from "@/lib/types";
import { describeRequest } from "@/lib/foodbank/changes";
import type { PendingRequest } from "../reports/[id]/chart/MealEditor";

interface Row extends PendingRequest {
  chartTitle: string;
  reportId: string;
  startDate: string;
  clientId: string;
  status: string;
  coachNote: string;
  resolvedAt: string | null;
}

type Tab = "pending" | "resolved";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const fmtRequested = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

/* ---------- small pieces ---------- */

/** Nutritional impact pill: lime when the change is small, amber when it moves the day noticeably. */
function ImpactTag({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs leading-4 ${
        ok ? "bg-np-lime text-np-lime-fg" : "bg-np-pending-bg text-np-pending-fg"
      }`}
    >
      {children}
    </span>
  );
}

/** Request status badge (Figma: Customer/Status badge), lowercase like the rest of the app. */
function StatusBadge({ status }: { status: string }) {
  const s =
    status === "approved"
      ? { label: "approved", cls: "bg-np-lime text-np-lime-fg" }
      : status === "rejected"
        ? { label: "declined", cls: "bg-red-100 text-red-700" }
        : status === "pending"
          ? { label: "pending", cls: "bg-np-pending-bg text-np-pending-fg" }
          : { label: status, cls: "bg-np-fill text-np-muted" };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-4 ${s.cls}`}>
      {s.label}
    </span>
  );
}

/** Pill tab with an optional count, like the workspace tabs. */
function TabButton({ active, count, onClick, children }: { active: boolean; count: number; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition ${
        active ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
      }`}
    >
      {children}
      {count > 0 && (
        <span
          className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-px text-[11px] font-medium leading-4 ${
            active ? "bg-np-lime text-np-lime-fg" : "bg-np-pending-bg text-np-pending-fg"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function ClientHeading({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-6 items-center justify-center rounded-full bg-np-neutral text-[10px] font-medium text-np-neutral-fg">
        {initials(name)}
      </span>
      <h2 className="text-sm font-medium text-np-fg">{name}</h2>
    </div>
  );
}

/** Loading skeleton (Figma: Requests · loading): two client groups with a card each. */
function Skeleton() {
  const bar = "rounded-full bg-np-fill";
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading requests">
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-full bg-np-fill" />
            <span className={`${bar} h-3 w-24`} />
          </div>
          <div className="card flex animate-pulse gap-6 p-6">
            <div className="flex flex-1 flex-col gap-2.5">
              <span className={`${bar} h-3 w-56`} />
              <span className={`${bar} h-3.5 w-80`} />
              <span className={`${bar} h-3 w-96 max-w-full`} />
              <div className="mt-1 flex gap-2">
                <span className={`${bar} h-6 w-14`} />
                <span className={`${bar} h-6 w-20`} />
                <span className={`${bar} h-3 w-32 self-center`} />
              </div>
            </div>
            <div className="hidden w-60 flex-col gap-2 sm:flex">
              <span className="h-9 rounded-xl bg-np-fill" />
              <div className="flex gap-2">
                <span className="h-9 flex-1 rounded-md bg-np-fill" />
                <span className="h-9 flex-1 rounded-md bg-np-fill" />
              </div>
              <span className={`${bar} mx-auto h-3 w-16`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- page ---------- */

export default function ApprovalsList() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pending");
  const [lists, setLists] = useState<Record<Tab, Row[]> | null>(null);
  const [customRows, setCustomRows] = useState<CustomDishRow[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<{ id: string; decision: "approve" | "reject" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { index } = useDishes(customRows);

  // Both lists are loaded together so each tab can show its count.
  const load = useCallback(async () => {
    const [p, r, d] = await Promise.all([
      fetch("/api/requests?status=pending").then((x) => x.json()),
      fetch("/api/requests?status=resolved").then((x) => x.json()),
      fetch("/api/foodbank/dishes").then((x) => x.json()),
    ]);
    setLists({ pending: p.requests ?? [], resolved: r.requests ?? [] });
    setCustomRows(d.dishes ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (id: string, decision: "approve" | "reject") => {
    setBusy({ id, decision });
    setError(null);
    const res = await fetch(`/api/requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, coachNote: notes[id] ?? "" }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Could not resolve the request.");
    setBusy(null);
    await load();
    router.refresh(); // update the nav badge
  };

  const impact = (r: Row) => {
    const from = r.fromItem && index[r.fromItem.dishId] ? scaled(index[r.fromItem.dishId].perUnit, r.fromItem.units) : null;
    const to = r.toItem && index[r.toItem.dishId] ? scaled(index[r.toItem.dishId].perUnit, r.toItem.units) : null;
    const dk = (to?.kcal ?? 0) - (r.action === "add" ? 0 : from?.kcal ?? 0);
    const dp = (to?.protein ?? 0) - (r.action === "add" ? 0 : from?.protein ?? 0);
    return { dk: Math.round(dk), dp: Math.round(dp * 10) / 10 };
  };

  const rows = lists?.[tab] ?? null;

  // group by client
  const groups = new Map<string, Row[]>();
  (rows ?? []).forEach((r) => groups.set(r.clientName, [...(groups.get(r.clientName) ?? []), r]));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex">
        <div className="flex gap-0.5 rounded-full bg-white p-1">
          <TabButton active={tab === "pending"} count={lists?.pending.length ?? 0} onClick={() => setTab("pending")}>
            Pending
          </TabButton>
          <TabButton active={tab === "resolved"} count={lists?.resolved.length ?? 0} onClick={() => setTab("resolved")}>
            History
          </TabButton>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {rows === null && <Skeleton />}

      {rows && rows.length === 0 && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
            <CircleCheck className="size-5" strokeWidth={1.67} />
          </span>
          <h2 className="mt-4 text-base font-medium text-np-fg">
            {tab === "pending" ? "You’re all caught up" : "No resolved requests yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-np-muted">
            When a client asks to swap a dish or change a portion from their portal, it appears here for your approval.
          </p>
        </div>
      )}

      {Array.from(groups.entries()).map(([client, list]) => (
        <section key={client} className="flex flex-col gap-3">
          <ClientHeading name={client} />
          {list.map((r) => {
            const { dk, dp } = impact(r);
            const date = addDays(r.startDate, r.day);
            const isBusy = busy?.id === r.id;
            return (
              <div key={r.id} className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between">
                {/* Request details (Figma: Nutritionist/Request card) */}
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-np-muted">
                    {r.chartTitle} · Day {r.day + 1} ({fmtDate(date)}) · {MEAL_TIME_LABELS[r.meal as MealTime]}
                  </div>
                  <div className="mt-1 text-base font-medium text-np-fg">{describeRequest(r, index)}</div>
                  {r.note && <div className="mt-1.5 text-sm text-np-muted">“{r.note}”</div>}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <ImpactTag ok={Math.abs(dk) <= 60}>
                      {dk >= 0 ? "+" : ""}
                      {dk} kcal
                    </ImpactTag>
                    <ImpactTag ok={dp >= -3}>
                      {dp >= 0 ? "+" : ""}
                      {dp} g protein
                    </ImpactTag>
                    <span className="text-xs text-np-subtle">Requested {fmtRequested(r.createdAt)}</span>
                  </div>
                </div>

                {tab === "pending" ? (
                  <div className="flex w-full flex-col gap-2 sm:w-60 sm:shrink-0">
                    <input
                      className="input h-9"
                      placeholder="Optional note to client"
                      aria-label={`Note to ${r.clientName}`}
                      value={notes[r.id] ?? ""}
                      disabled={isBusy}
                      onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <button
                        className="btn-secondary h-8 flex-1 px-2 text-xs"
                        disabled={!!busy}
                        onClick={() => resolve(r.id, "reject")}
                      >
                        {isBusy && busy?.decision === "reject" ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" strokeWidth={1.67} />
                            Declining…
                          </>
                        ) : (
                          "Decline"
                        )}
                      </button>
                      <button
                        className="btn-primary h-8 flex-1 px-2 text-xs"
                        disabled={!!busy}
                        onClick={() => resolve(r.id, "approve")}
                      >
                        {isBusy && busy?.decision === "approve" ? (
                          <Loader2 className="size-3.5 animate-spin" strokeWidth={1.67} />
                        ) : (
                          <Check className="size-3.5" strokeWidth={1.67} />
                        )}
                        {isBusy && busy?.decision === "approve" ? "Applying…" : "Approve & apply"}
                      </button>
                    </div>
                    <Link
                      href={`/dashboard/reports/${r.reportId}?tab=chart`}
                      className={`inline-flex items-center justify-center gap-1 text-xs font-medium text-np-fg hover:underline ${
                        isBusy ? "pointer-events-none opacity-40" : ""
                      }`}
                    >
                      Open chart
                      <ArrowRight className="size-3.5" strokeWidth={1.67} />
                    </Link>
                  </div>
                ) : (
                  <div className="flex w-full flex-col items-start gap-2 sm:w-60 sm:shrink-0">
                    <StatusBadge status={r.status} />
                    {r.coachNote && (
                      <div className="w-full rounded-xl bg-np-page px-3 py-2.5">
                        <div className="text-[11px] text-np-muted">Your note to client</div>
                        <div className="mt-0.5 text-sm text-np-fg">{r.coachNote}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
