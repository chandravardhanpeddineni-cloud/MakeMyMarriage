"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

type AuthMode = "signup" | "login";
type ApiErrorBody = { error?: { message?: string; details?: { field: string; message: string }[] } };

export function AuthForm({ mode, inviteToken, inviteEmail }: { mode: AuthMode; inviteToken?: string; inviteEmail?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordResetNotice, setPasswordResetNotice] = useState(false);
  const isSignup = mode === "signup";
  const alternateAuthHref = inviteToken
    ? `${isSignup ? "/login" : "/signup"}?invite=${encodeURIComponent(inviteToken)}`
    : isSignup ? "/login" : "/signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = Object.fromEntries(formData.entries());
    if (!isSignup) payload.rememberMe = formData.get("rememberMe") === "on";

    try {
      const response = await fetch(`/api/v1/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { data?: { redirectTo?: string } } & ApiErrorBody;
      if (!response.ok) {
        const detailMap = Object.fromEntries((result.error?.details ?? []).map((item) => [item.field, item.message]));
        setFieldErrors(detailMap);
        setError(result.error?.message ?? "We could not complete that request.");
        return;
      }
      router.replace(inviteToken ? `/invite/${encodeURIComponent(inviteToken)}` : result.data?.redirectTo ?? (isSignup ? "/wedding/new" : "/dashboard"));
      router.refresh();
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mt-8 grid gap-5" onSubmit={handleSubmit} noValidate>
      {isSignup && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium" htmlFor="firstName">
            First name
            <input autoComplete="given-name" className="auth-input" id="firstName" name="firstName" required />
            {fieldErrors.firstName && <span className="auth-field-error">{fieldErrors.firstName}</span>}
          </label>
          <label className="grid gap-2 text-sm font-medium" htmlFor="lastName">
            Last name <span className="font-normal text-[var(--color-muted)]">(optional)</span>
            <input autoComplete="family-name" className="auth-input" id="lastName" name="lastName" />
            {fieldErrors.lastName && <span className="auth-field-error">{fieldErrors.lastName}</span>}
          </label>
        </div>
      )}

      <label className="grid gap-2 text-sm font-medium" htmlFor="email">
        Email address
        <input autoComplete="email" className="auth-input" defaultValue={inviteEmail} id="email" name="email" placeholder="Enter your email address" readOnly={Boolean(inviteEmail)} type="email" required />
        {fieldErrors.email && <span className="auth-field-error">{fieldErrors.email}</span>}
      </label>

      <label className="grid gap-2 text-sm font-medium" htmlFor="password">
        <span className="auth-password-label-row">
          <span>Password</span>
          {!isSignup && <button className="auth-forgot-link" onClick={() => setPasswordResetNotice(true)} type="button">Forgot password?</button>}
        </span>
        <div className="auth-password-control">
          <input
            autoComplete={isSignup ? "new-password" : "current-password"}
            className="auth-input"
            id="password"
            minLength={isSignup ? 8 : undefined}
            name="password"
            placeholder={isSignup ? "Create a password" : "Enter your password"}
            type={showPassword ? "text" : "password"}
            required
          />
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="auth-password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}
          </button>
        </div>
        {isSignup && <span className="text-xs font-normal text-[var(--color-muted)]">At least 8 characters.</span>}
        {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password}</span>}
      </label>

      {!isSignup && (
        <div className="login-options-row">
          <label className="auth-remember" htmlFor="rememberMe">
            <input id="rememberMe" name="rememberMe" type="checkbox" />
            <span>Remember me</span>
          </label>
        </div>
      )}

      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <Button className={isSignup ? "w-full" : "auth-submit w-full"} disabled={pending} type="submit">{pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}</Button>
      {isSignup && <p className="text-center text-xs leading-5 text-[var(--color-muted)]">{inviteToken ? "Create your account to continue with this wedding invitation." : "Your details are used to create and secure your planning workspace."}</p>}
      {!isSignup && passwordResetNotice && <p className="auth-reset-notice" role="status">Password reset isn’t available yet.</p>}
      <p className="text-center text-sm text-[var(--color-muted)]">
        {!isSignup && <span aria-hidden="true" className="login-signup-divider" />}
        {isSignup ? "Already have an account? " : "Don't have an account? "}
        <Link className="font-medium text-[var(--color-charcoal)] underline underline-offset-4" href={alternateAuthHref}>
          {isSignup ? "Log in" : "Sign up"}
        </Link>
      </p>
    </form>
  );
}
