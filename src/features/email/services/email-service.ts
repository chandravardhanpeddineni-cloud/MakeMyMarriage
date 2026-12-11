import { readServerEnv } from "@/lib/env/server";

export class EmailNotConfiguredError extends Error {}
export class EmailDeliveryError extends Error {}

type InvitationEmail = { to: string; weddingName: string; inviterName: string; role: "ADMIN" | "MANAGER"; invitationUrl: string };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export async function sendWorkspaceInvitationEmail(input: InvitationEmail) {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL } = readServerEnv();
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) throw new EmailNotConfiguredError();

  const safeWedding = escapeHtml(input.weddingName);
  const safeInviter = escapeHtml(input.inviterName);
  const roleLabel = input.role === "ADMIN" ? "Admin" : "Manager";
  const safeUrl = escapeHtml(input.invitationUrl);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: RESEND_FROM_EMAIL,
      to: [input.to],
      subject: `${input.inviterName} invited you to join ${input.weddingName}`,
      text: `${input.inviterName} invited you to join ${input.weddingName} as a ${roleLabel}. Accept your invitation: ${input.invitationUrl}\n\nThis link expires in 7 days.`,
      html: `<div style="margin:0;background:#f7f5f0;padding:40px 16px;color:#202522;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;padding:40px;background:#fff;border:1px solid #d8d3c9;border-radius:8px"><p style="color:#a58b70;letter-spacing:.12em;text-transform:uppercase;font-size:12px">Wedding workspace invitation</p><h1 style="font-family:Georgia,serif;font-weight:400;font-size:34px">Join ${safeWedding}</h1><p style="font-size:16px;line-height:1.6">${safeInviter} invited you to join as a <strong>${roleLabel}</strong>.</p><p style="margin:32px 0"><a href="${safeUrl}" style="display:inline-block;background:#202522;color:#fff;text-decoration:none;padding:14px 22px;border-radius:4px">Accept invitation</a></p><p style="color:#62665f;font-size:13px;line-height:1.5">This invitation link expires in 7 days. If you were not expecting it, you can ignore this email.</p></div></div>`,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) throw new EmailDeliveryError();
  const result = (await response.json()) as { id?: string };
  if (!result.id) throw new EmailDeliveryError();
  return result.id;
}
