import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateWeddingForm } from "@/features/weddings/components/create-wedding-form";
import { getCurrentWorkspace } from "@/features/auth/session";

export const metadata: Metadata = { title: "Create your wedding workspace" };

export default async function NewWeddingPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (workspace.wedding) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Your shared space</p>
      <h1 className="editorial text-5xl">Start with your celebration.</h1>
      <p className="mt-5 max-w-xl leading-7 text-[var(--color-muted)]">
        Give your wedding workspace a name. You can invite family to plan together after your space is ready.
      </p>
      <CreateWeddingForm />
    </main>
  );
}
