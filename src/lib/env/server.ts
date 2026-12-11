import { z } from "zod";

const optionalEnvironmentValue = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

export const serverEnvSchema = z.object({
  MONGODB_URI: optionalEnvironmentValue,
  JWT_SECRET: optionalEnvironmentValue,
  RESEND_API_KEY: optionalEnvironmentValue,
  RESEND_FROM_EMAIL: optionalEnvironmentValue,
  GOOGLE_PLACES_API_KEY: optionalEnvironmentValue,
  R2_ACCOUNT_ID: optionalEnvironmentValue,
  R2_ACCESS_KEY_ID: optionalEnvironmentValue,
  R2_SECRET_ACCESS_KEY: optionalEnvironmentValue,
  R2_BUCKET_NAME: optionalEnvironmentValue,
  R2_DELIVERY_BASE_URL: optionalEnvironmentValue,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function readServerEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  return serverEnvSchema.parse(source);
}
