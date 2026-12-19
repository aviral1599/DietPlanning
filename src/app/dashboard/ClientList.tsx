"use client";

import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, ExternalLink, Plus, Search, SearchX, Trash2 } from "lucide-react";
import { conditionsLabel, subjectConditions } from "@/lib/conditions";
import type { GlycemicStatus } from "@/lib/types";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type PortalState = "active" | "paused" | "not-set-up";
export type ChartState = "none" | "shared" | "not-shared";

export interface ReportRow {
  id: string;
  clientName: string;
  age: number;
  sex: string;
  dietType: string;
  conditions?: string;
  glycemicStatus?: string;
  dietPreference: string;
  status: string;
  energy: number;
  bmi: number;
  updatedAt: string;
  chart: ChartState;
  portal: PortalState;
  pendingRequests: number;
}

/** Full label, used for search ("PCOS + Weight loss + Insulin resistance"). */
function label(r: { dietType: string; conditions?: string; glycemicStatus?: string }) {
  return conditionsLabel(subjectConditions(r), r.glycemicStatus as GlycemicStatus);
}

/** Two-line condition cell: the conditions, then the insulin-resistance / prediabetes flag underneath. */
function conditionLines(r: ReportRow): { main: string; flag: string | null } {
  const conds = subjectConditions(r);
  const main = conditionsLabel(conds).split(" + ").join(", ");
  const g = r.glycemicStatus;
  const showFlag = g && g !== "none" && !conds.includes("diabetes") && !conds.includes("insulin-resistance");
  return { main, flag: showFlag ? (g === "prediabetes" ? "Prediabetes" : "Insulin resistance") : null };
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/* ---------- small pieces (Figma: Customer/Tag, Status dot, Status badge) ---------- */

function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "lime" }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs leading-4 ${
        tone === "lime" ? "bg-np-lime text-np-lime-fg" : "bg-np-fill text-np-fg"
      }`}
    >
      {children}
    </span>
  );
}

const PORTAL: Record<PortalState, { label: string; dot: string }> = {
  active: { label: "Active", dot: "bg-np-green" },
  paused: { label: "Paused", dot: "bg-np-amber" },
  "not-set-up": { label: "Not set up", dot: "bg-np-subtle" },
};

function StatusDot({ state }: { state: PortalState }) {
  const s = PORTAL[state];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-np-fg">
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

/* ---------- table layout: fixed column widths shared by header and rows ---------- */

const COLS = {
  client: "w-[216px] shrink-0",
  condition: "min-w-0 flex-1",
  diet: "w-[112px] shrink-0",
  bmi: "w-12 shrink-0 text-right",
  kcal: "w-20 shrink-0 text-right",
  plan: "w-16 shrink-0",
  chart: "w-24 shrink-0",
  portal: "w-[104px] shrink-0",
  requests: "w-[88px] shrink-0",
  updated: "w-[88px] shrink-0",
  menu: "flex w-6 shrink-0 justify-end",
};

const ROW = "relative flex items-center gap-4 px-6";

function HeaderRow() {
  const H = ({ c, children }: { c: string; children?: React.ReactNode }) => (
    <div className={`${c} text-xs font-medium leading-4 text-np-muted`}>{children}</div>
  );
  return (
    <div className={`${ROW} h-10 border-b border-np-line`}>
      <H c={COLS.client}>Client</H>
      <H c={COLS.condition}>Condition</H>
      <H c={COLS.diet}>Diet</H>
      <H c={COLS.bmi}>BMI</H>
      <H c={COLS.kcal}>Target kcal</H>
      <H c={COLS.plan}>Plan</H>
      <H c={COLS.chart}>Chart</H>
      <H c={COLS.portal}>Portal</H>
      <H c={COLS.requests}>Requests</H>
      <H c={COLS.updated}>Updated</H>
      <H c={COLS.menu} />
    </div>
  );
}

function RowMenu({ row, onDelete, busy }: { row: ReportRow; onDelete: () => void; busy: boolean }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label={`Actions for ${row.clientName}`}
          disabled={busy}
          className="relative z-10 flex size-6 items-center justify-center rounded-md bg-np-fill text-np-fg transition hover:bg-np-neutral disabled:opacity-50"
        >
          <Ellipsis className="size-3.5" strokeWidth={1.5} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[160px] rounded-xl bg-white p-1 text-sm text-np-fg shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-np-line"
        >
          <DropdownMenu.Item asChild>
            <Link
              href={`/dashboard/reports/${row.id}`}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 outline-none data-[highlighted]:bg-np-fill"
            >
              <ExternalLink className="size-4" strokeWidth={1.67} />
              Open plan
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 outline-none data-[highlighted]:bg-red-50"
          >
            <Trash2 className="size-4" strokeWidth={1.67} />
            Delete plan
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function ClientRow({ r, last, busy, onDelete }: { r: ReportRow; last: boolean; busy: boolean; onDelete: () => void }) {
  const cond = conditionLines(r);
  return (
    <div className={`${ROW} group h-16 transition hover:bg-np-page/60 ${last ? "" : "border-b border-np-line"}`}>
      {/* Client: avatar, name (stretched link makes the whole row open the plan), age · sex */}
      <div className={`${COLS.client} flex items-center gap-3`}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-np-neutral text-xs font-medium text-np-neutral-fg">
          {initials(r.clientName)}
        </span>
        <div className="min-w-0">
          <Link
            href={`/dashboard/reports/${r.id}`}
            className="block truncate text-sm font-medium leading-5 text-np-fg after:absolute after:inset-0"
          >
            {r.clientName}
          </Link>
          <div className="truncate text-xs leading-4 text-np-muted">
            {r.age} yr · {r.sex}
          </div>
        </div>
      </div>
      <div className={COLS.condition}>
        <div className="truncate text-sm leading-5 text-np-fg">{cond.main}</div>
        {cond.flag && <div className="truncate text-xs leading-4 text-np-muted">{cond.flag}</div>}
      </div>
      <div className={`${COLS.diet} truncate text-sm text-np-fg`}>{capitalize(r.dietPreference)}</div>
      <div className={`${COLS.bmi} text-sm tabular-nums text-np-fg`}>{r.bmi || "—"}</div>
      <div className={`${COLS.kcal} text-sm tabular-nums text-np-fg`}>{r.energy || "—"}</div>
      <div className={`${COLS.plan} flex items-center`}>
        <Tag tone={r.status === "final" ? "lime" : "neutral"}>{r.status}</Tag>
      </div>
      <div className={`${COLS.chart} flex items-center`}>
        {r.chart === "none" ? (
          <span className="whitespace-nowrap text-sm text-np-muted">No chart yet</span>
        ) : (
          <Tag tone={r.chart === "shared" ? "lime" : "neutral"}>{r.chart === "shared" ? "shared" : "not shared"}</Tag>
        )}
      </div>
      <div className={`${COLS.portal} flex items-center`}>
        <StatusDot state={r.portal} />
      </div>
      <div className={`${COLS.requests} flex items-center`}>
        {r.pendingRequests > 0 ? (
          <span className="inline-flex items-center whitespace-nowrap rounded-full bg-np-pending-bg px-2 py-0.5 text-[11px] font-medium leading-4 text-np-pending-fg">
            {r.pendingRequests} pending
          </span>
        ) : (
          <span className="text-sm text-np-muted">None</span>
        )}
      </div>
      <div className={`${COLS.updated} whitespace-nowrap text-sm text-np-muted`}>{formatDate(r.updatedAt)}</div>
      <div className={COLS.menu}>
        <RowMenu row={r} busy={busy} onDelete={onDelete} />
      </div>
    </div>
  );
}

export default function ClientList({ rows }: { rows: ReportRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => r.clientName.toLowerCase().includes(s) || label(r).toLowerCase().includes(s));
  }, [q, rows]);

  const sharedCount = rows.filter((r) => r.chart === "shared").length;

  async function del(id: string, name: string) {
    if (!confirm(`Delete the plan for ${name}? This cannot be undone.`)) return;
    setBusy(id);
    await fetch(`/api/reports/${id}`, { method: "DELETE" });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page header (Figma: Nutritionist/Page header) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-np-fg">Clients</h1>
          <p className="mt-1 text-sm text-np-muted">
            {rows.length} client{rows.length === 1 ? "" : "s"} · {sharedCount} with a shared chart
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative flex h-10 min-w-0 flex-1 items-center sm:w-80 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 size-4 text-np-muted" strokeWidth={1.67} />
            <input
              className="input h-10 pl-9"
              placeholder="Search by client name or condition"
              aria-label="Search clients"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <Link href="/dashboard/new" className="btn-primary">
            <Plus className="size-4" strokeWidth={1.67} />
            New plan
          </Link>
        </div>
      </div>

      {/* Table (Figma: Nutritionist/Table) */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1180px]">
            <HeaderRow />
            {filtered.map((r, i) => (
              <ClientRow
                key={r.id}
                r={r}
                last={i === filtered.length - 1}
                busy={busy === r.id}
                onDelete={() => del(r.id, r.clientName)}
              />
            ))}
          </div>
        </div>
        {filtered.length === 0 && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
              <SearchX className="size-5" strokeWidth={1.67} />
            </span>
            <h2 className="mt-4 text-base font-medium text-np-fg">No clients match &ldquo;{q.trim()}&rdquo;</h2>
            <p className="mt-1 text-sm text-np-muted">
              Try another name or condition, or clear the search to see all {rows.length} client
              {rows.length === 1 ? "" : "s"}.
            </p>
            <button onClick={() => setQ("")} className="btn-secondary mt-5 h-8 px-3">
              Clear search
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
