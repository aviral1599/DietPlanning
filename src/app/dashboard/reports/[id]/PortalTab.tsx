"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  CirclePause,
  Copy,
  FileText,
  KeyRound,
  Mail,
  ShoppingCart,
  UtensilsCrossed,
} from "lucide-react";

interface PortalStatus {
  clientId: string | null;
  email: string | null;
  enabled: boolean;
  hasPassword: boolean;
  lastLoginAt: string | null;
}

type AccessState = "active" | "paused" | "not-set-up";

const ACCESS: Record<AccessState, { label: string; dot: string }> = {
  active: { label: "Active", dot: "bg-np-green" },
  paused: { label: "Paused", dot: "bg-np-amber" },
  "not-set-up": { label: "Not set up", dot: "bg-np-subtle" },
};

const ICON = { className: "size-4 shrink-0", strokeWidth: 1.67 } as const;

/** Card shell (Figma: Nutritionist/Card): white, radius 20, padding 24. */
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card p-6 ${className}`}>{children}</section>;
}

function CardTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h2 className="text-base font-medium leading-[22px] text-np-fg">{children}</h2>
      {right}
    </div>
  );
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-np-fill ${className}`} />;
}

const formatLogin = (iso: string) =>
  new Date(iso)
    .toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\b(AM|PM)\b/, (m) => m.toLowerCase());

