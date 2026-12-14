import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingGalleryAlbum } from "@/features/gallery/models/wedding-gallery-album";
import { WeddingGalleryPhoto } from "@/features/gallery/models/wedding-gallery-photo";
import { WeddingWebsite } from "@/features/website/models/wedding-website";
import type { z } from "zod";
import type { galleryAlbumSchema, galleryAlbumPatchSchema } from "@/features/gallery/schemas";
import { createGalleryUploadSignature, deleteCloudinaryGalleryResource, getAuthenticatedImageUrl, getCloudinaryGalleryResource, isValidGalleryResource } from "@/features/gallery/services/cloudinary-service";

export class GalleryAccessError extends Error {}
export class GalleryNotFoundError extends Error {}
export class GalleryEventError extends Error {}
export class GalleryPhotoError extends Error {}
export class GalleryCloudinaryError extends Error {}

type AlbumInput = z.infer<typeof galleryAlbumSchema>;
type AlbumPatch = z.infer<typeof galleryAlbumPatchSchema>;

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !["OWNER", "ADMIN", "MANAGER"].includes(member.role))) throw new GalleryAccessError();
  const wedding = await Wedding.findOne({ _id: member.weddingId, status: "ACTIVE" }).lean();
  if (!wedding) throw new GalleryAccessError();
  return { weddingId: wedding._id, member, wedding };
}

function shareSignature(weddingId: string, secret: string) {
  return createHmac("sha256", secret).update(`wedding-gallery:${weddingId}`).digest("base64url");
}

function createShareToken(weddingId: string, secret: string) {
  return `${weddingId}.${shareSignature(weddingId, secret)}`;
}

function tokenMatches(token: string, weddingId: string, secret: string) {
  const expected = shareSignature(weddingId, secret);
  const actualBytes = Buffer.from(token);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function publicPhoto(photo: Record<string, unknown>) {
  const publicId = String(photo.publicId);
  const format = String(photo.format);
  return {
    id: String(photo._id), caption: String(photo.caption ?? ""),
    createdAt: photo.createdAt instanceof Date ? photo.createdAt.toISOString() : String(photo.createdAt),
    width: Number(photo.width), height: Number(photo.height),
    imageUrl: getAuthenticatedImageUrl(publicId, Number(photo.version), format),
  };
}

function photoDownloadInfo(photo: Record<string, unknown>) {
  const caption = String(photo.caption ?? "").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").toLowerCase().slice(0, 80);
  const format = String(photo.format).toLowerCase();
  return {
    imageUrl: getAuthenticatedImageUrl(String(photo.publicId), Number(photo.version), format),
    filename: `${caption || "wedding-photo"}.${format === "jpeg" ? "jpg" : format}`,
    format,
    bytes: Number(photo.bytes),
  };
}

async function photosForAlbums(weddingId: Types.ObjectId, albumIds: Types.ObjectId[]) {
  if (!albumIds.length) return [];
  return WeddingGalleryPhoto.find({ weddingId, albumId: { $in: albumIds } }).sort({ createdAt: -1 }).lean();
}

export async function getGalleryWorkspace(userId: string, origin: string) {
  const { weddingId, member, wedding } = await workspaceFor(userId);
  const [albums, events] = await Promise.all([
    WeddingGalleryAlbum.find({ weddingId }).sort({ createdAt: -1 }).lean(),
    WeddingEvent.find({ weddingId, status: "ACTIVE" }).select("name").sort({ date: 1 }).lean(),
  ]);
  const albumIds = albums.map((album) => album._id);
  const [photos, eventRecords, selectedWedding] = await Promise.all([
    photosForAlbums(weddingId, albumIds),
    WeddingEvent.find({ weddingId, _id: { $in: albums.map((album) => album.eventId).filter(Boolean) } }).select("name").lean(),
    Wedding.findById(weddingId).select("galleryShareEnabled").lean(),
  ]);
  const eventNames = new Map(eventRecords.map((event) => [String(event._id), event.name]));
  const photoDtos = photos.map((photo) => ({ ...publicPhoto(photo), albumId: String(photo.albumId) }));
  const urlForPhoto = new Map(photoDtos.map((photo) => [photo.id, photo.imageUrl]));
  let shareToken: string | null = null;
  if (selectedWedding?.galleryShareEnabled && ["OWNER", "ADMIN", "MANAGER"].includes(member.role)) {
    const record = await Wedding.findById(weddingId).select("+galleryShareSecret galleryShareEnabled").lean();
    if (record?.galleryShareSecret) shareToken = createShareToken(String(weddingId), record.galleryShareSecret);
  }
  return {
    weddingName: wedding.name,
    role: member.role,
    canManage: ["OWNER", "ADMIN", "MANAGER"].includes(member.role),
    albums: albums.map((album) => ({
      id: String(album._id), name: album.name, description: album.description ?? "",
      eventId: album.eventId ? String(album.eventId) : "",
      eventName: album.eventId ? eventNames.get(String(album.eventId)) ?? "Archived event" : "",
      sharedWithGuests: album.sharedWithGuests,
      coverPhotoId: album.coverPhotoId ? String(album.coverPhotoId) : "",
      coverUrl: album.coverPhotoId ? urlForPhoto.get(String(album.coverPhotoId)) ?? "" : photoDtos.find((photo) => photo.albumId === String(album._id))?.imageUrl ?? "",
      photos: photoDtos.filter((photo) => photo.albumId === String(album._id)),
    })),
    events: events.map((event) => ({ id: String(event._id), name: event.name })),
    share: { enabled: Boolean(selectedWedding?.galleryShareEnabled), url: shareToken ? `${origin}/gallery/${shareToken}` : "" },
  };
}

export async function createGalleryAlbum(userId: string, input: AlbumInput) {
  const { weddingId } = await workspaceFor(userId, true);
  const eventId = input.eventId || undefined;
  if (eventId && !await WeddingEvent.exists({ _id: eventId, weddingId, status: "ACTIVE" })) throw new GalleryEventError();
  const album = await WeddingGalleryAlbum.create({ ...input, eventId, weddingId, createdByUserId: new Types.ObjectId(userId) });
  return String(album._id);
}

export async function updateGalleryAlbum(userId: string, albumId: string, input: AlbumPatch) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(albumId)) throw new GalleryNotFoundError();
  const album = await WeddingGalleryAlbum.findOne({ _id: albumId, weddingId });
  if (!album) throw new GalleryNotFoundError();
  const update: Record<string, unknown> = {};
  if (input.name !== undefined) update.name = input.name;
  if (input.description !== undefined) update.description = input.description;
  if (input.sharedWithGuests !== undefined) update.sharedWithGuests = input.sharedWithGuests;
  if (input.eventId !== undefined) {
    if (input.eventId && !await WeddingEvent.exists({ _id: input.eventId, weddingId, status: "ACTIVE" })) throw new GalleryEventError();
    update.eventId = input.eventId || undefined;
  }
  if (input.coverPhotoId !== undefined) {
    if (input.coverPhotoId && !await WeddingGalleryPhoto.exists({ _id: input.coverPhotoId, albumId: album._id, weddingId })) throw new GalleryPhotoError();
    update.coverPhotoId = input.coverPhotoId || undefined;
  }
  await WeddingGalleryAlbum.updateOne({ _id: album._id, weddingId }, { $set: update });
}

