"use client";

import type { ReactNode } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { CalendarDays, Check, ChevronDown, CircleAlert, Download, FileSpreadsheet, FileText, Plus, RotateCw, TriangleAlert } from "lucide-react";

// Pieces of the diet chart shell (Figma: Diet chart · Week, Save states, Loading, Load error, no chart yet).

export const MENU_CONTENT =
  "z-50 min-w-[220px] rounded-xl bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-np-line";
export const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-np-fg outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-np-fill";

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

/** "• All changes saved" / "• Saving…" / "• Unsaved changes" / "• Save failed  [Retry]" */
export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry?: () => void }) {
  const { dot, text, label } =
    state === "saving"
      ? { dot: "bg-np-subtle", text: "text-np-muted", label: "Saving…" }
      : state === "dirty"
        ? { dot: "bg-np-amber", text: "text-np-muted", label: "Unsaved changes" }
        : state === "error"
          ? { dot: "bg-red-600", text: "text-red-600", label: "Save failed" }
          : { dot: "bg-np-olive", text: "text-np-muted", label: "All changes saved" };
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm ${text}`}>
        <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </span>
      {state === "error" && onRetry && (
        <button className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-np-line bg-white px-2.5 text-xs font-medium text-np-fg transition hover:bg-np-fill" onClick={onRetry}>
          <RotateCw className="size-3.5" strokeWidth={1.67} />
          Retry
        </button>
      )}
    </span>
  );
}

/** Download ▾ (PDF / Excel) for a chart. */
export function DownloadMenu({ chartId }: { chartId: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="btn-secondary">
          <Download className="size-4" strokeWidth={1.67} />
          Download
          <ChevronDown className="size-4" strokeWidth={1.67} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className={MENU_CONTENT}>
          <DropdownMenu.Item asChild>
            <a className={MENU_ITEM} href={`/api/charts/${chartId}/pdf`} target="_blank" rel="noopener noreferrer">
              <FileText className="size-4" strokeWidth={1.67} />
              PDF
            </a>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <a className={MENU_ITEM} href={`/api/charts/${chartId}/export`}>
              <FileSpreadsheet className="size-4" strokeWidth={1.67} />
              Excel
            </a>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** A white notice card under the chart toolbar (Figma: Conflict banner / Error banner / Shared but no portal login). */
export function Banner({ tone, children, action }: { tone: "amber" | "red"; children: ReactNode; action?: ReactNode }) {
  const Icon = tone === "red" ? CircleAlert : TriangleAlert;
  return (
    <div role={tone === "red" ? "alert" : "status"} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
      <span
        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${tone === "red" ? "bg-red-50 text-red-600" : "bg-np-pending-bg text-np-pending-fg"}`}
      >
        <Icon className="size-3.5" strokeWidth={1.67} />
      </span>
      <div className="min-w-0 flex-1 text-sm text-np-fg">{children}</div>
      {action}
    </div>
  );
}

/** Bottom-centre toast (Figma: Nutritionist/Toast), with an optional Undo. */
export function Toast({ message, onUndo }: { message: string; onUndo?: () => void }) {
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex min-h-10 max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-np-primary py-2 pl-4 pr-4 text-sm text-white shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
    >
      <Check className="size-4 shrink-0 text-np-brand" strokeWidth={1.67} />
      <span className="min-w-0">{message}</span>
      {onUndo && (
        <button className="-my-1 -mr-1.5 shrink-0 rounded-full px-2 py-1 font-medium text-np-brand transition hover:bg-white/10" onClick={onUndo}>
          Undo
        </button>
      )}
    </div>
  );
}

/** Centred state inside a card: icon circle, title, line, one action. */
function StateCard({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      {icon}
      <h2 className="mt-3 text-base font-medium text-np-fg">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-np-muted">{children}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}

export function NoChartYet({ clientName, onCreate }: { clientName: string; onCreate: () => void }) {
  return (
    <StateCard
      icon={
        <span className="flex size-10 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
          <CalendarDays className="size-5" strokeWidth={1.67} />
        </span>
      }
      title="No diet chart yet"
      action={
        <button className="btn-primary" onClick={onCreate}>
          <Plus className="size-4" strokeWidth={1.67} />
          Create a diet chart
        </button>
      }
    >
      Build a day-by-day plan of real dishes from the food bank, sized to {clientName}’s targets and rotated so dishes don’t repeat too
      often.
    </StateCard>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <StateCard
      icon={
        <span className="flex size-10 items-center justify-center rounded-full bg-red-50 text-red-600">
          <CircleAlert className="size-5" strokeWidth={1.67} />
        </span>
      }
      title="Couldn’t load the diet chart"
      action={
        <button className="btn-secondary" onClick={onRetry}>
          <RotateCw className="size-4" strokeWidth={1.67} />
          Try again
        </button>
      }
    >
      Check your internet connection, then try again.
    </StateCard>
  );
}

const Bone = ({ className }: { className: string }) => <div className={`rounded-full bg-np-fill ${className}`} />;

/** Grey placeholder of the chart page while it loads (Figma: Diet chart · Loading). */
export function ChartSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading diet charts">
      <div className="card flex items-center justify-between gap-4 px-5 py-5">
        <div className="space-y-2">
          <Bone className="h-4 w-48" />
          <Bone className="h-3 w-64" />
        </div>
        <div className="hidden items-center gap-3 sm:flex">
          <Bone className="h-3 w-28" />
          <Bone className="h-5 w-36" />
          <div className="h-9 w-28 rounded-md bg-np-fill" />
          <div className="h-9 w-20 rounded-md bg-np-fill" />
        </div>
      </div>
      <div className="card space-y-4 p-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-3 w-20" />
              <Bone className="h-1 w-full" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {["w-64", "w-28", "w-24", "w-24", "w-32"].map((w, i) => (
            <Bone key={i} className={`h-6 ${w}`} />
          ))}
        </div>
        <Bone className="h-3 w-1/2" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-10 w-40 rounded-full bg-white" />
        <Bone className="h-4 w-44 bg-white" />
        <div className="ml-auto h-9 w-20 rounded-md bg-white" />
      </div>
      <div className="card h-[420px] p-5">
        <div className="grid grid-cols-7 gap-3">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-3 w-16" />
              <Bone className="h-1 w-full" />
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-7 gap-3">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-10 rounded-xl bg-np-fill" />
          ))}
        </div>
      </div>
    </div>
  );
}
