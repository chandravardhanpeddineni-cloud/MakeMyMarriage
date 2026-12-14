import Link from "next/link";
import { CalendarDays, CheckCircle2, CircleDollarSign, MapPin, UsersRound } from "lucide-react";
import { getCurrentWorkspace } from "@/features/auth/session";
import { listWeddingEvents } from "@/features/events/services/event-service";
import { getWeddingTaskWorkspace } from "@/features/tasks/services/task-service";
import { getWeddingGuestWorkspace } from "@/features/guests/services/guest-service";
import { OverviewTaskList } from "@/features/tasks/components/overview-task-list";
import { ExpenseSummaryWidget } from "@/features/expenses/components/expense-summary-widget";
import { listWeddingExpenses } from "@/features/expenses/services/expense-service";
import { formatMoneyTotals, sumExpenseMoney } from "@/features/expenses/money";
import { isLocalDateTimeUpcoming, localDateTimeInstant } from "@/lib/date-time";
import { redirect } from "next/navigation";

export default async function DashboardOverviewPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");

  const wedding = workspace.wedding;
  const [events, taskData, guestData, expenseData] = await Promise.all([
    listWeddingEvents(String(workspace.user._id)),
    getWeddingTaskWorkspace(String(workspace.user._id)),
    getWeddingGuestWorkspace(String(workspace.user._id)),
    listWeddingExpenses(String(workspace.user._id)),
  ]);
  const tasks = taskData.tasks;
  const completedTasks = tasks.filter((task) => task.status === "COMPLETED").length;
  const openTasks = tasks.length - completedTasks;
  const guests = guestData.guests;
  const expenses = expenseData.map((expense) => ({
    id: String(expense._id), title: expense.title, amount: expense.amount, amountPaid: expense.amountPaid,
    currency: expense.currency, category: expense.category, paymentStatus: expense.paymentStatus, expenseDate: expense.expenseDate,
  }));
  const expenseTotal = formatMoneyTotals(sumExpenseMoney(expenses, (expense) => expense.amount));
  const acceptedGuests = guests.filter((guest) => guest.rsvpStatus === "ACCEPTED").length;
  const attendingPartySize = guests.reduce((sum, guest) => sum + (guest.rsvpStatus === "ACCEPTED" ? guest.rsvpPartySize ?? 0 : 0), 0);
  const pendingGuests = guests.filter((guest) => guest.rsvpStatus === "PENDING").length;
  const declinedGuests = guests.filter((guest) => guest.rsvpStatus === "DECLINED").length;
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

      <div className="overview-metric-grid">
        <article className="overview-metric-card"><span><CalendarDays size={18} />Events</span><strong className="editorial">{events.length}</strong><small>saved celebrations</small><Link href="/dashboard/events">View events</Link></article>
        <article className="overview-metric-card"><span><CheckCircle2 size={18} />Tasks</span><strong className="editorial">{tasks.length} total</strong><small>{openTasks} open · {completedTasks} complete</small><Link href="/dashboard/tasks">View tasks</Link></article>
        <article className="overview-metric-card"><span><UsersRound size={18} />Guests</span><strong className="editorial">{guests.length} records</strong><small>{guests.reduce((sum, guest) => sum + guest.maxPartySize, 0)} maximum party size</small><Link href="/dashboard/guests">Manage guests</Link></article>
        <article className="overview-metric-card"><span><CircleDollarSign size={18} />Expenses</span><strong className="editorial">{expenses.length ? expenseTotal : "—"}</strong><small>{expenses.length} saved {expenses.length === 1 ? "expense" : "expenses"}</small><Link href="/dashboard/expenses">View expenses</Link></article>
      </div>
      <ExpenseSummaryWidget expenses={expenses} />

      <div className="overview-details-grid">
        <section className="overview-data-panel"><div className="overview-panel-heading"><div><h2 className="editorial">Upcoming events</h2><p>Your next celebrations in the saved schedule</p></div><Link href="/dashboard/events">View all</Link></div><div className="overview-sample-list">{upcomingEvents.length ? upcomingEvents.map((event) => { const startsAt = localDateTimeInstant(event.date, event.startTime, event.timeZone); return <article key={String(event._id)}><span className="overview-list-icon"><CalendarDays size={16} /></span><div><strong>{event.name}</strong><span>{[event.venue, event.address].filter(Boolean).join(" · ") || "Venue not set"}</span></div><time>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${event.date}T00:00:00Z`))}{startsAt && ` · ${new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: event.timeZone, timeZoneName: "short" }).format(startsAt)}`}</time></article>; }) : <div className="overview-events-empty"><p>No upcoming events scheduled yet.</p><span>Add your wedding ceremonies and celebrations to see them here.</span><Link href="/dashboard/events">{workspace.membership && ["OWNER", "ADMIN", "MANAGER"].includes(workspace.membership.role) ? "Create Event" : "View events"}</Link></div>}</div></section>
        <div className="overview-side-panels">
          <section className="overview-data-panel"><div className="overview-panel-heading"><div><h2 className="editorial">Task overview</h2><p>Saved tasks across your wedding workspace</p></div><Link href="/dashboard/tasks">View all</Link></div>{tasks.length ? <OverviewTaskList tasks={tasks.slice(0, 4)} currentUserId={taskData.currentUserId} role={taskData.role}/> : <div className="overview-events-empty"><p>No planning tasks yet.</p><span>Create a first task to coordinate wedding work.</span><Link href="/dashboard/tasks">{taskData.role === "OWNER" || taskData.role === "ADMIN" || taskData.role === "MANAGER" ? "Create Task" : "View tasks"}</Link></div>}</section>
          <section className="overview-data-panel rsvp-overview"><div className="overview-panel-heading"><div><h2 className="editorial">RSVP overview</h2><p>Saved guest records by status · {attendingPartySize} {attendingPartySize === 1 ? "guest" : "guests"} attending</p></div><Link href="/dashboard/guests">Manage guests</Link></div><div><span>Accepted <strong>{acceptedGuests}</strong></span><span>Pending <strong>{pendingGuests}</strong></span><span>Declined <strong>{declinedGuests}</strong></span></div><i><b style={{ width: guests.length ? `${Math.round((acceptedGuests / guests.length) * 100)}%` : "0%" }} /></i></section>
        </div>
      </div>
    </section>
  );
}
