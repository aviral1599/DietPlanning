"use client";

import { useRef, useState, type ReactNode } from "react";
import { Calendar, Loader2, Search, Star, X } from "lucide-react";

// Shared pieces of the chart generator (Figma: "Create chart · step 1/2").

/** Field label with an optional muted hint after it. */
export function FieldLabel({ children, hint, htmlFor }: { children: ReactNode; hint?: string; htmlFor?: string }) {
  const Tag = htmlFor ? "label" : "div";
  return (
    <Tag className="label" htmlFor={htmlFor}>
      {children}
      {hint && <span className="ml-1.5 font-normal text-np-subtle">{hint}</span>}
    </Tag>
  );
}

/** "1 Plan settings — 2 Choose foods" stepper. */
export function Stepper({
  step,
  onStep,
  included,
  excluded,
}: {
  step: 1 | 2;
  onStep: (n: 1 | 2) => void;
  included: number;
  excluded: number;
}) {
  const items = [
    [1, "Plan settings"],
    [2, "Choose foods"],
  ] as const;
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label="Steps">
      {items.map(([n, label], i) => {
        const on = step === n;
        return (
          <li key={n} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-6 bg-np-line" aria-hidden="true" />}
            <button
              type="button"
              onClick={() => onStep(n)}
              aria-current={on ? "step" : undefined}
              className={`flex h-8 items-center gap-2 rounded-full pl-1 pr-3 font-medium transition ${
                on ? "bg-np-primary text-white" : "bg-np-fill text-np-muted hover:text-np-fg"
              }`}
            >
              <span className={`grid h-6 w-6 place-items-center rounded-full bg-white text-xs ${on ? "text-np-fg" : "text-np-muted"}`}>{n}</span>
              {label}
              {n === 2 && (included > 0 || excluded > 0) && (
                <span className={`flex items-center gap-1.5 text-xs font-normal ${on ? "text-white/70" : "text-np-subtle"}`}>
                  <span className="flex items-center gap-0.5">
                    <Star size={12} strokeWidth={1.67} aria-hidden="true" />
                    {included}
                    <span className="sr-only"> included</span>
                  </span>
                  <span className="flex items-center gap-0.5">
                    <X size={12} strokeWidth={1.67} aria-hidden="true" />
                    {excluded}
                    <span className="sr-only"> excluded</span>
                  </span>
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-23" → "Mon, 23 Nov 2026" (local date, no timezone shift). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return `${DAY[dt.getDay()]}, ${pad(dt.getDate())} ${MON[dt.getMonth()]} ${dt.getFullYear()}`;
}

/** Date field that shows "Mon, 23 Nov 2026" with a calendar icon; the native picker sits on top, invisible. */
export function DateField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative flex h-10 w-[200px] items-center gap-2 rounded-xl border border-np-line bg-white px-3 text-sm text-np-fg focus-within:border-np-fg">
      <Calendar size={16} strokeWidth={1.67} className="shrink-0 text-np-muted" aria-hidden="true" />
      <span className="truncate">{value ? formatIsoDate(value) : "Pick a date"}</span>
      <input
        ref={ref}
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => {
          try {
            ref.current?.showPicker?.();
          } catch {
            /* older browsers open the picker themselves */
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export type ExclusionMatch = { kind: "ing" | "dish"; key: string; label: string };
export type ExclusionToken = { kind: "ing" | "dish"; key: string; label: string };

/** Search box with the picked exclusions as removable tokens inside it, and a results list below. */
export function ExclusionSearch({
  search,
  onSearch,
  matches,
  tokens,
  onPick,
  onRemove,
}: {
  search: string;
  onSearch: (v: string) => void;
  matches: ExclusionMatch[];
  tokens: ExclusionToken[];
  onPick: (m: ExclusionMatch) => void;
  onRemove: (t: ExclusionToken) => void;
}) {
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const idx = Math.min(active, Math.max(0, matches.length - 1));
  return (
    <div className="relative max-w-2xl">
      <div
        className="flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-np-line bg-white px-3 py-1.5 transition focus-within:border-np-fg"
        onClick={() => inputRef.current?.focus()}
      >
        <Search size={16} strokeWidth={1.67} className="shrink-0 text-np-muted" aria-hidden="true" />
        {tokens.map((t) => (
          <span
            key={`${t.kind}:${t.key}`}
            className={`inline-flex items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1.5 text-xs font-medium ${
              t.kind === "ing" ? "bg-red-100 text-red-700" : "bg-np-pending-bg text-np-pending-fg"
            }`}
          >
            no {t.label}
            <button
              type="button"
              aria-label={`Remove no ${t.label}`}
              onClick={(e) => {
                e.stopPropagation();
                onRemove(t);
              }}
              className={`grid h-4 w-4 place-items-center rounded-full hover:bg-black/10 ${t.kind === "ing" ? "text-red-600" : "text-np-pending-fg"}`}
            >
              <X size={12} strokeWidth={2} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="min-w-[180px] flex-1 bg-transparent py-0.5 text-sm text-np-fg outline-none placeholder:text-np-subtle"
          placeholder={tokens.length ? "Add another…" : "Type to search, e.g. brinjal, mushroom, poha"}
          aria-label="Exclude ingredients or dishes"
          value={search}
          onChange={(e) => {
            onSearch(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && matches.length) {
              e.preventDefault();
              setActive((idx + 1) % matches.length);
            } else if (e.key === "ArrowUp" && matches.length) {
              e.preventDefault();
              setActive((idx - 1 + matches.length) % matches.length);
            } else if (e.key === "Enter" && matches.length) {
              e.preventDefault();
              onPick(matches[idx]);
              setActive(0);
            } else if (e.key === "Backspace" && !search && tokens.length) {
              onRemove(tokens[tokens.length - 1]);
            }
          }}
        />
      </div>
      {matches.length > 0 && (
        <div className="absolute z-10 mt-1.5 w-full rounded-xl border border-np-line bg-white p-1 shadow-lg" role="listbox">
          {matches.map((m, i) => (
            <button
              key={`${m.kind}:${m.key}`}
              type="button"
              role="option"
              aria-selected={i === idx}
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                onPick(m);
                setActive(0);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-np-fg ${i === idx ? "bg-np-fill" : ""}`}
            >
              <span>{m.label}</span>
              <span className="text-xs text-np-subtle">{m.kind === "ing" ? "Ingredient" : "Dish"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Button label with a spinner while the plan is being built. */
export function BusyLabel({ busy, children }: { busy?: boolean; children: ReactNode }) {
  if (!busy) return <>{children}</>;
  return (
    <span className="inline-flex items-center gap-2">
      <Loader2 size={16} strokeWidth={1.67} className="animate-spin" aria-hidden="true" />
      Building plan…
    </span>
  );
}
