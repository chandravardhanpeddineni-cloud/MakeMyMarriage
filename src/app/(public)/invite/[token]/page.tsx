import Link from "next/link";
import { Brand } from "@/components/shared/brand";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { AcceptInvitationButton } from "@/features/weddings/components/accept-invitation-button";
import { getCurrentWorkspace } from "@/features/auth/session";
import { getInvitationView } from "@/features/weddings/services/invitation-service";

type InvitationPageProps = { params: Promise<{ token: string }> };

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { token } = await params;
  const invitation = await getInvitationView(token);
  const workspace = await getCurrentWorkspace();
  const roleLabel = invitation?.role === "ADMIN" ? "Admin" : "Manager";

  return (
    <main className="invite-page">
      <header className="invite-header"><Brand /></header>
      <div className="invite-content">
        {!invitation ? (
          <InvitationState title="This invitation is unavailable" detail="Check that you are using the full invitation link, or ask the inviter to send a new one." />
        ) : invitation.status === "EXPIRED" ? (
          <InvitationState title="This invitation has expired" detail={`Ask ${invitation.inviterName} to send a new invitation.`} />
        ) : invitation.status === "REVOKED" ? (
          <InvitationState title="This invitation is no longer available" detail={`Ask ${invitation.inviterName} to send a new invitation.`} />
        ) : invitation.status === "ACCEPTED" ? (
          workspace?.membership && String(workspace.membership.weddingId) === invitation.weddingId ? (
            <InvitationState title="You already have access" detail={`You are already a member of ${invitation.weddingName}.`} action={<Link className="button button-primary" href="/dashboard">Go to workspace</Link>} />
          ) : (
            <InvitationState title="This invitation has already been accepted" detail="The invitation link can only be used once. Sign in with the invited email to open the wedding workspace." action={<Link className="button button-primary" href={`/login?invite=${encodeURIComponent(token)}`}>Log in</Link>} />
          )
        ) : workspace?.user.email.toLowerCase() !== invitation.email && workspace ? (
          <InvitationState title="This invitation was sent to a different email address" detail={`Sign in with ${invitation.email} to join this workspace.`} action={<LogoutButton redirectTo={`/login?invite=${encodeURIComponent(token)}`} />} />
        ) : workspace?.membership ? (
          String(workspace.membership.weddingId) === invitation.weddingId ? (
            <InvitationState title="You already have access" detail={`You are already a member of ${invitation.weddingName}.`} action={<Link className="button button-primary" href="/dashboard">Go to workspace</Link>} />
          ) : (
            <InvitationState title="Your account already belongs to a wedding workspace" detail="Each account can belong to one wedding workspace at a time." action={<Link className="button button-secondary" href="/dashboard">Go to your workspace</Link>} />
          )
        ) : workspace ? (
          <section className="invite-card">
            <p className="eyebrow">Wedding workspace invitation</p>
            <h1 className="editorial">Join {invitation.weddingName}</h1>
            <p className="invite-card-copy">Invited by {invitation.inviterName} as <span className="role-pill">{roleLabel}</span>.</p>
            <p className="invite-card-detail">You’re signed in as {workspace.user.email}.</p>
            <AcceptInvitationButton token={token} />
          </section>
        ) : (
          <section className="invite-card">
            <p className="eyebrow">Wedding workspace invitation</p>
            <h1 className="editorial">Join {invitation.weddingName}</h1>
            <p className="invite-card-copy">Invited by {invitation.inviterName} as <span className="role-pill">{roleLabel}</span>.</p>
            <p className="invite-card-detail">Sign in or create an account with <strong>{invitation.email}</strong> to join this wedding workspace.</p>
            <div className="invite-accept-actions">
              <Link className="button button-primary" href={`/signup?invite=${encodeURIComponent(token)}`}>Accept &amp; create account</Link>
              <Link className="button button-secondary" href={`/login?invite=${encodeURIComponent(token)}`}>Sign in to join</Link>
            </div>
            <p className="invite-expiry-note">This invitation expires {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(invitation.expiresAt))}.</p>
          </section>
        )}
      </div>
    </main>
  );
}

function InvitationState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return (
    <section className="invite-card invite-state-card">
      <p className="eyebrow">Wedding workspace invitation</p>
      <h1 className="editorial">{title}</h1>
      <p className="invite-card-detail">{detail}</p>
      {action && <div className="invite-accept-actions">{action}</div>}
    </section>
  );
}
