import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingWebsite } from "@/features/website/models/wedding-website";
import { getOrCreateWeddingWebsite, weddingWebsiteSlug } from "@/features/website/services/website-identity";
import { youtubeVideoIdFromUrl, type LivestreamInput } from "@/features/livestream/schemas";

export class LivestreamAccessError extends Error {}
export class LivestreamEventNotFoundError extends Error {}
export class LivestreamNotFoundError extends Error {}

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !["OWNER", "ADMIN", "MANAGER"].includes(member.role))) throw new LivestreamAccessError();
  const wedding = await Wedding.findById(member.weddingId).select("name weddingDate status").lean();
  if (!wedding || wedding.status !== "ACTIVE") throw new LivestreamAccessError();
  return { weddingId: member.weddingId, wedding };
}

export async function getWorkspaceLivestream(userId: string) {
  const { weddingId, wedding } = await workspaceFor(userId);
  const website = await WeddingWebsite.findOne({ weddingId }).lean();
  const stream = website?.livestream;
  return {
    slug: website?.slug ?? weddingWebsiteSlug(wedding.name, weddingId),
    livestream: stream?.youtubeVideoId && stream.title ? {
      title: stream.title,
      youtubeVideoId: stream.youtubeVideoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${stream.youtubeVideoId}`,
      eventId: stream.eventId ? String(stream.eventId) : "",
      visible: Boolean(stream.visible),
    } : null,
  };
}

export async function saveWorkspaceLivestream(userId: string, input: LivestreamInput) {
  const { weddingId, wedding } = await workspaceFor(userId, true);
  const website = await getOrCreateWeddingWebsite(weddingId, wedding.name);
  let eventId: Types.ObjectId | undefined;
  if (input.eventId) {
    const event = await WeddingEvent.findOne({ _id: input.eventId, weddingId }).select("_id status").lean();
    const isExistingArchivedEvent = website.livestream?.eventId && String(website.livestream.eventId) === input.eventId;
    if (!event || (event.status !== "ACTIVE" && !isExistingArchivedEvent)) throw new LivestreamEventNotFoundError();
    eventId = event._id;
  }
  const videoId = youtubeVideoIdFromUrl(input.youtubeUrl);
  if (!videoId) throw new Error("Validated YouTube URL did not contain a video ID.");
  await WeddingWebsite.updateOne({ _id: website._id, weddingId }, {
    $set: {
      "livestream.title": input.title,
      "livestream.youtubeVideoId": videoId,
      "livestream.visible": input.visible,
      ...(eventId ? { "livestream.eventId": eventId } : {}),
    },
    ...(!eventId ? { $unset: { "livestream.eventId": 1 } } : {}),
  }, { runValidators: true });
  return getWorkspaceLivestream(userId);
}

export async function getPublicLivestream(slug: string) {
  await connectToDatabase();
  const website = await WeddingWebsite.findOne({ slug: slug.toLowerCase() }).select("weddingId livestream").lean();
  if (!website) return null;
  const wedding = await Wedding.findOne({ _id: website.weddingId, status: "ACTIVE" }).select("name weddingDate").lean();
  if (!wedding) return null;
  const stream = website.livestream;
  if (!stream?.visible || !stream.youtubeVideoId || !stream.title) {
    return { weddingName: wedding.name, weddingDate: wedding.weddingDate, livestream: null };
  }
  const event = stream.eventId
    ? await WeddingEvent.findOne({ _id: stream.eventId, weddingId: website.weddingId }).select("name date startTime timeZone").lean()
    : null;
  return {
    weddingName: wedding.name,
    weddingDate: wedding.weddingDate,
    livestream: {
      title: stream.title,
      youtubeVideoId: stream.youtubeVideoId,
      event: event ? { name: event.name, date: event.date, startTime: event.startTime, timeZone: event.timeZone } : null,
    },
  };
}
