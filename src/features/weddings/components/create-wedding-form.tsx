"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function CreateWeddingForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/v1/weddings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { data?: { redirectTo?: string }; error?: { message?: string } };
      if (!response.ok) {
        setError(result.error?.message ?? "We could not create your workspace.");
        return;
      }
      router.replace(result.data?.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
      <label className="grid gap-2 text-sm font-medium" htmlFor="name">
        Couple or workspace name
        <input className="auth-input" id="name" maxLength={120} name="name" placeholder="Aditi & Rahul" required minLength={2} />
      </label>
      <label className="grid gap-2 text-sm font-medium" htmlFor="weddingDate">
        Wedding date <span className="font-normal text-[var(--color-muted)]">(optional)</span>
        <input className="auth-input" id="weddingDate" name="weddingDate" type="date" />
      </label>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <Button disabled={pending} type="submit">{pending ? "Creating workspace…" : "Create workspace"}</Button>
    </form>
  );
}
