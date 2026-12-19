import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getSession } from "@/lib/auth";
import BrandMark from "../dashboard/BrandMark";
import AuthForm from "./AuthForm";

const BENEFITS = [
  "IBW, BMI, BMR & energy calculations done for you",
  "Exchange-based menus from a built-in Indian food database",
  "AI-assisted goals, do’s & don’ts, and food guidance",
  "PDF & Excel reports, with full client history",
];

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="flex min-h-screen bg-np-page">
      {/* Brand panel (Figma: Sign in · Brand panel): lime with dark glows at the top */}
      <div
        className="relative hidden w-1/2 flex-col justify-between overflow-hidden p-14 lg:flex"
        style={{
          background: [
            "radial-gradient(ellipse 95% 70% at 25% 20%, rgba(12,14,6,1) 0%, rgba(12,14,6,0.9) 40%, rgba(12,14,6,0) 80%)",
            "radial-gradient(ellipse 80% 60% at 90% 12%, rgba(12,14,6,0.95) 0%, rgba(12,14,6,0) 75%)",
            "linear-gradient(180deg, rgba(12,14,6,0.7) 0%, rgba(12,14,6,0.45) 45%, rgba(12,14,6,0) 72%)",
            "#c5eb38",
          ].join(", "),
        }}
      >
        <div className="flex items-center gap-3">
          <BrandMark size={40} />
          <span className="text-base font-medium text-white">NutriPlan</span>
        </div>
        <div className="flex flex-col gap-10">
          <h1 className="max-w-[540px] text-[40px] font-light leading-[44px] tracking-[-0.02em] text-white">
            Clinical diet planning, from assessment to downloadable report.
          </h1>
          <ul className="flex flex-col gap-4">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-3 text-base font-light leading-5 text-white">
                <Check className="size-5 shrink-0 text-np-lime" strokeWidth={1.67} />
                {b}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-np-fg">For qualified health coaches &amp; dietitians.</p>
      </div>

      {/* Form side */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="flex w-full max-w-[400px] flex-col gap-4">
          <div className="mb-4 flex items-center gap-3 lg:hidden">
            <BrandMark size={40} />
            <span className="text-base font-medium text-np-fg">NutriPlan</span>
          </div>
          <AuthForm />
          <Link
            href="/portal/login"
            className="card flex items-center justify-center gap-1.5 px-5 py-4 text-sm transition hover:bg-white/70"
          >
            <span className="text-np-muted">Are you a client?</span>
            <span className="font-medium text-np-fg">Sign in to your diet portal</span>
            <ArrowRight className="size-4 text-np-fg" strokeWidth={1.67} />
          </Link>
        </div>
      </div>
    </div>
  );
}
