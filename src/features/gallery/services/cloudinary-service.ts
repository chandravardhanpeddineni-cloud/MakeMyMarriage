import { createHash, randomUUID } from "node:crypto";
import { readServerEnv } from "@/lib/env/server";

// Keep this aligned with Cloudinary Free's provider-enforced 10 MB maximum image size.
// Direct uploads rely on that provider cap because Cloudinary signatures do not bind file bytes.
// If the Cloudinary plan limit is raised, move uploads behind a server-side byte-limiting proxy first.
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const allowedFormats = "jpg,png,webp";

export class CloudinaryConfigurationError extends Error {
  constructor() { super(); this.name = "CloudinaryConfigurationError"; }
}
export class CloudinaryRequestError extends Error {
  constructor(readonly status?: number) { super(); this.name = "CloudinaryRequestError"; }
}

function config() {
  const env = readServerEnv();
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new CloudinaryConfigurationError();
  }
  return { cloudName: env.CLOUDINARY_CLOUD_NAME, apiKey: env.CLOUDINARY_API_KEY, apiSecret: env.CLOUDINARY_API_SECRET };
}

function signUploadParameters(parameters: Record<string, string>, secret: string) {
  const toSign = Object.entries(parameters).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("&");
  return createHash("sha1").update(`${toSign}${secret}`).digest("hex");
}

function encodedPublicId(publicId: string) {
  return publicId.split("/").map(encodeURIComponent).join("/");
}

export function createGalleryUploadSignature(weddingId: string, albumId: string) {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `make-my-marriage/${weddingId}/${albumId}`;
  const publicId = `${folder}/${randomUUID()}`;
  const signed = { allowed_formats: allowedFormats, overwrite: "false", public_id: publicId, timestamp: String(timestamp), type: "authenticated" };
  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    publicId,
    signature: signUploadParameters(signed, apiSecret),
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    maxBytes: MAX_IMAGE_BYTES,
  };
}

type CloudinaryResource = { public_id: string; version: number; format: string; bytes: number; width: number; height: number };

export async function getCloudinaryGalleryResource(publicId: string): Promise<CloudinaryResource> {
  const { cloudName, apiKey, apiSecret } = config();
  const urlId = encodedPublicId(publicId);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/authenticated/${urlId}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new CloudinaryRequestError(response.status);
  return response.json() as Promise<CloudinaryResource>;
}

export async function deleteCloudinaryGalleryResource(publicId: string) {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = { invalidate: "true", public_id: publicId, timestamp, type: "authenticated" };
  const body = new URLSearchParams({ ...signed, api_key: apiKey, signature: signUploadParameters(signed, apiSecret) });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body,
    cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new CloudinaryRequestError();
  const result = await response.json() as { result?: string };
  if (result.result !== "ok" && result.result !== "not found") throw new CloudinaryRequestError();
}

export function getAuthenticatedImageUrl(publicId: string, version: number, format: string) {
  const { cloudName, apiSecret } = config();
  const publicIdWithFormat = `${publicId}.${format}`;
  const signature = createHash("sha1").update(`v${version}/${publicIdWithFormat}${apiSecret}`).digest("base64url").slice(0, 8);
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/authenticated/s--${signature}--/v${version}/${encodedPublicId(publicIdWithFormat)}`;
}

export async function fetchGalleryImageDownload(info: { imageUrl: string; filename: string; format: string; bytes: number }) {
  let response: Response;
  try {
    response = await fetch(info.imageUrl, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new CloudinaryRequestError();
  }
  if (!response.ok || !response.body) throw new CloudinaryRequestError(response.status);
  const contentType = info.format === "jpg" || info.format === "jpeg" ? "image/jpeg" : `image/${info.format}`;
  const safeAsciiName = info.filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return new Response(response.body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${safeAsciiName}"; filename*=UTF-8''${encodeURIComponent(info.filename)}`,
      "Content-Length": String(info.bytes),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function isValidGalleryResource(resource: CloudinaryResource, expectedPublicId: string, expectedFolder: string) {
  const format = resource.format.toLowerCase();
  return resource.public_id === expectedPublicId
    && resource.public_id.startsWith(`${expectedFolder}/`)
    && ["jpg", "jpeg", "png", "webp"].includes(format)
    && Number.isInteger(resource.version)
    && Number.isInteger(resource.width) && resource.width > 0
    && Number.isInteger(resource.height) && resource.height > 0
    && Number.isInteger(resource.bytes) && resource.bytes > 0 && resource.bytes <= MAX_IMAGE_BYTES;
}

export function getGalleryMaxImageBytes() { return MAX_IMAGE_BYTES; }
