import { redirect } from "next/navigation";
import { getCurrentCoach } from "@/lib/auth";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const coach = await getCurrentCoach();
  if (!coach) redirect("/login");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-np-fg">Settings</h1>
        <p className="mt-1 text-sm text-np-muted">Manage your profile and AI analysis.</p>
      </div>
      <SettingsForm
        initial={{
          name: coach.name,
          email: coach.email,
          clinicName: coach.clinicName,
          hasApiKey: !!coach.anthropicKey,
        }}
      />
    </div>
  );
}
