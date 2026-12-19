"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

interface Initial {
  name: string;
  email: string;
  clinicName: string;
  hasApiKey: boolean;
}

type Section = "profile" | "ai";
type Status = { section: Section; ok: boolean; text: string } | null;

/** Inline save result next to a section's button (Figma: Status dot, "Saved"). */
function InlineStatus({ status, section }: { status: Status; section: Section }) {
  if (!status || status.section !== section) return null;
  return status.ok ? (
    <span className="inline-flex items-center gap-2 text-sm text-np-fg">
      <span className="size-1.5 rounded-full bg-np-green" />
      {status.text}
    </span>
  ) : (
    <span role="alert" className="text-sm text-red-600">
      {status.text}
    </span>
  );
}

export default function SettingsForm({ initial }: { initial: Initial }) {
  const [name, setName] = useState(initial.name);
  const [clinicName, setClinicName] = useState(initial.clinicName);
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(initial.hasApiKey);
  const [status, setStatus] = useState<Status>(null);
  const [toast, setToast] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  async function save(section: Section, body: Record<string, string>) {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ section, ok: false, text: data.error ?? "Could not save." });
        return;
      }
      setHasApiKey(data.hasApiKey);
      setStatus({ section, ok: true, text: "Saved" });
      setToast(true);
    } catch {
      setStatus({ section, ok: false, text: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* Profile (Figma: Nutritionist/Card) */}
        <section className="card p-6">
          <h2 className="text-base font-medium leading-[22px] text-np-fg">Profile</h2>
          <p className="mt-1 text-sm text-np-muted">Your name and clinic name appear on reports.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="coachName">Your name</label>
              <input id="coachName" className="input h-10" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="coachEmail">Email</label>
              <input
                id="coachEmail"
                className="input h-10 cursor-not-allowed border-np-fill bg-np-fill text-np-muted"
                value={initial.email}
                disabled
              />
              <p className="mt-1.5 text-xs text-np-muted">Your sign-in email</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="clinicName">Clinic / brand name (shown on reports)</label>
              <input id="clinicName" className="input h-10" value={clinicName} onChange={(e) => setClinicName(e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <button className="btn-primary" disabled={saving} onClick={() => save("profile", { name, clinicName })}>
              Save profile
            </button>
            <InlineStatus status={status} section="profile" />
          </div>
        </section>

        {/* AI analysis */}
        <section className="card p-6">
          <h2 className="text-base font-medium leading-[22px] text-np-fg">AI analysis (optional)</h2>
          <p className="mt-1 text-sm text-np-muted">
            The app works fully without AI, using its built-in clinical engine. Add an Anthropic API key to enable
            Claude-enhanced narrative analysis and personalised recommendations on each report.
          </p>
          <span
            className={`mt-4 inline-flex rounded-full px-2.5 py-1 text-xs leading-4 ${
              hasApiKey ? "bg-np-lime text-np-lime-fg" : "bg-np-fill text-np-fg"
            }`}
          >
            {hasApiKey ? "API key configured" : "No key · built-in only"}
          </span>
          <div className="mt-5">
            <label className="label" htmlFor="apiKey">Anthropic API key</label>
            <input
              id="apiKey"
              className={`input h-10 ${apiKey ? "font-mono" : ""}`}
              type="password"
              autoComplete="off"
              placeholder={hasApiKey ? "•••••••••• (leave blank to keep)" : "sk-ant-…"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="mt-1.5 text-xs text-np-muted">Stored securely on the server and never shown in the browser.</p>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <button
              className="btn-primary"
              disabled={saving || !apiKey.trim()}
              onClick={() => {
                save("ai", { anthropicKey: apiKey });
                setApiKey("");
              }}
            >
              Save key
            </button>
            {hasApiKey && (
              <button className="btn-secondary" disabled={saving} onClick={() => save("ai", { anthropicKey: "" })}>
                Remove key
              </button>
            )}
            <span className="ml-2">
              <InlineStatus status={status} section="ai" />
            </span>
          </div>
        </section>
      </div>

      {/* Toast (Figma: Nutritionist/Toast) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-8 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-np-primary px-4 py-2 text-sm text-white shadow-lg"
        >
          <Check className="size-4" strokeWidth={1.67} />
          Saved
        </div>
      )}
    </>
  );
}
