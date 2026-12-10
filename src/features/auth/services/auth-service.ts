import argon2 from "argon2";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/features/auth/models/user";
import type { LoginInput, SignupInput } from "@/features/auth/schemas";
import { WeddingMember } from "@/features/weddings/models/wedding-member";

export class AccountAlreadyExistsError extends Error {}

export async function registerAccount(input: SignupInput) {
  await connectToDatabase();
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  try {
    const user = await User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
    });
    return user.id as string;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new AccountAlreadyExistsError();
    throw error;
  }
}

export async function authenticateAccount(input: LoginInput) {
  await connectToDatabase();
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user || !(await argon2.verify(user.passwordHash, input.password))) return null;
  const hasWorkspace = Boolean(await WeddingMember.exists({ userId: user._id }));
  return { userId: user.id as string, hasWorkspace };
}

export function isDuplicateKeyError(error: unknown): error is { code: number } {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}
