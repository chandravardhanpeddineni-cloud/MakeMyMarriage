import { createHash, randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/features/auth/models/user";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingInvite } from "@/features/weddings/models/wedding-invite";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { EmailDeliveryError, EmailNotConfiguredError, sendWorkspaceInvitationEmail } from "@/features/email/services/email-service";

const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
type InvitationRole = "ADMIN" | "MANAGER";

export class InvitationPermissionError extends Error {}
export class InvitationNotFoundError extends Error {}
export class WorkspaceMemberNotFoundError extends Error {}
export class WorkspaceOwnerRemovalError extends Error {}
export class SelfRemovalError extends Error {}
export class WorkspaceOwnerRoleChangeError extends Error {}
export class SelfRoleChangeError extends Error {}
export class InvitationExpiredError extends Error {}
export class InvitationRevokedError extends Error {}
export class InvitationAlreadyAcceptedError extends Error {}
export class InvitationEmailMismatchError extends Error {}
export class AccountAlreadyHasWorkspaceError extends Error {}
export class InviteeAlreadyMemberError extends Error {}
export class PendingInvitationExistsError extends Error {}

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function getInvitation(token: string) {
  await connectToDatabase();
  return WeddingInvite.findOne({ tokenHash: tokenDigest(token) }).select("+tokenHash");
}

async function requireWorkspaceAdmin(userId: string) {
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || !["OWNER", "ADMIN"].includes(member.role)) throw new InvitationPermissionError();
  return member;
}

export async function listWorkspaceMembers(userId: string) {
  await connectToDatabase();
  const membership = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!membership) throw new InvitationPermissionError();

  const members = await WeddingMember.find({ weddingId: membership.weddingId }).sort({ joinedAt: 1 }).lean();
  const users = await User.find({ _id: { $in: members.map((member) => member.userId) } }).select("firstName lastName email").lean();
  const usersById = new Map(users.map((user) => [String(user._id), user]));

  return members.map((member) => {
    const user = usersById.get(String(member.userId));
    return {
      id: String(member._id),
      firstName: user?.firstName ?? "Workspace member",
      lastName: user?.lastName ?? "",
      email: user?.email ?? "",
      role: member.role,
      isCurrentUser: String(member.userId) === userId,
      joinedAt: member.joinedAt.toISOString(),
    };
  });
}

export async function listWorkspaceInvitations(userId: string) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member) throw new InvitationPermissionError();

  const now = new Date();
  await WeddingInvite.updateMany({ weddingId: member.weddingId, status: "PENDING", expiresAt: { $lte: now } }, { $set: { status: "EXPIRED" } });
  const invitations = await WeddingInvite.find({ weddingId: member.weddingId, status: { $in: ["PENDING", "EXPIRED"] } }).sort({ createdAt: -1 }).lean();
  return invitations.map((invite) => ({
    id: String(invite._id),
    email: invite.email,
    role: invite.role,
    status: invite.status,
    deliveryStatus: invite.deliveryStatus,
    sentAt: invite.createdAt.toISOString(),
    expiresAt: invite.expiresAt.toISOString(),
  }));
}

