import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { listWeddingEvents } from "@/features/events/services/event-service";
import { WeddingEventsWorkspace, type WeddingEventView } from "@/features/events/components/wedding-events-workspace";

export default async function EventsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");
  const [active, archived] = await Promise.all([
    listWeddingEvents(String(workspace.user._id)),
    listWeddingEvents(String(workspace.user._id), "ARCHIVED"),
  ]);
  const toView = (event: (typeof active)[number]): WeddingEventView => ({
    id: String(event._id), name: event.name, eventType: event.eventType, date: event.date,
    startTime: event.startTime, endTime: event.endTime ?? "", timeZone: event.timeZone,
    venue: event.venue ?? "", address: event.address ?? "", description: event.description ?? "", dressCode: event.dressCode ?? "",
  });
  const canManage = ["OWNER", "ADMIN", "MANAGER"].includes(workspace.membership.role);
  return <WeddingEventsWorkspace initialEvents={active.map(toView)} initialArchived={archived.map(toView)} canManage={canManage} />;
}
