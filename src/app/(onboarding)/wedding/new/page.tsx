import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Brand } from "@/components/shared/brand";
import { CreateWeddingForm } from "@/features/weddings/components/create-wedding-form";
import { getCurrentWorkspace } from "@/features/auth/session";

export const metadata: Metadata = { title: "Create your wedding workspace" };

export default async function NewWeddingPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (workspace.wedding) redirect("/dashboard");

  return (
    <main className="onboarding-page">
      <header className="onboarding-header"><Brand /></header>
      <div className="onboarding-content">
        <section aria-labelledby="onboarding-title" className="onboarding-card">
          <p className="eyebrow">Your shared space</p>
          <h1 className="editorial" id="onboarding-title">Start with your celebration.</h1>
          <p className="onboarding-description">Create a shared space for the details and people that make the day yours.</p>
          <CreateWeddingForm />
        </section>
      </div>
    </main>
  );
}
