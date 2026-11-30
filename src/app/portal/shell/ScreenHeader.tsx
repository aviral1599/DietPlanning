import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Big page title with an optional muted subtitle and right-side action, the
 * Figma "Customer/Screen header" (node 2005:1111). Full width with its own
 * 16 px side padding (12 px top, 4 px bottom), so don't put it inside px-4.
 * The action sits on the title row, e.g. <Button variant="outline" size="sm">.
 */
export default function ScreenHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-0.5 px-4 pb-1 pt-3 tracking-[-0.04em]", className)}>
      <div className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 text-[24px] font-medium leading-8 tracking-[-0.065em] text-foreground">{title}</h1>
        {action && <div className="flex shrink-0">{action}</div>}
      </div>
      {subtitle && <p className="text-[14px] leading-5 text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
