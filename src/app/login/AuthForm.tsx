"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const segment = (m: "login" | "register", text: string) => (
    <button
      type="button"
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      aria-pressed={mode === m}
      className={`flex h-8 flex-1 items-center justify-center rounded-full px-3 text-xs font-medium transition ${
        mode === m ? "bg-np-primary text-white" : "text-np-muted hover:text-np-fg"
      }`}
    >
      {text}
    </button>
  );

  return (
    <div className="card p-6">
      {/* Mode switch (Figma: Customer/Segmented control) */}
      <div className="mb-5 flex gap-1 rounded-full bg-np-fill p-1">
        {segment("login", "Sign in")}
        {segment("register", "Create account")}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {mode === "register" && (
          <>
            <div>
              <label className="label" htmlFor="name">
                Your name
              </label>
              <input id="name" name="name" className="input h-10" placeholder="Full name" required />
            </div>
            <div>
              <label className="label" htmlFor="clinicName">
                Clinic / brand name
              </label>
              <input
                id="clinicName"
                name="clinicName"
                className="input h-10"
                defaultValue="Master Mind Body Global"
              />
            </div>
          </>
        )}
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="input h-10"
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="input h-10"
            placeholder={mode === "login" ? "Enter your password" : "At least 6 characters"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <button type="submit" className="btn-primary h-11 w-full rounded-xl" disabled={loading}>
          {loading
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>
    </div>
  );
}
