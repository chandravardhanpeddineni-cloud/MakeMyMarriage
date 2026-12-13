"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Plus, UsersRound, Mail, Phone, Eye, Pencil, Trash2, X, UserRound, CalendarDays, Link2, Check } from "lucide-react";

type Rsvp = "PENDING" | "ACCEPTED" | "DECLINED";
type Guest = { id: string; name: string; email: string; phone: string; maxPartySize: number; eventIds: string[]; eventNames: string[]; notes: string; rsvpStatus: Rsvp; rsvpPartySize: number | null; rsvpMessage: string; rsvpRespondedAt: string };
type EventItem = { id: string; name: string; date: string; archived: boolean };
type Draft = Omit<Guest, "id" | "eventNames" | "rsvpPartySize" | "rsvpMessage" | "rsvpRespondedAt">;
type Props = { guests: Guest[]; events: EventItem[]; role: string };

const canManageRole = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);
const rsvpText: Record<Rsvp, string> = { PENDING: "Pending", ACCEPTED: "Accepted", DECLINED: "Declined" };
const dateLabel = (date: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const emptyDraft = (): Draft => ({ name: "", email: "", phone: "", maxPartySize: 1, eventIds: [], notes: "", rsvpStatus: "PENDING" });

export function GuestWorkspace({ guests: initialGuests, events, role }: Props) {
  const [guests, setGuests] = useState(initialGuests);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [rsvpFilter, setRsvpFilter] = useState("ALL");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [selected, setSelected] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sharingGuestId, setSharingGuestId] = useState("");
  const [copiedGuestId, setCopiedGuestId] = useState("");
  const canManage = canManageRole(role);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  useEffect(() => {
    if (!copiedGuestId) return;
    const timeout = window.setTimeout(() => setCopiedGuestId(""), 2500);
    return () => window.clearTimeout(timeout);
  }, [copiedGuestId]);

  const filtered = useMemo(() => guests.filter((guest) => {
    const text = `${guest.name} ${guest.email} ${guest.phone} ${guest.notes}`.toLowerCase();
    const matchesSearch = !search.trim() || text.includes(search.trim().toLowerCase());
    const matchesEvent = eventFilter === "ALL" || (eventFilter === "GENERAL" ? guest.eventIds.length === 0 : guest.eventIds.includes(eventFilter));
    const matchesRsvp = rsvpFilter === "ALL" || guest.rsvpStatus === rsvpFilter;
    return matchesSearch && matchesEvent && matchesRsvp;
  }), [guests, search, eventFilter, rsvpFilter]);

  async function refreshGuests() {
    const response = await fetch("/api/v1/weddings/guests", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message ?? "Could not reload guests.");
    setGuests(result.data.guests as Guest[]);
  }

  async function saveGuest(draft: Draft) {
    setBusy(true); setError("");
    try {
      const response = await fetch(editing ? `/api/v1/weddings/guests/${editing.id}` : "/api/v1/weddings/guests", {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save guest.");
      await refreshGuests(); setCreating(false); setEditing(null); setNotice(editing ? "Guest updated." : "Guest added.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save guest."); }
    finally { setBusy(false); }
  }

  async function deleteGuest(guest: Guest) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/guests/${guest.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete guest.");
      setGuests((items) => items.filter((item) => item.id !== guest.id)); setDeleting(null); setSelected(null); setNotice("Guest deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete guest."); }
    finally { setBusy(false); }
  }

  async function copyInvitationLink(guest: Guest) {
    setSharingGuestId(guest.id); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/guests/${guest.id}/invitation-link`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not create an invitation link.");
      const invitationUrl = new URL(`/rsvp/${result.data.token}`, window.location.origin).toString();
      await navigator.clipboard.writeText(invitationUrl);
      setCopiedGuestId(guest.id); setNotice("Invitation link copied.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not copy this invitation link."); }
    finally { setSharingGuestId(""); }
  }

  const clearFilters = () => { setSearch(""); setEventFilter("ALL"); setRsvpFilter("ALL"); };

  return <section className="guest-workspace">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Wedding guest list</p><h1 className="editorial">Guest Directory</h1><p>Organize invited guests, family groups, and event attendance.</p></div>{canManage && <button className="events-primary-button" onClick={() => { setError(""); setCreating(true); }}><Plus size={18}/>Add Guest</button>}</div>
    <div className="guest-summary-strip"><span><UsersRound size={18}/><strong>{guests.length}</strong>{guests.length === 1 ? "guest record" : "guest records"}</span><span>Up to {guests.reduce((sum, guest) => sum + guest.maxPartySize, 0)} invited seats</span></div>
    <div className="guest-filter-toolbar"><label className="guest-search"><Search size={17}/><input aria-label="Search guests" placeholder="Search by name, email, phone, or notes…" value={search} onChange={(event) => setSearch(event.target.value)}/></label><label>Event<select value={eventFilter} onChange={(event) => setEventFilter(event.target.value)}><option value="ALL">All events</option><option value="GENERAL">No event assigned</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}{event.archived ? " · Archived" : ""}</option>)}</select></label><label>RSVP Status<select value={rsvpFilter} onChange={(event) => setRsvpFilter(event.target.value)}><option value="ALL">All statuses</option><option value="PENDING">Pending</option><option value="ACCEPTED">Accepted</option><option value="DECLINED">Declined</option></select></label></div>
    {(notice || error) && <p className={error ? "events-message error" : "events-message task-toast"} role={error ? "alert" : "status"}>{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss"><X size={15}/></button></p>}
    {!filtered.length ? <div className="guest-empty-state"><UsersRound size={31}/><h2 className="editorial">{guests.length ? "No guests match your current filters." : "No guests added yet"}</h2><p>{guests.length ? "Try adjusting your search or clearing the event and RSVP filters." : "Add individual guests or family groups to start organizing your celebration."}</p>{guests.length ? <button className="events-secondary-button" onClick={clearFilters}>Clear filters</button> : canManage && <button className="events-primary-button" onClick={() => setCreating(true)}><Plus size={17}/>Add Guest</button>}</div>
      : <><p className="guest-list-count">{filtered.length} {filtered.length === 1 ? "guest record" : "guest records"}</p><div className="guest-card-list">{filtered.map((guest) => <GuestCard key={guest.id} guest={guest} canManage={canManage} sharing={sharingGuestId === guest.id} copied={copiedGuestId === guest.id} onShare={() => copyInvitationLink(guest)} onView={() => setSelected(guest)} onEdit={() => { setError(""); setEditing(guest); }} onDelete={() => setDeleting(guest)}/>)}</div></>}
    {(creating || editing) && <GuestDialog guest={editing} events={events} busy={busy} error={error} onClose={() => { setCreating(false); setEditing(null); setError(""); }} onSave={saveGuest}/>}
    {selected && <GuestDetails guest={selected} canManage={canManage} onClose={() => setSelected(null)} onEdit={() => { setEditing(selected); setSelected(null); }} onDelete={() => setDeleting(selected)}/>}
    {deleting && <div className="events-modal-backdrop"><section className="events-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="guest-delete-title"><p className="eyebrow">Guest Management</p><h2 className="editorial" id="guest-delete-title">Delete “{deleting.name}”?</h2><p>This guest or family-group record will be permanently removed from this wedding workspace.</p>{error && <p className="events-message error" role="alert">{error}</p>}<div><button className="events-secondary-button" onClick={() => { setDeleting(null); setError(""); }}>Cancel</button><button className="events-danger-button" disabled={busy} onClick={() => deleteGuest(deleting)}>Delete Guest</button></div></section></div>}
  </section>;
}

function GuestCard({ guest, canManage, sharing, copied, onShare, onView, onEdit, onDelete }: { guest: Guest; canManage: boolean; sharing: boolean; copied: boolean; onShare: () => void; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return <article className="guest-card"><div className="guest-card-avatar"><UserRound size={19}/></div><div className="guest-card-main"><div className="guest-card-title"><h2 className="editorial">{guest.name}</h2><span className={`guest-rsvp-badge ${guest.rsvpStatus.toLowerCase()}`}>{rsvpText[guest.rsvpStatus]}</span>{guest.rsvpStatus === "ACCEPTED" && guest.rsvpPartySize && <span className="guest-attending-count">{guest.rsvpPartySize} attending</span>}</div><div className="guest-contact-row">{guest.email && <span><Mail size={14}/>{guest.email}</span>}{guest.phone && <span><Phone size={14}/>{guest.phone}</span>}</div><div className="guest-event-tags"><strong>Max party: {guest.maxPartySize}</strong>{guest.eventNames.length ? guest.eventNames.map((name) => <span key={name}>{name}</span>) : <span>No specific events</span>}</div>{guest.notes && <p className="guest-notes-preview">{guest.notes}</p>}</div><div className="guest-card-actions"><button onClick={onView}><Eye size={15}/><span>View</span></button>{canManage && <><button disabled={sharing} onClick={onShare}>{copied ? <Check size={15}/> : <Link2 size={15}/>}<span>{copied ? "Link copied" : sharing ? "Preparing…" : "Copy link"}</span></button><button onClick={onEdit}><Pencil size={15}/><span>Edit</span></button><button className="guest-delete-action" onClick={onDelete}><Trash2 size={15}/><span>Delete</span></button></>}</div></article>;
}

function GuestDialog({ guest, events, busy, error, onClose, onSave }: { guest: Guest | null; events: EventItem[]; busy: boolean; error: string; onClose: () => void; onSave: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>(guest ? { name: guest.name, email: guest.email, phone: guest.phone, maxPartySize: guest.maxPartySize, eventIds: guest.eventIds, notes: guest.notes, rsvpStatus: guest.rsvpStatus } : emptyDraft());
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const toggleEvent = (eventId: string) => update("eventIds", draft.eventIds.includes(eventId) ? draft.eventIds.filter((id) => id !== eventId) : [...draft.eventIds, eventId]);
  return <div className="events-modal-backdrop"><form className="events-form-modal guest-form-modal" role="dialog" aria-modal="true" aria-labelledby="guest-form-title" onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
    <div className="events-modal-heading"><div><p className="eyebrow">Guest Management</p><h2 className="editorial" id="guest-form-title">{guest ? "Edit Guest" : "Add Guest"}</h2></div><button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button></div>
    <div className="events-form-grid"><label className="span-two">Guest or Family Group Name<input required minLength={2} maxLength={160} value={draft.name} onChange={(event) => update("name", event.target.value)}/><small>Enter an individual’s full name or a household title.</small></label><label>Email (optional)<input type="email" maxLength={254} value={draft.email} onChange={(event) => update("email", event.target.value)}/></label><label>Phone (optional)<input type="tel" maxLength={32} value={draft.phone} onChange={(event) => update("phone", event.target.value)}/></label><label>Maximum Party Size<input required type="number" min={1} max={50} step={1} value={draft.maxPartySize} onChange={(event) => update("maxPartySize", Number(event.target.value))}/></label><label>RSVP Status<select value={draft.rsvpStatus} onChange={(event) => update("rsvpStatus", event.target.value as Rsvp)}><option value="PENDING">Pending</option><option value="ACCEPTED">Accepted</option><option value="DECLINED">Declined</option></select>{!guest && <small>New guest records start as Pending.</small>}</label><fieldset className="guest-event-select span-two"><legend>Invited Events <span>(optional — select any or none)</span></legend>{events.length ? <div>{events.map((item) => <label key={item.id}><input type="checkbox" checked={draft.eventIds.includes(item.id)} onChange={() => toggleEvent(item.id)}/><span>{item.name}{item.archived ? " · Archived" : ""}</span><small>{dateLabel(item.date)}</small></label>)}</div> : <p>No wedding events exist yet. You can add events later.</p>}</fieldset><label className="span-two">Notes (optional)<textarea rows={3} maxLength={1200} value={draft.notes} onChange={(event) => update("notes", event.target.value)}/></label></div>
    {error && <p className="events-message error" role="alert">{error}</p>}<div className="events-modal-actions"><button className="events-secondary-button" type="button" onClick={onClose}>Cancel</button><button className="events-primary-button" disabled={busy} type="submit">{busy ? "Saving…" : "Save Guest"}</button></div>
  </form></div>;
}

function GuestDetails({ guest, canManage, onClose, onEdit, onDelete }: { guest: Guest; canManage: boolean; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  return <div className="events-modal-backdrop"><section className="events-form-modal guest-details-modal" role="dialog" aria-modal="true" aria-labelledby="guest-details-title"><div className="events-modal-heading"><div><p className="eyebrow">Guest Details</p><h2 className="editorial" id="guest-details-title">{guest.name}</h2></div><button aria-label="Close" onClick={onClose}><X size={20}/></button></div><span className={`guest-rsvp-badge ${guest.rsvpStatus.toLowerCase()}`}>{rsvpText[guest.rsvpStatus]}</span><div className="guest-details-grid"><section><h3>Contact</h3>{guest.email && <p><Mail size={16}/>{guest.email}</p>}{guest.phone && <p><Phone size={16}/>{guest.phone}</p>}{!guest.email && !guest.phone && <p>No contact details provided.</p>}</section><section><h3>Maximum Party Size</h3><p><UsersRound size={16}/>{guest.maxPartySize} {guest.maxPartySize === 1 ? "guest" : "guests"}</p></section>{guest.rsvpStatus !== "PENDING" && <section><h3>Response</h3><p>{guest.rsvpStatus === "ACCEPTED" ? `${guest.rsvpPartySize ?? "No headcount"} attending` : "Unable to attend"}</p>{guest.rsvpRespondedAt && <small>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(guest.rsvpRespondedAt))}</small>}{guest.rsvpMessage && <blockquote>{guest.rsvpMessage}</blockquote>}</section>}<section><h3>Invited Events</h3>{guest.eventNames.length ? guest.eventNames.map((name) => <span className="guest-detail-event" key={name}><CalendarDays size={14}/>{name}</span>) : <p>Not assigned to a specific event.</p>}</section><section><h3>Notes</h3><p>{guest.notes || "No notes added."}</p></section></div><div className="events-modal-actions">{canManage && <><button className="events-danger-button guest-detail-delete" onClick={onDelete}><Trash2 size={15}/>Delete</button><button className="events-secondary-button" onClick={onEdit}><Pencil size={15}/>Edit</button></>}<button className="events-primary-button" onClick={onClose}>Close</button></div></section></div>;
}