export default function PortalTab({ reportId, clientName }: { reportId: string; clientName: string }) {
  const [status, setStatus] = useState<PortalStatus | null>(null);
  const [pending, setPending] = useState(0);
  const [sharedChart, setSharedChart] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [confirmPause, setConfirmPause] = useState(false);

  useEffect(() => {
    fetch(`/api/reports/${reportId}/portal`)
      .then((r) => r.json())
      .then((d) => {
        setStatus(d.portal);
        setPending(d.pending ?? 0);
        setEmail(d.portal?.email ?? "");
      });
    fetch(`/api/reports/${reportId}/charts`)
      .then((r) => r.json())
      .then((d) => setSharedChart(d.charts?.find((c: { shared: boolean }) => c.shared)?.title ?? null));
  }, [reportId]);

  const save = async (resetPassword = false) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus(data.portal);
      setPassword(data.password ?? null);
      setEditingEmail(false);
      setCopied(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    setBusy(true);
    const data = await fetch(`/api/reports/${reportId}/portal`, { method: "DELETE" }).then((r) => r.json());
    setStatus(data.portal);
    setPassword(null);
    setBusy(false);
    setConfirmPause(false);
  };

  const firstName = clientName.split(" ")[0];
  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/portal/login` : "/portal/login";
  const shownUrl = loginUrl.replace(/^https?:\/\//, "");
  const message = [
    `Hi ${firstName}, your personalised diet plan is ready on NutriPlan.`,
    "",
    `Login: ${loginUrl}`,
    `Email: ${status?.email ?? email}`,
    ...(password ? [`Password: ${password}`] : []),
    "",
    "You can see your daily meals, grocery list and guidelines, and request changes from there.",
  ].join("\n");

  const side = (
    <div className="flex flex-col gap-4">
      <Card>
        <CardTitle>What the client sees</CardTitle>
        <ul className="mt-4 flex flex-col gap-3 text-sm leading-5 text-np-fg">
          <li className="flex gap-3"><UtensilsCrossed {...ICON} className="mt-0.5 size-4 shrink-0 text-np-muted" />Today’s meals with timings, portions and recipes</li>
          <li className="flex gap-3"><CalendarDays {...ICON} className="mt-0.5 size-4 shrink-0 text-np-muted" />The full weekly / monthly chart</li>
          <li className="flex gap-3"><ShoppingCart {...ICON} className="mt-0.5 size-4 shrink-0 text-np-muted" />A weekly grocery list</li>
          <li className="flex gap-3"><FileText {...ICON} className="mt-0.5 size-4 shrink-0 text-np-muted" />Their assessment, goals and do’s &amp; don’ts</li>
          <li className="flex gap-3"><ArrowLeftRight {...ICON} className="mt-0.5 size-4 shrink-0 text-np-muted" />A way to request dish swaps or portion changes. You approve or decline.</li>
        </ul>
      </Card>
      <Card>
        <CardTitle>Shared plan</CardTitle>
        <div className="mt-4 flex items-start justify-between gap-3 text-sm leading-5 text-np-fg">
          <p>
            {sharedChart ? (
              <>“{sharedChart}” is visible to the client.</>
            ) : (
              <>
                No chart is shared yet. Turn on <span className="font-medium">Share with client</span> in the Diet chart tab.
              </>
            )}
          </p>
          <span
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs leading-4 ${
              sharedChart ? "bg-np-lime text-np-lime-fg" : "bg-np-fill text-np-fg"
            }`}
          >
            {sharedChart ? "shared" : "not shared"}
          </span>
        </div>
        {pending > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded-full bg-np-pending-bg px-2 py-0.5 text-[11px] font-medium leading-4 text-np-pending-fg">
              {pending} pending request{pending > 1 ? "s" : ""}
            </span>
            <Link href="/dashboard/approvals" className="inline-flex items-center gap-1 text-sm font-medium text-np-fg hover:underline">
              Review <ArrowRight {...ICON} />
            </Link>
          </div>
        )}
      </Card>
    </div>
  );

  const grid = "grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

  if (!status) {
    return (
      <div className={grid} aria-busy="true" aria-label="Loading client portal">
        <Card>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-3 h-4 w-80 max-w-full" />
          <Skeleton className="mt-5 h-16 w-full rounded-xl" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-9 w-32" />
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-3 h-4 w-5/6" />
            <Skeleton className="mt-3 h-4 w-2/3" />
          </Card>
          <Card>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-4 h-4 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  const access: AccessState = status.enabled ? "active" : status.hasPassword ? "paused" : "not-set-up";
  const showForm = !status.enabled || editingEmail;

  return (
    <div className={grid}>
      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle
            right={
              <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-np-fg">
                <span className={`size-1.5 rounded-full ${ACCESS[access].dot}`} />
                {ACCESS[access].label}
              </span>
            }
          >
            Client portal access
          </CardTitle>
          <p className="mt-1 text-sm text-np-muted">
            Give <span className="font-medium text-np-fg">{clientName}</span> their own login to view their plan on any phone or
            computer.
          </p>

          {error && <div role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          {showForm && (
            <div className="mt-5">
              <label className="label" htmlFor="clientEmail">
                {editingEmail ? "New login email" : "Client email (their login)"}
              </label>
              <input
                id="clientEmail"
                type="email"
                className="input h-10 max-w-md"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
              />
              <p className="mt-1.5 text-xs text-np-muted">
                {editingEmail
                  ? `${firstName} signs in with this email from now on. Their password stays the same.`
                  : status.hasPassword
                    ? `Access is paused. Turning it back on keeps ${firstName}'s plan and history.`
                    : `A password is created and shown once, with a message you can send to ${firstName}.`}
              </p>
              <div className="mt-4 flex gap-2">
                <button className="btn-primary" disabled={busy || !email} onClick={() => save(false)}>
                  {busy ? "Saving…" : editingEmail ? "Save email" : status.hasPassword ? "Save & enable access" : "Create login"}
                </button>
                {editingEmail && (
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setEditingEmail(false);
                      setEmail(status.email ?? "");
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}

          {status.enabled && !editingEmail && (
            <>
              <dl className="mt-5 grid gap-4 rounded-xl bg-np-page p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-np-muted">Login email</dt>
                  <dd className="mt-1 truncate text-sm text-np-fg">{status.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-np-muted">Last login</dt>
                  <dd className="mt-1 text-sm text-np-fg">{status.lastLoginAt ? formatLogin(status.lastLoginAt) : "Not yet"}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button className="btn-secondary" disabled={busy} onClick={() => save(true)}>
                  <KeyRound {...ICON} />
                  Reset password
                </button>
                <button className="btn-secondary" onClick={() => setEditingEmail(true)}>
                  <Mail {...ICON} />
                  Change email
                </button>
                <button
                  className="btn ml-auto px-3 text-red-600 hover:bg-red-50"
                  disabled={busy}
                  onClick={() => setConfirmPause(true)}
                >
                  <CirclePause {...ICON} />
                  Pause access
                </button>
              </div>
            </>
          )}

          {password && (
            <div className="mt-5 rounded-xl bg-np-lime p-4 text-np-fg">
              <div className="flex items-center gap-2 text-sm">
                <CircleCheck {...ICON} />
                Login created. Share these details with {clientName}.
              </div>
              <dl className="mt-3 grid grid-cols-[88px_minmax(0,1fr)] gap-x-4 gap-y-2 pl-6 text-sm">
                <dt className="text-np-lime-fg">URL</dt>
                <dd className="truncate font-medium">{shownUrl}</dd>
                <dt className="text-np-lime-fg">Email</dt>
                <dd className="truncate font-medium">{status.email}</dd>
                <dt className="text-np-lime-fg">Password</dt>
                <dd className="font-mono font-medium">{password}</dd>
              </dl>
              <p className="mt-3 pl-6 text-xs text-np-lime-fg">This password is shown only once. Use “Reset password” to issue a new one.</p>
            </div>
          )}
        </Card>

        {status.enabled && (
          <Card>
            <CardTitle>Message to send</CardTitle>
            <p className="mt-1 text-sm text-np-muted">Send this to {firstName} on WhatsApp or email.</p>
            <div className="mt-4 whitespace-pre-wrap rounded-xl bg-np-page p-4 text-sm leading-5 text-np-fg">{message}</div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                className={password ? "btn-primary" : "btn-secondary"}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(message);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? <Check {...ICON} /> : <Copy {...ICON} />}
                {copied ? "Copied" : "Copy message"}
              </button>
              <span className="text-xs text-np-muted">
                {password
                  ? "Copies the message with the login link, email and password."
                  : "Passwords are shown only once, so this message has none. Use Reset password to send a new one."}
              </span>
            </div>
          </Card>
        )}
      </div>

      {side}

      {/* Pause access confirm (Figma: Nutritionist/Confirm dialog) */}
      <Dialog.Root open={confirmPause} onOpenChange={setConfirmPause}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-6 shadow-xl focus:outline-none">
            <Dialog.Title className="text-base font-medium text-np-fg">Pause {clientName}&apos;s portal access?</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-np-muted">
              {firstName} won&apos;t be able to sign in. Their plan and history are kept, and you can turn access back on any time.
            </Dialog.Description>
            <div className="mt-6 flex justify-end gap-2">
              <Dialog.Close asChild>
                <button className="btn-secondary">Cancel</button>
              </Dialog.Close>
              <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={busy} onClick={revoke}>
                {busy ? "Pausing…" : "Pause access"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
