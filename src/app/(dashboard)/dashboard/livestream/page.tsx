import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { LivestreamWorkspace } from "@/features/livestream/components/livestream-workspace";
import { getWorkspaceLivestream } from "@/features/livestream/services/livestream-service";
import { listWeddingEvents } from "@/features/events/services/event-service";

export const runtime = "nodejs";

export default async function LivestreamPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");
  const userId = String(workspace.user._id);
  const [settings, activeEvents, archivedEvents] = await Promise.all([
    getWorkspaceLivestream(userId),
    listWeddingEvents(userId, "ACTIVE"),
    listWeddingEvents(userId, "ARCHIVED"),
  ]);
  const currentEventId = settings.livestream?.eventId;
  const events = [...activeEvents, ...archivedEvents.filter((event) => String(event._id) === currentEventId)]
    .map((event) => ({ id: String(event._id), name: event.name, date: event.date, startTime: event.startTime, archived: event.status === "ARCHIVED" }));
  return <LivestreamWorkspace initialStream={settings.livestream} events={events} role={workspace.membership.role} slug={settings.slug} />;
}
