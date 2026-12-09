import Link from "next/link";

export default function SignupPage() {
  return (
    <div>
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Start planning</p>
      <h1 className="editorial text-5xl">Create your account</h1>
      <p className="mt-4 text-sm leading-6 text-[var(--color-muted)]">Account creation will be connected when authentication is implemented.</p>
      <div className="surface-card mt-8 p-5 text-sm text-[var(--color-muted)]">Registration is not active in this scaffold.</div>
      <p className="mt-6 text-sm text-[var(--color-muted)]">Already have an account? <Link className="text-[var(--color-charcoal)] underline underline-offset-4" href="/login">Log in</Link></p>
    </div>
  );
}