export async function getGalleryUploadAuthorization(userId: string, albumId: string) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(albumId) || !await WeddingGalleryAlbum.exists({ _id: albumId, weddingId })) throw new GalleryNotFoundError();
  try { return createGalleryUploadSignature(String(weddingId), albumId); }
  catch (error) { if (error instanceof Error && error.name === "CloudinaryConfigurationError") throw new GalleryCloudinaryError(); throw error; }
}

export async function finalizeGalleryPhoto(userId: string, input: { albumId: string; publicId: string; caption?: string }) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(input.albumId)) throw new GalleryNotFoundError();
  if (!await WeddingGalleryAlbum.exists({ _id: input.albumId, weddingId })) throw new GalleryNotFoundError();
  const expectedFolder = `make-my-marriage/${weddingId}/${input.albumId}`;
  if (!new RegExp(`^${expectedFolder}/[0-9a-f-]{36}$`, "i").test(input.publicId)) throw new GalleryPhotoError();
  try {
    const resource = await getCloudinaryGalleryResource(input.publicId);
    if (!isValidGalleryResource(resource, input.publicId, expectedFolder)) {
      try { await deleteCloudinaryGalleryResource(input.publicId); } catch { /* cleanup is best effort for invalid remote uploads */ }
      throw new GalleryPhotoError();
    }
    const photo = await WeddingGalleryPhoto.create({ weddingId, albumId: input.albumId, publicId: resource.public_id, version: resource.version, format: resource.format.toLowerCase(), width: resource.width, height: resource.height, bytes: resource.bytes, caption: input.caption ?? "", uploadedByUserId: new Types.ObjectId(userId) });
    return String(photo._id);
  } catch (error) {
    if (error instanceof GalleryPhotoError) throw error;
    if (error instanceof Error && error.name === "CloudinaryRequestError" && "status" in error && error.status === 404) throw new GalleryPhotoError();
    if (error instanceof Error && error.name === "CloudinaryConfigurationError") throw new GalleryCloudinaryError();
    throw new GalleryCloudinaryError();
  }
}

export async function updateGalleryPhotoCaption(userId: string, photoId: string, caption: string) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(photoId)) throw new GalleryNotFoundError();
  const photo = await WeddingGalleryPhoto.findOneAndUpdate({ _id: photoId, weddingId }, { $set: { caption } }, { new: true }).lean();
  if (!photo) throw new GalleryNotFoundError();
  return publicPhoto(photo);
}

