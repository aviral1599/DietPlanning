"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Dot, KeyRound, Plus, WandSparkles, X } from "lucide-react";
import { Analysis } from "@/lib/types";
import type { LoadedReport } from "./ReportWorkspace";

type Tone = "goal" | "good" | "bad";

/** Leading marker for a list row: lime dot (goals), lime check (do's), red cross (don'ts). */
function Marker({ tone }: { tone: Tone }) {
  if (tone === "bad")
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
        <X className="size-3" strokeWidth={2.5} />
      </span>
    );
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
      {tone === "good" ? <Check className="size-3" strokeWidth={2.5} /> : <Dot className="size-5" strokeWidth={4} />}
    </span>
  );
}

/** One-line-or-more text box that grows with its content (list items wrap instead of scrolling). */
function AutoTextarea({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + 2}px`; // + the 1px top and bottom border
    };
    fit();
    // Re-fit when the width changes (first layout, font load, window resize).
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      className="min-h-8 flex-1 resize-none overflow-hidden rounded-xl border border-transparent px-2 py-1.5 text-sm leading-5 text-np-fg outline-none transition hover:border-np-line focus:border-np-fg"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
    />
  );
}

/** Editable list card (Figma: Analysis · Dietary goals / Do's / Don'ts / Foods). */
function EditableList({
  title,
  description,
  items,
  onChange,
  tone,
}: {
  title: string;
  description?: string;
  items: string[];
  onChange: (items: string[]) => void;
  tone: Tone;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    if (!draft.trim()) return;
    onChange([...items, draft.trim()]);
    setDraft("");
  };

  return (
    <section className="card flex flex-col p-6">
      <h3 className="text-base font-medium text-np-fg">{title}</h3>
      {description && <p className="mt-1 text-sm text-np-muted">{description}</p>}
      <ul className="mt-4 flex flex-col">
        {items.map((item, i) => (
          <li key={i} className="group flex items-center gap-1.5 border-b border-np-line py-1.5">
            <Marker tone={tone} />
            <AutoTextarea
              value={item}
              label={`${title} item ${i + 1}`}
              onChange={(v) => {
                const next = [...items];
                next[i] = v;
                onChange(next);
              }}
            />
            <button
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-np-muted transition hover:bg-np-fill hover:text-red-600"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label="Remove"
              title="Remove"
            >
              <X className="size-4" strokeWidth={1.67} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        <input
          className="input h-10"
          placeholder="Add item…"
          aria-label={`Add to ${title}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <button className="btn-secondary h-10" onClick={add}>
          <Plus className="size-4" strokeWidth={1.67} />
          Add
        </button>
      </div>
    </section>
  );
}

const sameAnalysis = (x: Analysis, y: Analysis) => JSON.stringify(x) === JSON.stringify(y);

export default function AnalysisTab({
  report,
  hasApiKey,
  onAnalysisChange,
  onSave,
  saving,
}: {
  report: LoadedReport;
  hasApiKey: boolean;
  onAnalysisChange: (a: Analysis) => void;
  onSave: (a: Analysis) => Promise<boolean | void> | void;
  saving: boolean;
}) {
  const a = report.analysis;
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Last saved version, to show the "unsaved changes" bar and let Discard restore it.
  const [saved, setSaved] = useState<Analysis>(a);
  const dirty = !sameAnalysis(a, saved);

  // Only a save the server accepted becomes the new saved version.
  async function save() {
    const sent = a;
    const ok = await onSave(sent);
    if (ok !== false) setSaved(sent);
  }

  const patch = (p: Partial<Analysis>) => onAnalysisChange({ ...a, ...p });

  async function runAI() {
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/reports/${report.id}/ai`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "AI analysis failed.");
        return;
      }
      onAnalysisChange(data.analysis);
    } catch {
      setAiError("Network error running AI analysis.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* AI bar */}
      <div className="card flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
            <WandSparkles className="size-5" strokeWidth={1.67} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-base font-medium text-np-fg">
                Analysis generated by {a.generatedBy === "claude" ? "Claude AI" : "the built-in engine"}
              </span>
              <span className="inline-flex items-center gap-2 text-sm text-np-fg">
                <span className={`size-1.5 rounded-full ${hasApiKey ? "bg-np-green" : "bg-np-subtle"}`} />
                {hasApiKey ? "AI ready" : "AI not set up"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-np-muted">
              {hasApiKey
                ? "Enhance the built-in analysis with a personalised Claude narrative."
                : "Add an Anthropic API key in Settings to enable Claude-enhanced analysis."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-primary" disabled={!hasApiKey || aiBusy} onClick={runAI}>
            <WandSparkles className="size-4" strokeWidth={1.67} />
            {aiBusy ? "Analysing…" : "Enhance with AI"}
          </button>
          {!hasApiKey && (
            <Link href="/dashboard/settings" className="btn-secondary">
              <KeyRound className="size-4" strokeWidth={1.67} />
              Configure API key
            </Link>
          )}
        </div>
      </div>
      {aiError && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">
          {aiError}
        </div>
      )}

      {a.aiNarrative && (
        <section className="card p-6">
          <h3 className="text-base font-medium text-np-fg">Clinical narrative</h3>
          <p className="mt-1 text-sm text-np-muted">Written by Claude from this client&apos;s assessment.</p>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-np-fg">{a.aiNarrative}</p>
        </section>
      )}

      <EditableList
        title="Dietary goals"
        description="These feed the PDF report and the client portal."
        items={a.dietaryGoals}
        onChange={(v) => patch({ dietaryGoals: v })}
        tone="goal"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditableList title="Do’s" items={a.dos} onChange={(v) => patch({ dos: v })} tone="good" />
        <EditableList title="Don’ts" items={a.donts} onChange={(v) => patch({ donts: v })} tone="bad" />
        <EditableList
          title="Foods to include"
          items={a.foodsToInclude}
          onChange={(v) => patch({ foodsToInclude: v })}
          tone="good"
        />
        <EditableList
          title="Foods to exclude"
          items={a.foodsToExclude}
          onChange={(v) => patch({ foodsToExclude: v })}
          tone="bad"
        />
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save analysis"}
        </button>
      </div>

      {/* Floating unsaved-changes bar (Figma: Analysis · unsaved changes) */}
      {dirty && (
        <div className="no-print fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-4 rounded-2xl bg-white py-2 pl-4 pr-2 shadow-[0_8px_24px_rgba(0,0,0,0.1)] ring-1 ring-np-line">
          <span className="flex items-center gap-2 whitespace-nowrap text-sm text-np-fg">
            <span className="size-1.5 rounded-full bg-np-amber" />
            You have unsaved changes
          </span>
          <span className="hidden whitespace-nowrap text-xs text-np-muted md:inline">
            Save before you leave or reload this page.
          </span>
          <div className="flex gap-2">
            <button className="btn-secondary" disabled={saving} onClick={() => onAnalysisChange(saved)}>
              Discard
            </button>
            <button className="btn-primary" disabled={saving} onClick={save}>
              {saving ? "Saving…" : "Save analysis"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
