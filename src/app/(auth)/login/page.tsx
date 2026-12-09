import Link from "next/link";

export default function LoginPage() {
  return (
    <div>
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Welcome back</p>
      <h1 className="editorial text-5xl">Log in</h1>
      <p className="mt-4 text-sm leading-6 text-[var(--color-muted)]">The sign-in form will be connected when authentication is implemented.</p>
      <div className="surface-card mt-8 p-5 text-sm text-[var(--color-muted)]">Authentication is not active in this scaffold.</div>
      <p className="mt-6 text-sm text-[var(--color-muted)]">New to Make My Marriage? <Link className="text-[var(--color-charcoal)] underline underline-offset-4" href="/signup">Create an account</Link></p>
    </div>
  );
}
