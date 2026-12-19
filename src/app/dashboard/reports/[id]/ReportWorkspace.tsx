"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Analysis, CalcResults, MenuPlan, NutritionSettings, SubjectInfo } from "@/lib/types";
import WorkspaceHeader, { type WorkspaceTab } from "./workspace/WorkspaceHeader";
import AssessmentTab from "./AssessmentTab";
import AnalysisTab from "./AnalysisTab";
import MenuTab from "./MenuTab";
import ChartTab from "./chart/ChartTab";
import PortalTab from "./PortalTab";

export interface LoadedReport {
  id: string;
  status: string;
  aiProvider: string;
  subject: SubjectInfo;
  settings: NutritionSettings;
  results: CalcResults;
  menuPlan: MenuPlan;
  analysis: Analysis;
  clinicName: string;
  coachName: string;
  updatedAt: string;
}

type Tab = WorkspaceTab;

export default function ReportWorkspace({
  initial,
  hasApiKey,
  initialTab,
}: {
  initial: LoadedReport;
  hasApiKey: boolean;
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [report, setReport] = useState<LoadedReport>(initial);
  const [tab, setTab] = useState<Tab>(initialTab ?? "assessment");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2500);
  };

  // Persist the full current report (menu/analysis/settings/status) without
  // re-running the engine, so coach edits are preserved.
  const saveEdits = useCallback(
    async (patch?: Partial<Pick<LoadedReport, "menuPlan" | "analysis" | "status">>): Promise<boolean> => {
      setSaving(true);
      try {
        const body = {
          recompute: false,
          settings: report.settings,
          menuPlan: patch?.menuPlan ?? report.menuPlan,
          analysis: patch?.analysis ?? report.analysis,
          status: patch?.status ?? report.status,
        };
        const res = await fetch(`/api/reports/${report.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error();
        flash("Saved");
        router.refresh();
        return true;
      } catch {
        flash("Save failed");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [report, router]
  );

  // Recompute the assessment from edited subject/settings.
  const recompute = useCallback(
    async (subject: SubjectInfo, settings: Partial<NutritionSettings>) => {
      setSaving(true);
      try {
        const res = await fetch(`/api/reports/${report.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...subject, settings, recompute: true }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        // Re-pull the fresh computed report.
        const fresh = await fetch(`/api/reports/${report.id}`).then((r) => r.json());
        const r = fresh.report;
        setReport((prev) => ({
          ...prev,
          subject,
          settings: JSON.parse(r.settings),
          results: JSON.parse(r.results),
          menuPlan: JSON.parse(r.menuPlan),
          analysis: JSON.parse(r.analysis),
          status: r.status,
        }));
        flash("Recalculated");
        router.refresh();
      } catch {
        flash("Recalculation failed");
      } finally {
        setSaving(false);
      }
    },
    [report.id, router]
  );

  const toggleStatus = async () => {
    const next = report.status === "final" ? "draft" : "final";
    setReport((p) => ({ ...p, status: next }));
    await saveEdits({ status: next });
  };

  const setMenuPlan = (menuPlan: MenuPlan) =>
    setReport((p) => ({ ...p, menuPlan }));
  const setAnalysis = (analysis: Analysis) =>
    setReport((p) => ({ ...p, analysis }));

  return (
    <div>
      <WorkspaceHeader
        reportId={report.id}
        subject={report.subject}
        status={report.status}
        onToggleStatus={toggleStatus}
        tab={tab}
        onTab={setTab}
      />

      {tab === "assessment" && (
        <AssessmentTab report={report} onRecompute={recompute} saving={saving} />
      )}
      {tab === "analysis" && (
        <AnalysisTab
          report={report}
          hasApiKey={hasApiKey}
          onAnalysisChange={setAnalysis}
          onSave={(a) => saveEdits({ analysis: a })}
          saving={saving}
        />
      )}
      {tab === "menu" && (
        <MenuTab
          report={report}
          onMenuChange={setMenuPlan}
          onSave={(m) => saveEdits({ menuPlan: m })}
          saving={saving}
        />
      )}

      {tab === "chart" && <ChartTab reportId={report.id} subject={report.subject} />}
      {tab === "portal" && <PortalTab reportId={report.id} clientName={report.subject.clientName} />}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-30 flex h-10 items-center gap-2 rounded-xl bg-np-primary px-4 text-sm text-white shadow-lg"
        >
          {/failed/i.test(toast) ? (
            <CircleAlert className="size-4 text-red-300" strokeWidth={1.67} />
          ) : (
            <CircleCheck className="size-4 text-np-lime" strokeWidth={1.67} />
          )}
          {toast}
        </div>
      )}
    </div>
  );
}
