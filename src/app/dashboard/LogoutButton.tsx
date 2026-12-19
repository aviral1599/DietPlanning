"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

/** Round grey icon button in the top bar (Figma: Nutritionist/Icon button, Subtle). */
export default function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }
  return (
    <button
      onClick={logout}
      aria-label="Sign out"
      title="Sign out"
      className="flex size-8 items-center justify-center rounded-full bg-np-fill text-np-fg transition hover:bg-np-neutral"
    >
      <LogOut className="size-4" strokeWidth={1.67} />
    </button>
  );
}
