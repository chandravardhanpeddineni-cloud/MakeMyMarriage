import Link from "next/link";
import { CalendarDays, CheckCircle2, CircleDollarSign, MapPin, UsersRound } from "lucide-react";
import { getCurrentWorkspace } from "@/features/auth/session";
import { listWeddingEvents } from "@/features/events/services/event-service";
import { isLocalDateTimeUpcoming, localDateTimeInstant } from "@/lib/date-time";
import { redirect } from "next/navigation";

const sampleTasks = [
  { name: "Finalize wedding venue", state: "Complete" },
  { name: "Review guest list", state: "In progress" },
  { name: "Confirm ceremony schedule", state: "To do" },
  { name: "Coordinate photography", state: "Complete" },
];

export default async function DashboardOverviewPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");

  const wedding = workspace.wedding;
  const events = await listWeddingEvents(String(workspace.user._id));
  const upcomingEvents = events.filter((event) => isLocalDateTimeUpcoming(event.date, event.endTime || event.startTime, event.timeZone)).slice(0, 4);
  const dateLabel = wedding.weddingDate
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(wedding.weddingDate)
    : null;
  const locationLabel = wedding.location?.name ?? wedding.location?.formattedAddress ?? null;
  const daysRemaining = wedding.weddingDate
    ? Math.max(0, Math.ceil((Date.UTC(wedding.weddingDate.getUTCFullYear(), wedding.weddingDate.getUTCMonth(), wedding.weddingDate.getUTCDate()) - Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate())) / 86_400_000))
    : null;

  return (
    <section className="wedding-overview stitch-overview">
      <div className="overview-intro">
        <p className="eyebrow">Wedding overview</p>
        <h1 className="editorial">{wedding.name}</h1>
        <p>Your wedding workspace, bringing the details together beautifully.</p>
      </div>

      <div className="overview-countdown demo-panel">
        <div><span className="demo-chip">Countdown</span><strong className="editorial">{daysRemaining === null ? "—" : daysRemaining}</strong><span>{daysRemaining === null ? "Add your wedding date" : daysRemaining === 1 ? "day to go" : "days to go"}</span></div>
        <div className="overview-countdown-details"><strong>{wedding.name}</strong><span>{dateLabel ?? "Wedding date not set"}</span>{locationLabel && <span><MapPin size={14} /> {locationLabel}</span>}<Link href="/dashboard/settings">Edit wedding details</Link></div>
      </div>

      <p className="dashboard-sample-notice">Event details are saved to your wedding workspace. Other planning summaries below are sample UI content.</p>

      <div className="overview-metric-grid">
        <article className="overview-metric-card"><span><CalendarDays size={18} />Events</span><strong className="editorial">{events.length}</strong><small>saved celebrations</small><Link href="/dashboard/events">View events</Link></article>
        <article className="overview-metric-card"><span><CheckCircle2 size={18} />Tasks</span><strong className="editorial">18 total</strong><small>12 complete · 6 pending</small><Link href="/dashboard/tasks">View tasks</Link></article>
        <article className="overview-metric-card"><span><UsersRound size={18} />Guests</span><strong className="editorial">240 invited</strong><small>164 accepted · 52 pending</small><Link href="/dashboard/guests">Manage guests</Link></article>
        <article className="overview-metric-card"><span><CircleDollarSign size={18} />Expenses</span><strong className="editorial">₹18,40,000</strong><small>12 sample entries</small><Link href="/dashboard/expenses">View expenses</Link></article>
      </div>

      <div className="overview-details-grid">
        <section className="overview-data-panel"><div className="overview-panel-heading"><div><h2 className="editorial">Upcoming events</h2><p>Your next celebrations in the saved schedule</p></div><Link href="/dashboard/events">View all</Link></div><div className="overview-sample-list">{upcomingEvents.length ? upcomingEvents.map((event) => { const startsAt = localDateTimeInstant(event.date, event.startTime, event.timeZone); return <article key={String(event._id)}><span className="overview-list-icon"><CalendarDays size={16} /></span><div><strong>{event.name}</strong><span>{[event.venue, event.address].filter(Boolean).join(" · ") || "Venue not set"}</span></div><time>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${event.date}T00:00:00Z`))}{startsAt && ` · ${new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: event.timeZone, timeZoneName: "short" }).format(startsAt)}`}</time></article>; }) : <div className="overview-events-empty"><p>No upcoming events scheduled yet.</p><span>Add your wedding ceremonies and celebrations to see them here.</span><Link href="/dashboard/events">{workspace.membership && ["OWNER", "ADMIN", "MANAGER"].includes(workspace.membership.role) ? "Create Event" : "View events"}</Link></div>}</div></section>
        <div className="overview-side-panels">
          <section className="overview-data-panel"><div className="overview-panel-heading"><div><h2 className="editorial">Task overview</h2><p>Priority items in this sample</p></div><Link href="/dashboard/tasks">View all</Link></div><div className="overview-sample-list task-overview-list">{sampleTasks.map((task) => <article key={task.name}><span className={`task-status-icon ${task.state === "Complete" ? "done" : ""}`}>{task.state === "Complete" ? "✓" : ""}</span><div><strong className={task.state === "Complete" ? "completed" : ""}>{task.name}</strong></div><span className="overview-status">{task.state}</span></article>)}</div></section>
          <section className="overview-data-panel rsvp-overview"><div className="overview-panel-heading"><div><h2 className="editorial">RSVP overview</h2><p>240 sample guests invited</p></div><Link href="/dashboard/guests">Manage guests</Link></div><div><span>Accepted <strong>164</strong></span><span>Pending <strong>52</strong></span><span>Declined <strong>24</strong></span></div><i><b /></i></section>
        </div>
      </div>
    </section>
  );
}
