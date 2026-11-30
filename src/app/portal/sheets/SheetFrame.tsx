"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "../ui/icon-button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";

/**
 * Bottom sheet in the phone column, the Figma "Customer/Sheet" (node 2008:5094):
 * grabber, title with a muted subtitle and the round close, a scrolling body
 * (16 px side padding, 16 px between blocks) and an optional footer with a top
 * border. It grows with its content up to 88% of the screen.
 */
export default function SheetFrame({
  open,
  onClose,
  onCloseAutoFocus,
  title,
  subtitle,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /**
   * Runs once the sheet has closed and slid away. Radix only hands the focus
   * back to a Dialog Trigger, and these sheets have none, so without this the
   * focus drops to <body>. Call event.preventDefault(), then focus the opener.
   */
  onCloseAutoFocus?: (event: Event) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto flex max-h-[88dvh] w-full max-w-[430px] flex-col gap-0 rounded-t-[24px] border-0 p-0 pb-[env(safe-area-inset-bottom)] tracking-[-0.04em] text-foreground shadow-none"
        overlayClassName="bg-[var(--customer-scrim)]"
        onOpenAutoFocus={(e) => {
          // A field marked data-autofocus (the food bank search) takes the focus on open, as it did before.
          const field = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("[data-autofocus]");
          if (field) {
            e.preventDefault();
            field.focus({ preventScroll: true });
          }
        }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <div aria-hidden="true" className="flex shrink-0 justify-center pb-1 pt-2">
          <span className="h-[5px] w-9 rounded-full bg-[var(--customer-control-border)]" />
        </div>
        <SheetHeader className="shrink-0 flex-row items-start gap-3 space-y-0 px-4 pb-3 pt-2 text-left sm:text-left">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <SheetTitle className="text-[16px] font-medium leading-[22px]">{title}</SheetTitle>
            {subtitle && <SheetDescription className="text-[12px] leading-4 text-muted-foreground">{subtitle}</SheetDescription>}
          </div>
          <SheetClose asChild>
            <IconButton size="lg" aria-label="Close">
              <X aria-hidden="true" />
            </IconButton>
          </SheetClose>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-5 pt-1">{children}</div>
        {footer && <div className="flex shrink-0 flex-col gap-2 border-t border-border px-4 pb-4 pt-3">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
}
