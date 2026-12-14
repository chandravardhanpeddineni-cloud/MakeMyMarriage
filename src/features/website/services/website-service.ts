import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingGalleryAlbum } from "@/features/gallery/models/wedding-gallery-album";
import { WeddingGalleryPhoto } from "@/features/gallery/models/wedding-gallery-photo";
import { getAuthenticatedImageUrl } from "@/features/gallery/services/cloudinary-service";
import { getGuestGallerySharePath } from "@/features/gallery/services/gallery-service";
import { WeddingWebsite } from "@/features/website/models/wedding-website";
import { weddingWebsiteSlug, getOrCreateWeddingWebsite } from "@/features/website/services/website-identity";
import type { WeddingWebsiteInput } from "@/features/website/schemas";

export class WeddingWebsiteAccessError extends Error {}
export class WeddingWebsiteEventError extends Error {}
export class WeddingWebsitePhotoError extends Error {}

const canManage = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !canManage(member.role))) throw new WeddingWebsiteAccessError();
  const wedding = await Wedding.findOne({ _id: member.weddingId, status: "ACTIVE" }).select("name weddingDate location").lean();
  if (!wedding) throw new WeddingWebsiteAccessError();
  return { weddingId: member.weddingId, member, wedding };
}

function imageUrl(photo: { publicId: string; version: number; format: string }) {
  return getAuthenticatedImageUrl(photo.publicId, photo.version, photo.format);
}

export async function getWorkspaceWebsite(userId: string) {
  const { weddingId, member, wedding } = await workspaceFor(userId);
  const website = await WeddingWebsite.findOne({ weddingId }).lean();
  const selectedIds: string[] = ((website?.eventIds ?? []) as Types.ObjectId[]).map((id) => String(id));
  const [eventRecords, photos, albums] = await Promise.all([
    WeddingEvent.find({ weddingId, $or: [{ status: "ACTIVE" }, ...(selectedIds.length ? [{ _id: { $in: selectedIds } }] : [])] }).sort({ date: 1, startTime: 1 }).lean(),
    WeddingGalleryPhoto.find({ weddingId }).sort({ createdAt: -1 }).lean(),
    WeddingGalleryAlbum.find({ weddingId }).select("name").lean(),
  ]);
  const albumNames = new Map(albums.map((album) => [String(album._id), album.name]));
  const photoOptions = photos.map((photo) => ({ id: String(photo._id), caption: photo.caption ?? "", albumName: albumNames.get(String(photo.albumId)) ?? "Wedding gallery", imageUrl: imageUrl(photo) }));
  const availablePhotoIds = new Set(photoOptions.map((photo) => photo.id));
  const slug = website?.slug ?? weddingWebsiteSlug(wedding.name, weddingId);
  return {
    role: member.role,
    canManage: canManage(member.role),
    slug,
    urlPath: `/w/${slug}`,
    published: Boolean(website?.published),
    themeKey: website?.themeKey ?? "CLASSIC_EDITORIAL",
    welcomeMessage: website?.welcomeMessage ?? "",
    eventIds: selectedIds.filter((id) => eventRecords.some((event) => String(event._id) === id)),
    heroPhotoId: website?.heroPhotoId && availablePhotoIds.has(String(website.heroPhotoId)) ? String(website.heroPhotoId) : "",
    heroPhotoPosition: { x: website?.heroPhotoPosition?.x ?? 50, y: website?.heroPhotoPosition?.y ?? 0 },
    wedding: {
      name: wedding.name,
      weddingDate: wedding.weddingDate?.toISOString() ?? "",
      location: wedding.location?.name ?? wedding.location?.formattedAddress ?? "",
    },
    events: eventRecords.map((event) => ({
      id: String(event._id), name: event.name, date: event.date, startTime: event.startTime,
      endTime: event.endTime ?? "", timeZone: event.timeZone,
      venue: event.venue ?? "", address: event.address ?? "", description: event.description ?? "",
      archived: event.status === "ARCHIVED",
    })),
    photos: photoOptions,
    livestream: website?.livestream?.visible && website.livestream.title && website.livestream.youtubeVideoId
      ? { title: website.livestream.title, youtubeVideoId: website.livestream.youtubeVideoId }
      : null,
  };
}

