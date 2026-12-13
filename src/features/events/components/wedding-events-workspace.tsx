"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CalendarRange, Clock3, MapPin, Plus, Search, X } from "lucide-react";
import { isLocalDateTimeUpcoming, localDateTimeInstant } from "@/lib/date-time";

export type WeddingEventView = {
  id: string; name: string; eventType: "CEREMONY" | "CUSTOM"; date: string;
  startTime: string; endTime: string; timeZone: string; venue: string; address: string;
  description: string; dressCode: string;
};

type Draft = Omit<WeddingEventView, "id">;
const blankDraft = (): Draft => ({ name: "", eventType: "CEREMONY", date: "", startTime: "10:00", endTime: "", timeZone: "Asia/Kolkata", venue: "", address: "", description: "", dressCode: "" });
const dateLabel = (date: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const timeZoneLabel = (zone: string, date: string) => new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(`${date}T12:00:00Z`)).find((part) => part.type === "timeZoneName")?.value ?? zone;
const formatTime = (time: string) => {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  return `${(hours % 12) || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
};

export function WeddingEventsWorkspace({ initialEvents, initialArchived, canManage }: { initialEvents: WeddingEventView[]; initialArchived: WeddingEventView[]; canManage: boolean }) {
  const [events, setEvents] = useState(initialEvents);
  const [archived, setArchived] = useState(initialArchived);
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "PAST" | "ARCHIVED">("ALL");
  const [view, setView] = useState<"LIST" | "CALENDAR">("LIST");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<WeddingEventView | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState<WeddingEventView | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<WeddingEventView | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const source = filter === "ARCHIVED" ? archived : events;
  const visible = useMemo(() => source.filter((event) => {
    const isUpcoming = isLocalDateTimeUpcoming(event.date, event.endTime || event.startTime, event.timeZone, now || undefined);
    const matchesView = filter === "ALL" || filter === "ARCHIVED" || (filter === "UPCOMING" ? isUpcoming : !isUpcoming);
    const query = search.trim().toLowerCase();
    return matchesView && (!query || `${event.name} ${event.venue} ${event.address}`.toLowerCase().includes(query));
  }), [source, filter, search, now]);

  const countdownEvent = useMemo(() => {
    if (!now) return null;
    const timed = events.map((event) => ({
      event,
      start: localDateTimeInstant(event.date, event.startTime, event.timeZone)?.getTime() ?? null,
      end: localDateTimeInstant(event.date, event.endTime || event.startTime, event.timeZone)?.getTime() ?? null,
    })).filter((item): item is { event: WeddingEventView; start: number; end: number } => item.start !== null && item.end !== null);
    const inProgress = timed.filter(({ start, end }) => start <= now && now < end).sort((a, b) => a.end - b.end)[0];
    if (inProgress) return { ...inProgress, underway: true };
    const upcoming = timed.filter(({ start }) => start > now).sort((a, b) => a.start - b.start)[0];
    return upcoming ? { ...upcoming, underway: false } : null;
  }, [events, now]);

  async function saveEvent(draft: Draft, id?: string) {
    setBusy(true); setError("");
    try {
      const response = await fetch(id ? `/api/v1/weddings/events/${id}` : "/api/v1/weddings/events", {
        method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save event.");
      const raw = result.data.event;
      const saved: WeddingEventView = { ...draft, id: String(raw._id) };
      if (id) setEvents((items) => items.map((item) => item.id === id ? saved : item)); else setEvents((items) => [...items, saved].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)));
      setCreating(false); setEditing(null); setNotice(id ? "Event updated." : "Event created.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save event."); }
    finally { setBusy(false); }
  }

  async function archiveEvent(event: WeddingEventView, restore = false) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/events/${event.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: restore ? "ACTIVE" : "ARCHIVED" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update this event.");
      if (restore) { setArchived((items) => items.filter((item) => item.id !== event.id)); setEvents((items) => [...items, event].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))); }
      else { setEvents((items) => items.filter((item) => item.id !== event.id)); setArchived((items) => [...items, event].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))); }
      setConfirmArchive(null); setNotice(restore ? "Event restored." : "Event archived.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update this event."); }
    finally { setBusy(false); }
  }

  async function deleteEvent(event: WeddingEventView) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/events/${event.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete this event.");
      setArchived((items) => items.filter((item) => item.id !== event.id));
      setConfirmDelete(null);
      setNotice("Event permanently deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete this event."); }
    finally { setBusy(false); }
  }

  return <section className="wedding-events-page">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Celebration itinerary</p><h1 className="editorial">Wedding Events</h1><p>Organize your wedding celebrations, timings, and venues in one shared schedule.</p></div>{canManage && <button className="events-primary-button" onClick={() => { setError(""); setCreating(true); }}><Plus size={18} />Create Event</button>}</div>
    {countdownEvent && <EventCountdown event={countdownEvent.event} target={countdownEvent.underway ? countdownEvent.end : countdownEvent.start} now={now} underway={countdownEvent.underway}/>}
    <div className="events-toolbar"><div className="events-view-toggle"><button className={view === "LIST" ? "selected" : ""} onClick={() => setView("LIST")}><CalendarDays size={16}/>List View</button><button className={view === "CALENDAR" ? "selected" : ""} onClick={() => setView("CALENDAR")}><CalendarRange size={16}/>Calendar View</button></div><div className="events-search"><Search size={17}/><input aria-label="Search events, venues, or locations" placeholder="Search events, venues, or locations…" value={search} onChange={(event) => setSearch(event.target.value)}/></div></div>
    <div className="events-filter-row">{(["ALL", "UPCOMING", "PAST", "ARCHIVED"] as const).map((item) => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "selected" : ""}>{item[0] + item.slice(1).toLowerCase()}</button>)}<span>{visible.length} {visible.length === 1 ? "Celebration" : "Celebrations"}</span></div>
    {(notice || error) && <p className={error ? "events-message error" : "events-message"} role="status">{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss"><X size={15}/></button></p>}
    {!visible.length ? <div className="events-empty"><CalendarDays size={28}/><h2 className="editorial">{filter === "ARCHIVED" ? "No archived events" : filter === "UPCOMING" ? "No upcoming events scheduled yet." : "No wedding events added yet."}</h2><p>{filter === "ARCHIVED" ? "Archived celebrations will appear here." : "Start by adding your first ceremony or celebration."}</p>{canManage && filter !== "ARCHIVED" && <button className="events-primary-button" onClick={() => setCreating(true)}><Plus size={17}/>Create Event</button>}</div>
      : view === "CALENDAR" ? <EventsCalendar key={filter} events={visible} onSelect={canManage ? setEditing : undefined}/>
      : <div className="events-list">{visible.map((event) => <EventCard key={event.id} event={event} canManage={canManage} archived={filter === "ARCHIVED"} onEdit={() => setEditing(event)} onArchive={() => setConfirmArchive(event)} onRestore={() => archiveEvent(event, true)} onDelete={() => setConfirmDelete(event)}/>)}</div>}
    {(creating || editing) && <EventDialog event={editing} busy={busy} error={error} onClose={() => { setCreating(false); setEditing(null); setError(""); }} onSave={(draft) => saveEvent(draft, editing?.id)}/>}
    {confirmArchive && <div className="events-modal-backdrop" role="presentation"><section className="events-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="archive-title"><h2 className="editorial" id="archive-title">Archive “{confirmArchive.name}”?</h2><p>This celebration will be hidden from the active schedule. You can restore it later from Archived.</p><div><button className="events-secondary-button" onClick={() => setConfirmArchive(null)}>Cancel</button><button className="events-danger-button" disabled={busy} onClick={() => archiveEvent(confirmArchive)}>Archive Event</button></div></section></div>}
    {confirmDelete && <div className="events-modal-backdrop" role="presentation"><section className="events-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 className="editorial" id="delete-title">Permanently delete “{confirmDelete.name}”?</h2><p>This archived event will be removed permanently and cannot be restored.</p>{error && <p className="events-message error" role="alert">{error}</p>}<div><button className="events-secondary-button" onClick={() => { setConfirmDelete(null); setError(""); }}>Cancel</button><button className="events-danger-button" disabled={busy} onClick={() => deleteEvent(confirmDelete)}>Delete Event</button></div></section></div>}
  </section>;
}

function EventCountdown({ event, target, now, underway }: { event: WeddingEventView; target: number; now: number; underway: boolean }) {
  const remaining = Math.max(0, target - now);
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return <section className="events-countdown" aria-label={underway ? "Current event countdown" : "Next event countdown"}>
    <div className="events-countdown-copy"><p className="eyebrow">{underway ? "Happening now" : "Coming up next"}</p><h2 className="editorial">{event.name}</h2><p>{underway ? "Time remaining in this celebration" : `Starts ${dateLabel(event.date)} · ${formatTime(event.startTime)} ${timeZoneLabel(event.timeZone, event.date)}`}</p></div>
    <div className="events-countdown-clock" aria-live="off"><CountdownUnit value={days} label="days"/><span>:</span><CountdownUnit value={hours} label="hours"/><span>:</span><CountdownUnit value={minutes} label="minutes"/><span>:</span><CountdownUnit value={seconds} label="seconds"/></div>
  </section>;
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return <span className="events-countdown-unit"><strong>{String(value).padStart(2, "0")}</strong><small>{label}</small></span>;
}

function EventsCalendar({ events, onSelect }: { events: WeddingEventView[]; onSelect?: (event: WeddingEventView) => void }) {
  const [month, setMonth] = useState(events[0]?.date.slice(0, 7) ?? "");
  const [year, monthNumber] = month.split("-").map(Number);
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const title = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
  function shiftMonth(delta: number) {
    const next = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    setMonth(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return <section className="events-calendar-view" aria-label="Wedding event calendar">
    <header><button aria-label="Previous month" onClick={() => shiftMonth(-1)}>‹</button><h2 className="editorial">{title}</h2><button aria-label="Next month" onClick={() => shiftMonth(1)}>›</button></header>
    <div className="events-calendar-grid">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <strong className="events-calendar-weekday" key={day}>{day}</strong>)}{Array.from({ length: firstWeekday }, (_, index) => <span className="events-calendar-blank" key={`blank-${index}`}/>)}{Array.from({ length: dayCount }, (_, index) => {
      const date = `${month}-${String(index + 1).padStart(2, "0")}`;
      const dayEvents = events.filter((event) => event.date === date);
      return <div className="events-calendar-day" key={date}><span>{index + 1}</span>{dayEvents.map((event) => onSelect ? <button key={event.id} title={`${event.name} · ${formatTime(event.startTime)}`} onClick={() => onSelect(event)}>{event.name}</button> : <span className="events-calendar-event" key={event.id}>{event.name}</span>)}</div>;
    })}</div>
  </section>;
}

function EventCard({ event, canManage, archived, onEdit, onArchive, onRestore, onDelete }: { event: WeddingEventView; canManage: boolean; archived: boolean; onEdit: () => void; onArchive: () => void; onRestore: () => void; onDelete: () => void }) {
  return <article className="wedding-event-card"><div className="wedding-event-date"><span>{dateLabel(event.date)}</span><strong>{event.name}</strong><span className="events-type-chip">{event.eventType === "CEREMONY" ? "Ceremony" : "Custom"}</span></div><div className="wedding-event-details">{event.description && <p>{event.description}</p>}<span><Clock3 size={15}/>{formatTime(event.startTime)}{event.endTime ? ` – ${formatTime(event.endTime)}` : ""} · {timeZoneLabel(event.timeZone, event.date)}</span>{(event.venue || event.address) && <span><MapPin size={15}/>{[event.venue, event.address].filter(Boolean).join(" · ")}</span>}{event.dressCode && <small>Dress code: {event.dressCode}</small>}</div>{canManage && <div className="wedding-event-actions">{archived ? <><button onClick={onRestore}>Restore</button><button className="delete-event-action" onClick={onDelete}>Delete</button></> : <><button onClick={onEdit}>Edit</button><button onClick={onArchive}>Archive</button></>}</div>}</article>;
}

function EventDialog({ event, busy, error, onClose, onSave }: { event: WeddingEventView | null; busy: boolean; error: string; onClose: () => void; onSave: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>(event ? { name: event.name, eventType: event.eventType, date: event.date, startTime: event.startTime, endTime: event.endTime, timeZone: event.timeZone, venue: event.venue, address: event.address, description: event.description, dressCode: event.dressCode } : blankDraft());
  const update = (key: keyof Draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  return <div className="events-modal-backdrop" role="presentation"><form className="events-form-modal" role="dialog" aria-modal="true" aria-labelledby="event-form-title" onSubmit={(e) => { e.preventDefault(); onSave(draft); }}>
    <div className="events-modal-heading"><div><p className="eyebrow">Event Management</p><h2 className="editorial" id="event-form-title">{event ? "Edit Event" : "Create Event"}</h2></div><button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button></div>
    <div className="events-form-grid"><label className="span-two">Event Name<input required minLength={2} maxLength={120} value={draft.name} onChange={(e) => update("name", e.target.value)}/></label><label>Event Type<select value={draft.eventType} onChange={(e) => update("eventType", e.target.value)}><option value="CEREMONY">Ceremony</option><option value="CUSTOM">Custom</option></select></label><label>Date<input required type="date" value={draft.date} onChange={(e) => update("date", e.target.value)}/></label><label>Start Time<input required type="time" value={draft.startTime} onChange={(e) => update("startTime", e.target.value)}/></label><label>End Time<input type="time" value={draft.endTime} onChange={(e) => update("endTime", e.target.value)}/></label><label className="span-two">Time Zone (IANA)<input required value={draft.timeZone} onChange={(e) => update("timeZone", e.target.value)} placeholder="Asia/Kolkata"/><small>Times stay in this local wedding time zone.</small></label><label>Venue Name<input maxLength={160} value={draft.venue} onChange={(e) => update("venue", e.target.value)}/></label><label>Dress Code<input maxLength={160} value={draft.dressCode} onChange={(e) => update("dressCode", e.target.value)}/></label><label className="span-two">Full Address<input maxLength={300} value={draft.address} onChange={(e) => update("address", e.target.value)}/></label><label className="span-two">Description<textarea rows={3} maxLength={1200} value={draft.description} onChange={(e) => update("description", e.target.value)}/></label></div>
    {error && <p className="events-message error" role="alert">{error}</p>}<div className="events-modal-actions"><button className="events-secondary-button" type="button" onClick={onClose}>Cancel</button><button className="events-primary-button" disabled={busy} type="submit">{busy ? "Saving…" : "Save Event"}</button></div>
  </form></div>;
}
