import { z } from "zod";

const optionalEnvironmentValue = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalHttpUrlEnvironmentValue = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.url().refine((value) => /^https?:\/\//i.test(value), "Must use http:// or https://.").optional(),
);

export const serverEnvSchema = z.object({
  MONGODB_URI: optionalEnvironmentValue,
  JWT_SECRET: optionalEnvironmentValue,
  RESEND_API_KEY: optionalEnvironmentValue,
  RESEND_FROM_EMAIL: optionalEnvironmentValue,
  NEXT_PUBLIC_APP_URL: optionalHttpUrlEnvironmentValue,
  GOOGLE_PLACES_API_KEY: optionalEnvironmentValue,
  CLOUDINARY_CLOUD_NAME: optionalEnvironmentValue,
  CLOUDINARY_API_KEY: optionalEnvironmentValue,
  CLOUDINARY_API_SECRET: optionalEnvironmentValue,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function readServerEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  return serverEnvSchema.parse(source);
}
