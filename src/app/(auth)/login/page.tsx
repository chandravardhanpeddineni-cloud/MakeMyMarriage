import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";
import { getInvitationView } from "@/features/weddings/services/invitation-service";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ invite?: string | string[] }> }) {
  const params = await searchParams;
  const inviteToken = typeof params.invite === "string" ? params.invite : undefined;
  const invitation = inviteToken ? await getInvitationView(inviteToken) : null;

  return (
    <div className="login-card-content">
      <div className="login-card-heading">
        <h1>Welcome back</h1>
        <p>Log in to your wedding workspace.</p>
      </div>
      <AuthForm inviteEmail={invitation?.status === "PENDING" ? invitation.email : undefined} inviteToken={inviteToken} mode="login" />
    </div>
  );
}
