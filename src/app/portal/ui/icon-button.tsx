// Grey icon-only button. Portal-only.
// - size "default": the Figma "Customer/Icon button" (node 2005:765), 24 px,
//   6 px radius, 14 px icon. The "..." on a meal card.
// - size "lg": the round close at the top right of the Figma "Customer/Sheet"
//   (node 2008:5094), 28 px circle, 16 px icon.
// Icons get the Figma 1.67 px stroke. Always give it an aria-label.
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const iconButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center bg-[var(--customer-fill-subtle)] text-foreground outline-none transition-colors hover:bg-[#e8e8e8] focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-border [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      size: {
        default: "h-6 w-6 rounded-md [&_svg]:size-3.5 [&_svg]:[stroke-width:2.857]",
        lg: "h-7 w-7 rounded-full [&_svg]:size-4 [&_svg]:[stroke-width:2.5]",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
);

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof iconButtonVariants> {
  "aria-label": string;
  asChild?: boolean;
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(({ className, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} type={asChild ? type : (type ?? "button")} className={cn(iconButtonVariants({ size }), className)} {...props} />;
});
IconButton.displayName = "IconButton";

export { IconButton, iconButtonVariants };
