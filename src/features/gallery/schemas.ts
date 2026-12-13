import { z } from "zod";

const eventIdSchema = z.union([z.literal(""), z.string().regex(/^[a-f\d]{24}$/i)]).optional();

export const galleryAlbumSchema = z.object({
  name: z.string().trim().min(2, "Enter an album name.").max(100),
  description: z.string().trim().max(600).optional().default(""),
  eventId: eventIdSchema,
  sharedWithGuests: z.boolean().optional().default(false),
});

export const galleryAlbumPatchSchema = z.object({
  name: z.string().trim().min(2, "Enter an album name.").max(100).optional(),
  description: z.string().trim().max(600).optional(),
  eventId: eventIdSchema,
  sharedWithGuests: z.boolean().optional(),
  coverPhotoId: z.union([z.literal(""), z.string().regex(/^[a-f\d]{24}$/i)]).optional(),
}).refine((value) => Object.keys(value).length > 0, "Choose at least one album field to update.");

export const galleryUploadSignatureSchema = z.object({
  albumId: z.string().regex(/^[a-f\d]{24}$/i),
  fileName: z.string().trim().min(1).max(240),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  bytes: z.number().int().positive().max(10 * 1024 * 1024),
});

export const galleryPhotoSchema = z.object({
  albumId: z.string().regex(/^[a-f\d]{24}$/i),
  publicId: z.string().trim().min(1).max(350),
  caption: z.string().trim().max(240).optional().default(""),
});

export const galleryPhotoCaptionSchema = z.object({
  caption: z.string().trim().max(240),
});

export const galleryShareSchema = z.object({
  enabled: z.boolean().optional(),
  rotate: z.boolean().optional().default(false),
}).refine((value) => value.enabled !== undefined || value.rotate, "Choose whether to enable, disable, or rotate the guest gallery link.");
