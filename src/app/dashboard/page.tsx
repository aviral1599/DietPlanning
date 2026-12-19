import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ClientList, { ReportRow, PortalState } from "./ClientList";

export const dynamic = "force-dynamic";

function portalState(client: { passwordHash: string | null; portalEnabled: boolean } | null): PortalState {
  if (!client || !client.passwordHash) return "not-set-up";
  return client.portalEnabled ? "active" : "paused";
}

export default async function DashboardHome() {
  const session = await getSession();
  if (!session) redirect("/login");

  const reports = await prisma.report.findMany({
    where: { coachId: session.coachId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      clientName: true,
      age: true,
      sex: true,
      dietType: true,
      conditions: true,
      glycemicStatus: true,
      dietPreference: true,
      status: true,
      results: true,
      updatedAt: true,
      client: { select: { passwordHash: true, portalEnabled: true } },
      charts: {
        select: {
          shared: true,
          _count: { select: { requests: { where: { status: "pending" } } } },
        },
      },
    },
  });

  const rows: ReportRow[] = reports.map((r) => {
    let energy = 0;
    let bmi = 0;
    try {
      const res = JSON.parse(r.results);
      energy = res.energy ?? 0;
      bmi = res.bmi ?? 0;
    } catch {
      /* ignore */
    }
    return {
      id: r.id,
      clientName: r.clientName,
      age: r.age,
      sex: r.sex,
      dietType: r.dietType,
      conditions: r.conditions,
      glycemicStatus: r.glycemicStatus,
      dietPreference: r.dietPreference,
      status: r.status,
      energy,
      bmi,
      updatedAt: r.updatedAt.toISOString(),
      chart: r.charts.length === 0 ? "none" : r.charts.some((c) => c.shared) ? "shared" : "not-shared",
      portal: portalState(r.client),
      pendingRequests: r.charts.reduce((n, c) => n + c._count.requests, 0),
    };
  });

  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-medium tracking-[-0.025em] text-np-fg">Clients</h1>
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-np-lime text-np-lime-fg">
            <Users className="size-5" strokeWidth={1.67} />
          </span>
          <h2 className="mt-4 text-base font-medium text-np-fg">No client plans yet</h2>
          <p className="mt-1 max-w-md text-sm text-np-muted">
            Create your first diet plan. Enter the client&apos;s details and the calculations, menu and report are done
            for you.
          </p>
          <Link href="/dashboard/new" className="btn-primary mt-6">
            <Plus className="size-4" strokeWidth={1.67} />
            New plan
          </Link>
        </div>
      </div>
    );
  }

  return <ClientList rows={rows} />;
}
