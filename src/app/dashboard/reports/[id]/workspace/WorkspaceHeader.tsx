"use client";

import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowLeft, ChevronDown, Download, FileSpreadsheet, FileText, Sheet } from "lucide-react";
import { conditionsLabel, subjectConditions } from "@/lib/conditions";
import type { SubjectInfo } from "@/lib/types";

export type WorkspaceTab = "assessment" | "analysis" | "menu" | "chart" | "portal";

export const WORKSPACE_TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "assessment", label: "Assessment" },
  { id: "analysis", label: "Analysis" },
  { id: "menu", label: "Exchange menu" },
  { id: "chart", label: "Diet chart" },
  { id: "portal", label: "Client portal" },
];

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "30 yr · female · PCOS, Weight loss · Insulin resistance · Vegetarian" */
function subtitle(s: SubjectInfo) {
  const conds = subjectConditions(s);
  const parts = [`${s.age} yr`, s.sex, conditionsLabel(conds).split(" + ").join(", ")];
  const g = s.glycemicStatus;
  if (g && g !== "none" && !conds.includes("diabetes") && !conds.includes("insulin-resistance")) {
    parts.push(g === "prediabetes" ? "Prediabetes" : "Insulin resistance");
  }
  parts.push(capitalize(s.dietPreference));
  return parts.join(" · ");
}

const ITEM =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-np-fg outline-none data-[highlighted]:bg-np-fill";

/** Client workspace header (Figma: Nutritionist/Workspace header): back link, name + plan status, downloads, tabs. */
export default function WorkspaceHeader({
  reportId,
  subject,
  status,
  onToggleStatus,
  tab,
  onTab,
}: {
  reportId: string;
  subject: SubjectInfo;
  status: string;
  onToggleStatus: () => void;
  tab: WorkspaceTab;
  onTab: (t: WorkspaceTab) => void;
}) {
  const final = status === "final";
  return (
    <div className="no-print mb-6 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/dashboard"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-np-muted transition hover:text-np-fg"
        >
          <ArrowLeft className="size-4" strokeWidth={1.67} />
          Clients
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-np-fg">{subject.clientName}</h1>
              <button
                type="button"
                onClick={onToggleStatus}
                title={final ? "Final plan · click to mark as draft" : "Draft plan · click to mark as final"}
                aria-label={final ? "Plan is final. Mark as draft" : "Plan is a draft. Mark as final"}
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs leading-4 transition hover:ring-1 hover:ring-np-line ${
                  final ? "bg-np-lime text-np-lime-fg" : "bg-np-fill text-np-fg"
                }`}
              >
                {final ? "final" : "draft"}
              </button>
            </div>
            <p className="mt-1 text-sm text-np-muted">{subtitle(subject)}</p>
          </div>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="btn-secondary">
                <Download className="size-4" strokeWidth={1.67} />
                Download
                <ChevronDown className="size-4" strokeWidth={1.67} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[200px] rounded-xl bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-np-line"
              >
                <DropdownMenu.Item asChild>
                  <a className={ITEM} href={`/api/reports/${reportId}/pdf`} target="_blank" rel="noopener noreferrer">
                    <FileText className="size-4" strokeWidth={1.67} />
                    PDF report
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <a className={ITEM} href={`/api/reports/${reportId}/export?format=excel`}>
                    <FileSpreadsheet className="size-4" strokeWidth={1.67} />
                    Excel workbook
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <a className={ITEM} href={`/api/reports/${reportId}/export?format=csv`}>
                    <Sheet className="size-4" strokeWidth={1.67} />
                    CSV
                  </a>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      {/* Tabs (Figma: Nutritionist/Tabs) */}
      <div className="overflow-x-auto">
        <div role="tablist" className="inline-flex gap-0.5 rounded-full bg-white p-1">
          {WORKSPACE_TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => onTab(t.id)}
              className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition ${
                tab === t.id ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
