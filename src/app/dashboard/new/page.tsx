import IntakeForm from "./IntakeForm";

export default function NewPlanPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* Page header (Figma: Nutritionist/Page header) */}
      <div>
        <h1 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-np-fg">New plan</h1>
        <p className="mt-1 text-sm text-np-muted">
          Enter the client&apos;s assessment details. IBW, BMI, BMR, energy and macros are worked out for you, and an
          exchange-based menu is drafted automatically.
        </p>
      </div>
      <IntakeForm />
    </div>
  );
}
