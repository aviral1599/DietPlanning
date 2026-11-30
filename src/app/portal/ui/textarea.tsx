// shadcn/ui Textarea (Tailwind v3 source). Portal-only.
// Styled as the field of the Figma "Customer/Text area" (node 2008:5005):
// white, 12 px radius, grey border, 14 px text, light grey placeholder, three lines tall.
import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full resize-none rounded-xl border border-border bg-white px-3 py-2.5 text-[14px] leading-5 text-foreground placeholder:text-[var(--customer-text-subtle)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
