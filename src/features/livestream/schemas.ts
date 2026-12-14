import { z } from "zod";

export function youtubeVideoIdFromUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let videoId: string | null = null;
    if (host === "youtu.be") videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    else if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") videoId = url.searchParams.get("v");
      else if (/^\/(live|embed|shorts)\//.test(url.pathname)) videoId = url.pathname.split("/")[2] ?? null;
    }
    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}

export const livestreamSchema = z.object({
  title: z.string().trim().min(2, "Enter a stream title.").max(120),
  youtubeUrl: z.string().trim().min(1, "Enter a YouTube livestream URL.").max(500),
  eventId: z.string().trim().optional().default(""),
  visible: z.boolean(),
}).superRefine((value, context) => {
  if (!youtubeVideoIdFromUrl(value.youtubeUrl)) {
    context.addIssue({ code: "custom", path: ["youtubeUrl"], message: "Enter a valid YouTube watch, live, or share URL." });
  }
  if (value.eventId && !/^[a-f\d]{24}$/i.test(value.eventId)) {
    context.addIssue({ code: "custom", path: ["eventId"], message: "Choose a wedding event from the list." });
  }
});

export type LivestreamInput = z.infer<typeof livestreamSchema>;