export async function createWorkspaceInvitation(userId: string, input: { email: string; role: InvitationRole; origin: string }) {
  await connectToDatabase();
  const membership = await requireWorkspaceAdmin(userId);
  const normalizedEmail = input.email.trim().toLowerCase();

  const [wedding, inviter, existingUser] = await Promise.all([
    Wedding.findById(membership.weddingId).select("name").lean(),
    User.findById(userId).select("firstName lastName").lean(),
    User.findOne({ email: normalizedEmail }).select("_id").lean(),
  ]);
  if (!wedding || !inviter) throw new InvitationNotFoundError();
  if (existingUser) {
    const existingMembership = await WeddingMember.findOne({ userId: existingUser._id }).lean();
    if (existingMembership?.weddingId.equals(membership.weddingId)) throw new InviteeAlreadyMemberError();
    if (existingMembership) throw new AccountAlreadyHasWorkspaceError();
  }

  const now = new Date();
  await WeddingInvite.updateMany({ weddingId: membership.weddingId, email: normalizedEmail, status: "PENDING", expiresAt: { $lte: now } }, { $set: { status: "EXPIRED" } });
  if (await WeddingInvite.exists({ weddingId: membership.weddingId, email: normalizedEmail, status: "PENDING" })) {
    throw new PendingInvitationExistsError();
  }

  const rawToken = randomBytes(32).toString("base64url");
  let invitation;
  try {
    invitation = await WeddingInvite.create({
      weddingId: membership.weddingId,
      invitedByUserId: new Types.ObjectId(userId),
      email: normalizedEmail,
      role: input.role,
      tokenHash: tokenDigest(rawToken),
      expiresAt: new Date(Date.now() + INVITATION_LIFETIME_MS),
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new PendingInvitationExistsError();
    }
    throw error;
  }
  const inviterName = [inviter.firstName, inviter.lastName].filter(Boolean).join(" ");

  let emailId: string;
  try {
    emailId = await sendWorkspaceInvitationEmail({
      to: normalizedEmail,
      weddingName: wedding.name,
      inviterName,
      role: input.role,
      invitationUrl: `${input.origin}/invite/${rawToken}`,
    });
  } catch (error) {
    invitation.status = "REVOKED";
    invitation.deliveryStatus = "FAILED";
    try {
      await invitation.save();
    } catch (persistError) {
      console.error("[invitations] Could not persist failed delivery status", {
        invitationId: String(invitation._id),
        errorName: persistError instanceof Error ? persistError.name : "UnknownError",
      });
    }
    console.error("[invitations] Email delivery failed", {
      invitationId: String(invitation._id),
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    if (error instanceof EmailNotConfiguredError) throw error;
    if (error instanceof EmailDeliveryError) throw error;
    throw new EmailDeliveryError();
  }

  invitation.deliveryStatus = "SENT";
  invitation.emailId = emailId;
  try {
    await invitation.save();
  } catch (error) {
    // Resend accepted the message. Keep the usable invitation pending and return success
    // instead of telling the admin to retry and potentially sending a duplicate email.
    console.error("[invitations] Email sent but delivery status could not be persisted", {
      invitationId: String(invitation._id),
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
  }

  return { id: String(invitation._id), email: normalizedEmail, expiresAt: invitation.expiresAt.toISOString() };
}

export async function revokeWorkspaceInvitation(userId: string, invitationId: string) {
  await connectToDatabase();
  const member = await requireWorkspaceAdmin(userId);
  if (!Types.ObjectId.isValid(invitationId)) throw new InvitationNotFoundError();
  const invitation = await WeddingInvite.findOne({ _id: invitationId, weddingId: member.weddingId });
  if (!invitation) throw new InvitationNotFoundError();
  if (invitation.status === "EXPIRED") throw new InvitationExpiredError();
  if (invitation.status === "ACCEPTED") throw new InvitationAlreadyAcceptedError();
  if (invitation.status === "REVOKED") return;
  invitation.status = "REVOKED";
  await invitation.save();
}

export async function removeWorkspaceMember(userId: string, memberId: string) {
  await connectToDatabase();
  const actor = await requireWorkspaceAdmin(userId);
  if (!Types.ObjectId.isValid(memberId)) throw new WorkspaceMemberNotFoundError();

  const target = await WeddingMember.findOne({ _id: memberId, weddingId: actor.weddingId });
  if (!target) throw new WorkspaceMemberNotFoundError();
  if (target.role === "OWNER") throw new WorkspaceOwnerRemovalError();
  if (target.userId.equals(actor.userId)) throw new SelfRemovalError();

  await WeddingMember.deleteOne({ _id: target._id, weddingId: actor.weddingId });
}

export async function changeWorkspaceMemberRole(userId: string, memberId: string, role: "ADMIN" | "MANAGER") {
  await connectToDatabase();
  const actor = await requireWorkspaceAdmin(userId);
  if (!Types.ObjectId.isValid(memberId)) throw new WorkspaceMemberNotFoundError();

  const target = await WeddingMember.findOne({ _id: memberId, weddingId: actor.weddingId });
  if (!target) throw new WorkspaceMemberNotFoundError();
  if (target.role === "OWNER") throw new WorkspaceOwnerRoleChangeError();
  if (target.userId.equals(actor.userId)) throw new SelfRoleChangeError();

  target.role = role;
  await target.save();
}

export async function getInvitationView(token: string) {
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(token)) return null;
  const invitation = await getInvitation(token);
  if (!invitation) return null;
  if (invitation.status === "PENDING" && invitation.expiresAt <= new Date()) {
    invitation.status = "EXPIRED";
    await invitation.save();
  }
  const [wedding, inviter] = await Promise.all([
    Wedding.findById(invitation.weddingId).select("name").lean(),
    User.findById(invitation.invitedByUserId).select("firstName lastName").lean(),
  ]);
  return {
    status: invitation.status,
    weddingId: String(invitation.weddingId),
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt.toISOString(),
    weddingName: wedding?.name ?? "Wedding workspace",
    inviterName: [inviter?.firstName, inviter?.lastName].filter(Boolean).join(" ") || "A workspace member",
  };
}

export async function acceptWorkspaceInvitation(userId: string, token: string) {
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(token)) throw new InvitationNotFoundError();
  await connectToDatabase();
  const invitation = await getInvitation(token);
  if (!invitation) throw new InvitationNotFoundError();
  if (invitation.status === "EXPIRED" || invitation.expiresAt <= new Date()) {
    if (invitation.status === "PENDING") {
      invitation.status = "EXPIRED";
      await invitation.save();
    }
    throw new InvitationExpiredError();
  }
  if (invitation.status === "REVOKED") throw new InvitationRevokedError();
  if (invitation.status === "ACCEPTED") throw new InvitationAlreadyAcceptedError();

  const user = await User.findById(userId).select("email").lean();
  if (!user) throw new InvitationEmailMismatchError();
  if (user.email.toLowerCase() !== invitation.email) throw new InvitationEmailMismatchError();

  const currentMembership = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (currentMembership) {
    if (currentMembership.weddingId.equals(invitation.weddingId)) throw new InvitationAlreadyAcceptedError();
    throw new AccountAlreadyHasWorkspaceError();
  }

  const session = await WeddingInvite.startSession();
  try {
    await session.withTransaction(async () => {
      const currentInvite = await WeddingInvite.findOne({ _id: invitation._id, status: "PENDING", expiresAt: { $gt: new Date() } }).session(session);
      if (!currentInvite) throw new InvitationExpiredError();
      await new WeddingMember({ weddingId: currentInvite.weddingId, userId: new Types.ObjectId(userId), role: currentInvite.role }).save({ session });
      currentInvite.status = "ACCEPTED";
      currentInvite.acceptedByUserId = new Types.ObjectId(userId);
      currentInvite.acceptedAt = new Date();
      await currentInvite.save({ session });
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new AccountAlreadyHasWorkspaceError();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
