import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { readServerEnv } from "@/lib/env/server";
import { User } from "@/features/auth/models/user";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingMember } from "@/features/weddings/models/wedding-member";

export const SESSION_COOKIE_NAME = "mmm_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 7;

function getSigningKey() {
  const secret = readServerEnv().JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export function validateSessionConfiguration() {
  getSigningKey();
}

export async function createSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_LIFETIME_SECONDS}s`)
    .sign(getSigningKey());
}

export async function setSessionCookie(userId: string, options: { rememberMe?: boolean } = {}) {
  const token = await createSessionToken(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(options.rememberMe === false ? {} : { maxAge: SESSION_LIFETIME_SECONDS }),
  });
}

export async function getSessionUserId(): Promise<string | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSigningKey(), { algorithms: ["HS256"] });
    if (!payload.sub || !Types.ObjectId.isValid(payload.sub)) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;
  await connectToDatabase();
  return User.findById(userId).select("firstName lastName email").lean();
}

export async function getCurrentWorkspace() {
  const user = await getCurrentUser();
  if (!user) return null;
  const membership = await WeddingMember.findOne({ userId: user._id }).lean();
  if (!membership) return { user, membership: null, wedding: null };
  const wedding = await Wedding.findById(membership.weddingId).lean();
  return { user, membership, wedding };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_LIFETIME_SECONDS,
  };
}
