"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LogoutButton({ redirectTo = "/login", className }: { redirectTo?: string; className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      router.replace(redirectTo);
      router.refresh();
    } catch {
      // Keep the user on the current page if the logout request cannot reach the server.
    } finally {
      setPending(false);
    }
  }

  return <Button className={className} disabled={pending} onClick={logout} variant="secondary">{pending ? "Signing out…" : "Log out"}</Button>;
}
