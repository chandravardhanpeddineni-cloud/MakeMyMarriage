"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

type WeddingFormValues = {
  name: string;
  weddingDate?: string;
  location?: string;
};

export function CreateWeddingForm({ mode = "create", initialValues }: { mode?: "create" | "edit"; initialValues?: WeddingFormValues }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNameError("");
    const form = event.currentTarget;
    const nameField = form.elements.namedItem("name");
    if (!(nameField instanceof HTMLInputElement)) return;

    const trimmedName = nameField.value.trim();
    if (trimmedName.length < 2) {
      setNameError("Enter at least two characters after trimming spaces.");
      nameField.focus();
      return;
    }

    nameField.value = trimmedName;
    setPending(true);
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/v1/weddings", {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { data?: { redirectTo?: string }; error?: { message?: string } };
      if (!response.ok) {
        setError(result.error?.message ?? (mode === "edit" ? "We could not update your workspace." : "We could not create your workspace."));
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
        Couple or workspace name <span aria-hidden="true" className="text-[var(--color-bronze)]">*</span>
        <input aria-describedby={nameError ? "wedding-name-error" : undefined} aria-invalid={Boolean(nameError)} className="auth-input" defaultValue={initialValues?.name} id="name" maxLength={120} name="name" onChange={() => setNameError("")} placeholder="e.g., Aditi & Rahul" required minLength={2} />
      </label>
      {nameError && <p className="auth-form-error" id="wedding-name-error" role="alert">{nameError}</p>}
      <label className="grid gap-2 text-sm font-medium" htmlFor="weddingDate">
        <span className="flex items-center justify-between gap-3">Wedding date <span className="font-normal text-[var(--color-muted)]">Optional</span></span>
        <input className="auth-input" defaultValue={initialValues?.weddingDate} id="weddingDate" name="weddingDate" type="date" />
      </label>
      <label className="grid gap-2 text-sm font-medium" htmlFor="location">
        <span className="flex items-center justify-between gap-3">Location <span className="font-normal text-[var(--color-muted)]">Optional</span></span>
        <input className="auth-input" defaultValue={initialValues?.location} id="location" maxLength={160} name="location" placeholder="e.g., Udaipur, Rajasthan" />
      </label>
      {mode === "create" && <p className="text-sm leading-6 text-[var(--color-ink-soft)]">Optional details can be added or updated anytime later.</p>}
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <Button className="w-full wedding-form-submit" disabled={pending} type="submit">
        {pending ? (mode === "edit" ? "Saving details…" : "Creating workspace…") : mode === "edit" ? "Save details" : "Create workspace"}
      </Button>
    </form>
  );
}
