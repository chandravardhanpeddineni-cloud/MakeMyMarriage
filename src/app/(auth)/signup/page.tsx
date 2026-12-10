import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <div>
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Start planning</p>
      <h1 className="editorial text-5xl">Create your account</h1>
      <p className="mt-4 text-sm leading-6 text-[var(--color-muted)]">A thoughtful space for your plans, people, and celebration.</p>
      <AuthForm mode="signup" />
    </div>
  );
}
