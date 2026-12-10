import Link from "next/link";
import { CalendarDays, CheckCircle2, MapPin, UsersRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getCurrentWorkspace } from "@/features/auth/session";
import { redirect } from "next/navigation";

export default async function DashboardOverviewPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");

  const wedding = workspace.wedding;
  const dateLabel = wedding.weddingDate
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(wedding.weddingDate)
    : null;
  const locationLabel = wedding.location?.name ?? wedding.location?.formattedAddress ?? null;

  return (
    <section className="wedding-overview">
      <div className="overview-intro">
        <p className="eyebrow">{wedding.name}</p>
        <h1 className="editorial">Welcome to your wedding workspace</h1>
        <p>Your planning sanctuary is ready. Begin by setting your wedding details or adding your first event, task, or guest whenever you are ready.</p>
      </div>

      <section aria-label="Wedding details" className="wedding-details-card">
        <div className="wedding-details-icon"><CalendarDays aria-hidden="true" size={21} /></div>
        <div className="wedding-details-copy">
          <h2>{dateLabel || locationLabel ? "Your wedding details" : "Wedding date & location not set yet"}</h2>
          {dateLabel || locationLabel ? (
            <div className="wedding-details-values">
              {dateLabel && <span><CalendarDays aria-hidden="true" size={15} />{dateLabel}</span>}
              {locationLabel && <span><MapPin aria-hidden="true" size={15} />{locationLabel}</span>}
              {!dateLabel && <span>Add a ceremony date when your plans are finalized.</span>}
              {!locationLabel && <span>Add your city when you are ready.</span>}
            </div>
          ) : (
            <p>Add your ceremony date and city when your plans are finalized.</p>
          )}
        </div>
        <Link className="button button-secondary wedding-details-action" href="/dashboard/settings">
          {dateLabel || locationLabel ? "Edit details" : "Add details"}
        </Link>
      </section>

      <div className="overview-planning-grid">
        <Card className="overview-planning-card">
          <div className="overview-card-heading"><h2>Upcoming Events</h2><CalendarDays aria-hidden="true" size={20} /></div>
          <div className="overview-empty-state">
            <h3>No events added yet</h3>
            <p>Create your wedding timeline—from the welcome dinner and mehendi to the ceremony and reception.</p>
          </div>
          <Link className="button button-primary overview-card-action" href="/dashboard/events"><span aria-hidden="true">+</span> Add your first event</Link>
        </Card>

        <Card className="overview-planning-card">
          <div className="overview-card-heading"><h2>Planning Tasks</h2><CheckCircle2 aria-hidden="true" size={20} /></div>
          <div className="overview-empty-state">
            <h3>No tasks created yet</h3>
            <p>Keep track of decisions, venue visits, and checklists at your own pace.</p>
          </div>
          <Link className="button button-secondary overview-card-action" href="/dashboard/tasks"><span aria-hidden="true">+</span> Add your first task</Link>
        </Card>

        <Card className="overview-planning-card">
          <div className="overview-card-heading"><h2>Guests</h2><UsersRound aria-hidden="true" size={20} /></div>
          <div className="overview-empty-state">
            <h3>No guests added yet</h3>
            <p>Begin collecting guest details in one shared place as your celebration plans take shape.</p>
          </div>
          <Link className="button button-secondary overview-card-action" href="/dashboard/guests"><span aria-hidden="true">+</span> Add your first guest</Link>
        </Card>
      </div>
    </section>
  );
}
