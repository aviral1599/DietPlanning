import ApprovalsList from "./ApprovalsList";

export const dynamic = "force-dynamic";

export default function ApprovalsPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* Page header (Figma: Nutritionist/Page header) */}
      <div>
        <h1 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-np-fg">Client requests</h1>
        <p className="mt-1 text-sm text-np-muted">
          Changes your clients asked for in their portal. Approving applies the change to their chart immediately.
        </p>
      </div>
      <ApprovalsList />
    </div>
  );
}
