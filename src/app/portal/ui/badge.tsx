// shadcn/ui Badge (Tailwind v3 source). Portal-only. Renders a <span> so it can sit inside buttons.
// The pending / approved / declined / cancelled variants are the Figma
// "Customer/Status badge" set (node 2005:799): 20 px pill, 11 px medium text.
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const STATUSES = ["pending", "approved", "declined", "cancelled"] as const;

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
        pending: "bg-[var(--customer-status-pending-bg)] text-[var(--customer-status-pending-fg)]",
        approved: "bg-[var(--customer-status-approved-bg)] text-[var(--customer-status-approved-fg)]",
        declined: "bg-[var(--customer-status-declined-bg)] text-[var(--customer-status-declined-fg)]",
        cancelled: "bg-[var(--customer-neutral-bg)] text-[var(--customer-neutral-fg)]",
      },
    },
    compoundVariants: [
      {
        variant: [...STATUSES],
        // Leading after the font size: tailwind-merge drops a line height that comes before one.
        className: "shrink-0 whitespace-nowrap rounded-full border-0 px-2 text-[11px] font-medium leading-4 tracking-[-0.04em]",
      },
    ],
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