export async function deleteGalleryPhoto(userId: string, photoId: string) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(photoId)) throw new GalleryNotFoundError();
  const photo = await WeddingGalleryPhoto.findOne({ _id: photoId, weddingId }).lean();
  if (!photo) throw new GalleryNotFoundError();
  try { await deleteCloudinaryGalleryResource(photo.publicId); }
  catch { throw new GalleryCloudinaryError(); }
  await WeddingGalleryPhoto.deleteOne({ _id: photo._id, weddingId });
  await WeddingGalleryAlbum.updateOne({ _id: photo.albumId, weddingId, coverPhotoId: photo._id }, { $unset: { coverPhotoId: 1 } });
  await WeddingWebsite.updateOne({ weddingId, heroPhotoId: photo._id }, { $unset: { heroPhotoId: 1 } });
}

export async function getMemberPhotoDownload(userId: string, photoId: string) {
  const { weddingId } = await workspaceFor(userId);
  if (!Types.ObjectId.isValid(photoId)) throw new GalleryNotFoundError();
  const photo = await WeddingGalleryPhoto.findOne({ _id: photoId, weddingId }).lean();
  if (!photo) throw new GalleryNotFoundError();
  return photoDownloadInfo(photo);
}

export async function deleteGalleryAlbum(userId: string, albumId: string) {
  const { weddingId } = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(albumId)) throw new GalleryNotFoundError();
  const album = await WeddingGalleryAlbum.findOne({ _id: albumId, weddingId }).lean();
  if (!album) throw new GalleryNotFoundError();
  const photos = await WeddingGalleryPhoto.find({ albumId: album._id, weddingId }).lean();
  for (const photo of photos) {
    try { await deleteCloudinaryGalleryResource(photo.publicId); }
    catch { throw new GalleryCloudinaryError(); }
  }
  await WeddingGalleryPhoto.deleteMany({ albumId: album._id, weddingId });
  await WeddingWebsite.updateOne({ weddingId, heroPhotoId: { $in: photos.map((photo) => photo._id) } }, { $unset: { heroPhotoId: 1 } });
  await WeddingGalleryAlbum.deleteOne({ _id: album._id, weddingId });
}

export async function updateGallerySharing(userId: string, input: { enabled?: boolean; rotate?: boolean }) {
  const { weddingId } = await workspaceFor(userId, true);
  const wedding = await Wedding.findById(weddingId).select("+galleryShareSecret");
  if (!wedding) throw new GalleryAccessError();
  if (input.rotate || !wedding.galleryShareSecret) wedding.galleryShareSecret = randomBytes(32).toString("hex");
  if (input.enabled !== undefined) wedding.galleryShareEnabled = input.enabled;
  await wedding.save();
  return { enabled: Boolean(wedding.galleryShareEnabled), urlToken: wedding.galleryShareSecret ? createShareToken(String(weddingId), wedding.galleryShareSecret) : "" };
}

export async function getGuestGallerySharePath(weddingId: Types.ObjectId) {
  const wedding = await Wedding.findOne({ _id: weddingId, status: "ACTIVE", galleryShareEnabled: true }).select("+galleryShareSecret").lean();
  if (!wedding?.galleryShareSecret) return "";
  return `/gallery/${createShareToken(String(weddingId), wedding.galleryShareSecret)}`;
}

export async function getSharedGallery(token: string) {
  const [weddingId, signature, ...extra] = token.split(".");
  if (extra.length || !Types.ObjectId.isValid(weddingId) || !signature) return null;
  await connectToDatabase();
  const wedding = await Wedding.findOne({ _id: weddingId, status: "ACTIVE", galleryShareEnabled: true }).select("name +galleryShareSecret").lean();
  if (!wedding?.galleryShareSecret || !tokenMatches(signature, String(wedding._id), wedding.galleryShareSecret)) return null;
  const albums = await WeddingGalleryAlbum.find({ weddingId: wedding._id, sharedWithGuests: true }).sort({ createdAt: -1 }).lean();
  const photos = await photosForAlbums(wedding._id, albums.map((album) => album._id));
  const photoDtos = photos.map(publicPhoto);
  return {
    weddingName: wedding.name,
    albums: albums.map((album) => ({ id: String(album._id), name: album.name, description: album.description ?? "", photos: photoDtos.filter((photo) => photos.find((item) => String(item._id) === photo.id)?.albumId.toString() === String(album._id)) })),
  };
}

export async function getSharedPhotoDownload(token: string, photoId: string) {
  const [weddingId, signature, ...extra] = token.split(".");
  if (extra.length || !Types.ObjectId.isValid(weddingId) || !signature || !Types.ObjectId.isValid(photoId)) throw new GalleryNotFoundError();
  await connectToDatabase();
  const wedding = await Wedding.findOne({ _id: weddingId, status: "ACTIVE", galleryShareEnabled: true }).select("+galleryShareSecret").lean();
  if (!wedding?.galleryShareSecret || !tokenMatches(signature, String(wedding._id), wedding.galleryShareSecret)) throw new GalleryNotFoundError();
  const photo = await WeddingGalleryPhoto.findOne({ _id: photoId, weddingId: wedding._id }).lean();
  if (!photo || !await WeddingGalleryAlbum.exists({ _id: photo.albumId, weddingId: wedding._id, sharedWithGuests: true })) throw new GalleryNotFoundError();
  return photoDownloadInfo(photo);
}
