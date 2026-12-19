import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCoach } from "@/lib/auth";
import { prisma } from "@/lib/db";
import BrandMark from "./BrandMark";
import LogoutButton from "./LogoutButton";
import NavLink from "./NavLink";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const coach = await getCurrentCoach();
  if (!coach) redirect("/login");
  const pending = await prisma.changeRequest.count({ where: { coachId: coach.id, status: "pending" } });

  const nav = (
    <>
      <NavLink href="/dashboard">Clients</NavLink>
      <NavLink href="/dashboard/new">New plan</NavLink>
      <NavLink href="/dashboard/food-bank">Food bank</NavLink>
      <NavLink href="/dashboard/approvals" badge={pending}>Requests</NavLink>
      <NavLink href="/dashboard/settings">Settings</NavLink>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-np-page">
      {/* Top bar (Figma: Nutritionist/Top bar) */}
      <header className="no-print sticky top-0 z-20 border-b border-np-line bg-np-page">
        <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-8">
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
              <BrandMark />
              <span className="truncate text-sm font-medium text-np-fg">{coach.clinicName}</span>
            </Link>
            <nav className="hidden items-center gap-0.5 rounded-full bg-white p-1 md:flex">{nav}</nav>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-np-lime text-xs font-medium text-np-lime-fg">
                {initials(coach.name)}
              </span>
              <span className="hidden text-sm font-medium text-np-fg md:block">{coach.name}</span>
            </div>
            <LogoutButton />
          </div>
        </div>
        {/* Small screens: the same nav, scrolling sideways under the bar */}
        <nav className="flex gap-0.5 overflow-x-auto px-4 pb-3 md:hidden">
          <div className="flex gap-0.5 rounded-full bg-white p-1">{nav}</div>
        </nav>
      </header>
      <main className="w-full flex-1 px-4 pb-12 pt-8 md:px-8">{children}</main>
    </div>
  );
}
