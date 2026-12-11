"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mail, UserRoundPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Member = { id: string; firstName: string; lastName: string; email: string; role: string; isCurrentUser: boolean; joinedAt: string };
type WorkspaceInvitation = { id: string; email: string; role: string; status: string; deliveryStatus: string; sentAt: string; expiresAt: string };

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

function roleLabel(role: string) {
  if (role === "OWNER") return "Owner";
  if (role === "ADMIN") return "Admin";
  return "Manager";
}

export function MembersWorkspace({ weddingName, members, invitations, canManage }: { weddingName: string; members: Member[]; invitations: WorkspaceInvitation[]; canManage: boolean }) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "MANAGER">("MANAGER");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [rowError, setRowError] = useState("");
  const [revokingId, setRevokingId] = useState("");
  const [removingMemberId, setRemovingMemberId] = useState("");
  const [memberRowError, setMemberRowError] = useState("");
  const [memberRowNotice, setMemberRowNotice] = useState("");
  const [roleChanges, setRoleChanges] = useState<Record<string, "ADMIN" | "MANAGER">>({});
  const [savingRoleMemberId, setSavingRoleMemberId] = useState("");
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!dialogOpen) return;
    emailInputRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDialogOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dialogOpen]);

  function openDialog() {
    setEmail("");
    setRole("MANAGER");
    setError("");
    setSuccess("");
    setDialogOpen(true);
  }

  async function sendInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/v1/weddings/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const result = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(result.error?.message ?? "We could not send this invitation.");
        return;
      }
      setSuccess(`Invitation sent to ${email.trim().toLowerCase()}.`);
      router.refresh();
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function revokeInvitation(invitationId: string) {
    if (!window.confirm("Revoke this invitation? The link will stop working.")) return;
    setRevokingId(invitationId);
    setRowError("");
    try {
      const response = await fetch(`/api/v1/weddings/invitations/${invitationId}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setRowError(result.error?.message ?? "We could not revoke this invitation.");
        return;
      }
      router.refresh();
    } catch {
      setRowError("We could not reach the server. Please try again.");
    } finally {
      setRevokingId("");
    }
  }

  async function removeMember(member: Member) {
    const memberName = [member.firstName, member.lastName].filter(Boolean).join(" ") || member.email;
    if (!window.confirm(`Remove ${memberName} from this wedding workspace? They will lose access immediately.`)) return;
    setRemovingMemberId(member.id);
    setMemberRowError("");
    try {
      const response = await fetch(`/api/v1/weddings/members/${member.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setMemberRowError(result.error?.message ?? "We could not remove this member.");
        return;
      }
      router.refresh();
    } catch {
      setMemberRowError("We could not reach the server. Please try again.");
    } finally {
      setRemovingMemberId("");
    }
  }

  async function updateMemberRole(member: Member) {
    const nextRole = roleChanges[member.id];
    if (!nextRole || nextRole === member.role) return;
    const memberName = [member.firstName, member.lastName].filter(Boolean).join(" ") || member.email;
    if (!window.confirm(`Change ${memberName} from ${roleLabel(member.role)} to ${roleLabel(nextRole)}?`)) return;
    setSavingRoleMemberId(member.id);
    setMemberRowError("");
    setMemberRowNotice("");
    try {
      const response = await fetch(`/api/v1/weddings/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const result = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setMemberRowError(result.error?.message ?? "We could not update this member’s role.");
        return;
      }
      setRoleChanges((changes) => {
        const next = { ...changes };
        delete next[member.id];
        return next;
      });
      setMemberRowNotice(`${memberName} is now a ${roleLabel(nextRole)}.`);
      router.refresh();
    } catch {
      setMemberRowError("We could not reach the server. Please try again.");
    } finally {
      setSavingRoleMemberId("");
    }
  }

  return (
    <section className="members-page">
      <div className="members-page-heading">
        <div>
          <p className="eyebrow">Workspace access</p>
          <h1 className="editorial">Workspace members</h1>
          <p>Manage who can share plans and help with {weddingName}.</p>
        </div>
        {canManage && <Button onClick={openDialog}><UserRoundPlus aria-hidden="true" size={17} /> Invite someone</Button>}
      </div>

      <section aria-labelledby="members-heading" className="members-section">
        <div className="members-section-heading"><div><h2 id="members-heading">Members</h2><p>People who currently have access to this workspace.</p></div></div>
        {members.length ? (
          <div className="members-table-wrap">
            <table className="members-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th>{canManage && <th scope="col">Action</th>}</tr></thead>
              <tbody>{members.map((member) => (
                <tr key={member.id}>
                  <td data-label="Name"><span className="member-avatar">{member.firstName.slice(0, 1).toUpperCase()}</span><span>{member.firstName} {member.lastName}</span></td>
                  <td data-label="Email">{member.email}</td>
                  <td data-label="Role">
                    {canManage && member.role !== "OWNER" && !member.isCurrentUser ? (
                      <div className="member-role-editor">
                        <select aria-label={`Role for ${member.firstName} ${member.lastName}`.trim()} className="member-role-select" onChange={(event) => setRoleChanges((changes) => ({ ...changes, [member.id]: event.target.value as "ADMIN" | "MANAGER" }))} value={roleChanges[member.id] ?? member.role}>
                          <option value="ADMIN">Admin</option>
                          <option value="MANAGER">Manager</option>
                        </select>
                        {roleChanges[member.id] && roleChanges[member.id] !== member.role && <Button className="save-member-role-button" disabled={savingRoleMemberId === member.id} onClick={() => void updateMemberRole(member)} variant="secondary">{savingRoleMemberId === member.id ? "Saving…" : "Save role"}</Button>}
                      </div>
                    ) : <span className={`member-role-pill ${member.role === "ADMIN" ? "is-admin" : ""}`}>{roleLabel(member.role)}</span>}
                  </td>
                  <td data-label="Status"><span className="member-status-pill is-joined">Joined</span></td>
                  {canManage && <td data-label="Action">{member.role === "OWNER" ? <span className="invitation-no-action">Workspace owner</span> : member.isCurrentUser ? <span className="invitation-no-action">Your account</span> : <Button className="revoke-invitation-button" disabled={removingMemberId === member.id} onClick={() => void removeMember(member)} variant="secondary">{removingMemberId === member.id ? "Removing…" : "Remove member"}</Button>}</td>}
                </tr>
              ))}</tbody>
            </table>
            {memberRowError && <p className="auth-form-error members-row-error" role="alert">{memberRowError}</p>}
            {memberRowNotice && <p className="members-row-notice" role="status">{memberRowNotice}</p>}
          </div>
        ) : <div className="members-empty-state"><UserRoundPlus aria-hidden="true" size={22} /><p>No members yet. Invite family or close friends to join this workspace.</p></div>}
      </section>

      <section aria-labelledby="invitations-heading" className="members-section">
        <div className="members-section-heading"><div><h2 id="invitations-heading">Pending invitations</h2><p>Invitations are valid for seven days.</p></div></div>
        {invitations.length ? (
          <div className="members-table-wrap">
            <table className="members-table invitations-table">
              <thead><tr><th scope="col">Email</th><th scope="col">Selected role</th><th scope="col">Sent date</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
              <tbody>{invitations.map((invitation) => (
                <tr key={invitation.id}>
                  <td data-label="Email">{invitation.email}</td>
                  <td data-label="Selected role"><span className="member-role-pill">{roleLabel(invitation.role)}</span></td>
                  <td data-label="Sent date">{formatDate(invitation.sentAt)}</td>
                  <td data-label="Status"><span className={`member-status-pill ${invitation.status === "EXPIRED" ? "is-expired" : "is-pending"}`}>{invitation.status === "EXPIRED" ? "Expired" : "Pending"}</span></td>
                  <td data-label="Action">{canManage && invitation.status === "PENDING" ? <Button className="revoke-invitation-button" disabled={revokingId === invitation.id} onClick={() => void revokeInvitation(invitation.id)} variant="secondary">{revokingId === invitation.id ? "Revoking…" : "Revoke invitation"}</Button> : <span className="invitation-no-action">—</span>}</td>
                </tr>
              ))}</tbody>
            </table>
            {rowError && <p className="auth-form-error members-row-error" role="alert">{rowError}</p>}
          </div>
        ) : (
          <div className="members-empty-state"><Mail aria-hidden="true" size={22} /><p>No pending invitations.</p></div>
        )}
      </section>

      {dialogOpen && (
        <div className="invite-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
          <section aria-labelledby="invite-modal-title" aria-modal="true" className="invite-modal" role="dialog">
            <button aria-label="Close invitation dialog" className="invite-modal-close" onClick={() => setDialogOpen(false)} type="button"><X aria-hidden="true" size={22} /></button>
            {success ? (
              <div className="invite-modal-success"><p className="eyebrow">Invitation sent</p><h2 className="editorial" id="invite-modal-title">You’ve invited them in.</h2><p role="status">{success}</p><Button onClick={() => setDialogOpen(false)} variant="secondary">Done</Button></div>
            ) : (
              <>
                <p className="eyebrow">Workspace access</p>
                <h2 className="editorial" id="invite-modal-title">Invite someone</h2>
                <p className="invite-modal-description">The recipient will receive an email invitation to join this wedding workspace.</p>
                <form className="invite-modal-form" onSubmit={(event) => void sendInvitation(event)}>
                  <label htmlFor="invite-email">Email address<input autoComplete="email" id="invite-email" onChange={(event) => setEmail(event.target.value)} placeholder="e.g., meera.sharma@example.com" ref={emailInputRef} required type="email" value={email} /></label>
                  <fieldset><legend>Choose a role</legend>
                    <label className={`invite-role-option ${role === "ADMIN" ? "selected" : ""}`}><input checked={role === "ADMIN"} name="role" onChange={() => setRole("ADMIN")} type="radio" /><span><strong>Admin</strong><small>Full control over workspace details and invitations.</small></span></label>
                    <label className={`invite-role-option ${role === "MANAGER" ? "selected" : ""}`}><input checked={role === "MANAGER"} name="role" onChange={() => setRole("MANAGER")} type="radio" /><span><strong>Manager</strong><small>Collaborates on events, tasks, guests, and shared plans.</small></span></label>
                  </fieldset>
                  {error && <p className="auth-form-error" role="alert">{error}</p>}
                  <div className="invite-modal-actions"><Button onClick={() => setDialogOpen(false)} variant="secondary">Cancel</Button><Button disabled={pending} type="submit">{pending ? "Sending invitation…" : error.includes("could not send") ? "Try again" : "Send invitation"}</Button></div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
