import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastMessage {
  text: string;
  /** "success" shows the lime tick of the Figma toast; errors ("Couldn't save your tick…") show the text alone. */
  tone: "success" | "error";
}

/**
 * Short message above the tab bar, the Figma "Customer/Toast" (node 2008:4945):
 * a dark pill, 14 px text, 16 px above the tab bar. PortalApp clears it after 3 s.
 *
 * The two live regions are always on the page and only their content changes,
 * so screen readers announce each message: errors as an alert, the rest as a
 * status. Their aria-live attribute also keeps them readable while a sheet is
 * open (Radix hides the rest of the page from screen readers then). The pill
 * is z-[60], above the sheets and their dimmed overlay (both z-50).
 */
export default function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true">
        {toast?.tone === "success" && <Pill toast={toast} />}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true">
        {toast?.tone === "error" && <Pill toast={toast} />}
      </div>
    </>
  );
}

function Pill({ toast }: { toast: ToastMessage }) {
  const success = toast.tone === "success";
  return (
    <div
      className={cn(
        "fixed bottom-[calc(85px+env(safe-area-inset-bottom))] left-1/2 z-[60] flex w-max max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2 rounded-full bg-primary py-2.5 text-[14px] leading-5 tracking-[-0.04em] text-primary-foreground shadow-[0_4px_12px_-2px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.06)]",
        success ? "pl-3 pr-4" : "px-4"
      )}
    >
      {success && <Check className="size-4 shrink-0 text-[var(--customer-lime-bg)]" strokeWidth={2.5} aria-hidden="true" />}
      <span className="min-w-0">{toast.text}</span>
    </div>
  );
}
