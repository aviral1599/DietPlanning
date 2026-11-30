import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * White rounded card with a small muted heading on top, the Figma
 * "Customer/Section card" (node 2005:1270). 16 px padding, 20 px radius,
 * 6 px under the heading. Content defaults to 14 px text. No outer margin:
 * put it inside px-4 (or give it mx-4).
 */
export default function SectionCard({
  heading,
  className,
  children,
  ...props
}: { heading?: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-[20px] bg-card p-4 text-[14px] leading-5 tracking-[-0.04em] text-foreground", className)} {...props}>
      {heading && <h2 className="mb-1.5 text-[12px] leading-4 text-muted-foreground">{heading}</h2>}
      {children}
    </section>
  );
}
