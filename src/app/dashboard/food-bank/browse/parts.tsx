"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { DietMark } from "@/components/foodbank/ui";
import { formatPortion, scaled } from "@/lib/foodbank/bank";
import { CUISINE_SHORT, ROLE_LABELS, tagLabel, type Dish, type DishTag } from "@/lib/foodbank/types";

/* ---------- Filter chip (Figma: Nutritionist/Filter chip): white with a border, black when on ---------- */

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center whitespace-nowrap rounded-full border px-3 text-[13px] transition ${
        active ? "border-np-primary bg-np-primary text-white" : "border-np-line bg-white text-np-fg hover:border-np-subtle"
      }`}
    >
      {children}
    </button>
  );
}

export function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="w-28 shrink-0 pt-1.5 text-sm text-np-muted">{label}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/* ---------- Small read-only tag (Figma: Customer/Tag) ---------- */

export function Tag({ tone = "neutral", children }: { tone?: "neutral" | "lime" | "amber"; children: React.ReactNode }) {
  const cls = tone === "lime" ? "bg-np-lime text-np-lime-fg" : tone === "amber" ? "bg-np-pending-bg text-np-pending-fg" : "bg-np-fill text-np-fg";
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs leading-4 ${cls}`}>{children}</span>;
}

/* ---------- Dish card (Figma: Nutritionist/Dish card) ---------- */

const CARD_TAGS: DishTag[] = ["low-carb", "high-protein", "high-fibre", "millet", "iron-rich", "calcium-rich", "low-cal", "fried", "probiotic"];

export function DishCard({ dish: d, onOpen }: { dish: Dish; onOpen: () => void }) {
  const n = scaled(d.perUnit, d.unit.default);
  const neutral = d.allTags.filter((t) => CARD_TAGS.includes(t)).slice(0, 3);
  const irFriendly = d.allTags.includes("ir-friendly");
  const lowGi = d.gi === "low";
  return (
    <button onClick={onOpen} className="card flex flex-col p-5 text-left transition hover:ring-1 hover:ring-np-line">
      <div className="flex items-start gap-2.5">
        <span className="mt-[3px]">
          <DietMark dish={d} size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium leading-5 text-np-fg">{d.name}</div>
          <div className="truncate text-xs leading-4 text-np-muted">
            {ROLE_LABELS[d.role]} · {CUISINE_SHORT[d.cuisine]}
            {d.region ? ` · ${d.region}` : ""}
          </div>
        </div>
        {d.custom && <Tag>custom</Tag>}
      </div>
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="text-sm font-medium tabular-nums text-np-fg">{Math.round(n.kcal)} kcal</span>
        <span className="truncate text-xs text-np-muted">
          {formatPortion(d, d.unit.default)}
          {d.unit.note ? ` · ${d.unit.note}` : ""}
        </span>
      </div>
      <div className="mt-0.5 text-xs tabular-nums text-np-muted">
        P {Math.round(n.protein)} g · C {Math.round(n.carbs)} g · F {Math.round(n.fat)} g
      </div>
      {(neutral.length > 0 || irFriendly || lowGi) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {neutral.map((t) => (
            <Tag key={t}>{tagLabel(t)}</Tag>
          ))}
          {irFriendly && <Tag tone="amber">{tagLabel("ir-friendly")}</Tag>}
          {lowGi && <Tag tone="lime">Low GI</Tag>}
        </div>
      )}
    </button>
  );
}

/* ---------- Dish details dialog (Figma: Food bank · dish details) ---------- */

export function DishDialog({
  dish,
  onClose,
  footer,
  children,
}: {
  dish: Dish | null;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={!!dish} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92vh] flex-col rounded-t-[20px] bg-white shadow-xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-2rem)] sm:max-w-[880px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[20px]">
          {dish && (
            <>
              <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
                <div className="min-w-0">
                  <Dialog.Title className="text-base font-medium leading-6 text-np-fg">
                    {dish.name}
                    {dish.local && <span className="font-normal text-np-muted"> · {dish.local}</span>}
                  </Dialog.Title>
                  <Dialog.Description className="mt-0.5 text-xs text-np-muted">
                    {ROLE_LABELS[dish.role]} · {CUISINE_SHORT[dish.cuisine]}
                    {dish.region ? ` · ${dish.region}` : ""}
                  </Dialog.Description>
                </div>
                <Dialog.Close
                  aria-label="Close"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-np-fill text-np-fg transition hover:bg-np-neutral"
                >
                  <X className="size-4" strokeWidth={1.67} />
                </Dialog.Close>
              </div>
              <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
              {footer && <div className="border-t border-np-line px-6 py-4">{footer}</div>}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------- Confirm dialog (Figma: Nutritionist/Confirm dialog) ---------- */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/30" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[70] w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-6 shadow-xl focus:outline-none">
          <Dialog.Title className="text-base font-medium text-np-fg">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-np-muted">{description}</Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild>
              <button className="btn-secondary h-8 px-3">Cancel</button>
            </Dialog.Close>
            <button className="btn h-8 bg-red-600 px-3 text-white hover:bg-red-700" disabled={busy} onClick={onConfirm}>
              {busy ? "Deleting…" : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
