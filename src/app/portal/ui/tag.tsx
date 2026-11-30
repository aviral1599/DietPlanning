// Dish tag chip, the Figma "Customer/Tag" set (node 2008:4925): 24 px pill,
// 12 px regular text, in grey (neutral), lime or amber. Portal-only.
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const tagVariants = cva("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-normal tracking-[-0.04em]", {
  variants: {
    tone: {
      neutral: "bg-[var(--customer-fill-subtle)] text-foreground",
      lime: "bg-[var(--customer-lime-bg)] text-[var(--customer-status-approved-fg)]",
      amber: "bg-[var(--customer-status-pending-bg)] text-[var(--customer-status-pending-fg)]",
    },
  },
  defaultVariants: {
    tone: "neutral",
  },
});

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof tagVariants> {}

function Tag({ className, tone, ...props }: TagProps) {
  return <span className={cn(tagVariants({ tone }), className)} {...props} />;
}

export { Tag, tagVariants };