export async function saveWorkspaceWebsite(userId: string, input: WeddingWebsiteInput) {
  const { weddingId, wedding } = await workspaceFor(userId, true);
  const website = await getOrCreateWeddingWebsite(weddingId, wedding.name);
  const currentEventIds = new Set((website.eventIds ?? []).map(String));
  if (input.eventIds.length) {
    const selectedEvents = await WeddingEvent.find({ _id: { $in: input.eventIds }, weddingId }).select("_id status").lean();
    const eventMap = new Map(selectedEvents.map((event) => [String(event._id), event.status]));
    const invalid = input.eventIds.some((id) => {
      const status = eventMap.get(id);
      return !status || (status !== "ACTIVE" && !currentEventIds.has(id));
    });
    if (invalid) throw new WeddingWebsiteEventError();
  }
  let heroPhotoId: Types.ObjectId | undefined;
  if (input.heroPhotoId) {
    const photo = await WeddingGalleryPhoto.findOne({ _id: input.heroPhotoId, weddingId }).select("_id").lean();
    if (!photo) throw new WeddingWebsitePhotoError();
    heroPhotoId = photo._id;
  }
  await WeddingWebsite.updateOne({ _id: website._id, weddingId }, {
    $set: {
      themeKey: input.themeKey,
      welcomeMessage: input.welcomeMessage,
      eventIds: input.eventIds.map((id) => new Types.ObjectId(id)),
      published: input.published,
      heroPhotoPosition: input.heroPhotoPosition,
      ...(heroPhotoId ? { heroPhotoId } : {}),
    },
    ...(!heroPhotoId ? { $unset: { heroPhotoId: 1 } } : {}),
  }, { runValidators: true });
  return getWorkspaceWebsite(userId);
}

export async function getPublicWeddingWebsite(slug: string) {
  await connectToDatabase();
  const website = await WeddingWebsite.findOne({ slug: slug.toLowerCase() }).lean();
  if (!website || !website.published) return { published: false as const };
  const wedding = await Wedding.findOne({ _id: website.weddingId, status: "ACTIVE" }).select("name weddingDate location").lean();
  if (!wedding) return { published: false as const };
  const [events, photo] = await Promise.all([
    website.eventIds?.length
      ? WeddingEvent.find({ _id: { $in: website.eventIds }, weddingId: website.weddingId, status: "ACTIVE" }).sort({ date: 1, startTime: 1 }).lean()
      : Promise.resolve([]),
    website.heroPhotoId
      ? WeddingGalleryPhoto.findOne({ _id: website.heroPhotoId, weddingId: website.weddingId }).lean()
      : Promise.resolve(null),
  ]);
  const galleryUrl = await getGuestGallerySharePath(website.weddingId);
  const livestream = website.livestream?.visible && website.livestream.title && website.livestream.youtubeVideoId
    ? { title: website.livestream.title, youtubeVideoId: website.livestream.youtubeVideoId, eventId: website.livestream.eventId ? String(website.livestream.eventId) : "" }
    : null;
  return {
    published: true as const,
    themeKey: website.themeKey,
    wedding: { name: wedding.name, weddingDate: wedding.weddingDate?.toISOString() ?? "", location: wedding.location?.name ?? wedding.location?.formattedAddress ?? "" },
    welcomeMessage: website.welcomeMessage ?? "",
    heroPhoto: photo ? {
      imageUrl: imageUrl(photo), caption: photo.caption ?? "",
      position: { x: website.heroPhotoPosition?.x ?? 50, y: website.heroPhotoPosition?.y ?? 0 },
    } : null,
    events: events.map((event) => ({
      id: String(event._id), name: event.name, date: event.date, startTime: event.startTime, endTime: event.endTime ?? "",
      timeZone: event.timeZone, venue: event.venue ?? "", address: event.address ?? "", description: event.description ?? "",
    })),
    livestream,
    galleryUrl,
  };
}
