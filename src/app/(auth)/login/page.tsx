import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="login-card-content">
      <div className="login-card-heading">
        <h1>Welcome back</h1>
        <p>Log in to your wedding workspace.</p>
      </div>
      <AuthForm mode="login" />
    </div>
  );
}
