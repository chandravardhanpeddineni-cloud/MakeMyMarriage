"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AcceptInvitationButton({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function accept() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/invites/${encodeURIComponent(token)}/accept`, { method: "POST" });
      const result = (await response.json()) as { data?: { redirectTo?: string }; error?: { message?: string } };
      if (!response.ok) {
        setError(result.error?.message ?? "We could not accept this invitation.");
        return;
      }
      router.replace(result.data?.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="invite-accept-actions">
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <Button className="w-full" disabled={pending} onClick={accept} type="button">{pending ? "Joining workspace…" : "Accept invitation"}</Button>
    </div>
  );
}
