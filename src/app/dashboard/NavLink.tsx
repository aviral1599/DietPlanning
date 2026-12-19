"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** One item in the top-bar nav (Figma: Nutritionist/Nav item): 32px pill, black when active. */
export default function NavLink({
  href,
  children,
  badge,
}: {
  href: string;
  children: React.ReactNode;
  badge?: number;
}) {
  const pathname = usePathname();
  const active = href === "/dashboard" ? pathname === href || pathname.startsWith("/dashboard/reports") : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition ${
        active ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
      }`}
    >
      {children}
      {!!badge && badge > 0 && (
        <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-np-pending-bg px-1.5 py-px text-[11px] font-medium leading-4 text-np-pending-fg">
          {badge}
        </span>
      )}
    </Link>
  );
}
