"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Copy, Search, UsersRound } from "lucide-react";

type RsvpStatus = "PENDING" | "ACCEPTED" | "DECLINED";
type Guest = {
  id: string;
  name: string;
  email: string;
  maxPartySize: number;
  eventNames: string[];
  rsvpStatus: RsvpStatus;
  rsvpPartySize: number | null;
  rsvpRespondedAt: string;
};

const statusLabels: Record<RsvpStatus, string> = { PENDING: "Awaiting reply", ACCEPTED: "Attending", DECLINED: "Declined" };
const canManageRole = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);

function responseDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value));
}

export function InvitationsWorkspace({ guests, role }: { guests: Guest[]; role: string }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | RsvpStatus>("ALL");
  const [sharingId, setSharingId] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const canShare = canManageRole(role);

  const acceptedCount = guests.filter((guest) => guest.rsvpStatus === "ACCEPTED").length;
  const attendingPeople = guests.reduce((sum, guest) => sum + (guest.rsvpStatus === "ACCEPTED" ? guest.rsvpPartySize ?? 0 : 0), 0);
  const pendingCount = guests.filter((guest) => guest.rsvpStatus === "PENDING").length;
  const declinedCount = guests.filter((guest) => guest.rsvpStatus === "DECLINED").length;
  const visibleGuests = useMemo(() => guests.filter((guest) => {
    const term = query.trim().toLowerCase();
    const matchesText = !term || `${guest.name} ${guest.email} ${guest.eventNames.join(" ")}`.toLowerCase().includes(term);
    return matchesText && (statusFilter === "ALL" || guest.rsvpStatus === statusFilter);
  }), [guests, query, statusFilter]);

  async function copyRsvpLink(guest: Guest) {
    setSharingId(guest.id);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/v1/weddings/guests/${guest.id}/invitation-link`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not create an RSVP link.");
      const link = new URL(`/rsvp/${result.data.token}`, window.location.origin).toString();
      await navigator.clipboard.writeText(link);
      setCopiedId(guest.id);
      setMessage(`RSVP link copied for ${guest.name}.`);
      window.setTimeout(() => setCopiedId((current) => current === guest.id ? "" : current), 2500);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not copy this RSVP link.");
    } finally {
      setSharingId("");
    }
  }

  return <section className="invitation-workspace">
    <div className="dashboard-page-heading">
      <div><p className="eyebrow">Guest experience</p><h1 className="editorial">Guest Invitations</h1><p>Share a private RSVP link with each guest and follow their responses here.</p></div>
      <Link className="events-secondary-button" href="/dashboard/guests">Manage guest list</Link>
    </div>

    <div className="invitation-live-summary">
      <article><span>Guest records</span><strong className="editorial">{guests.length}</strong><small>Each record can have a private RSVP link</small></article>
      <article><span>Attending</span><strong className="editorial">{acceptedCount}</strong><small>{attendingPeople} confirmed {attendingPeople === 1 ? "seat" : "seats"}</small></article>
      <article><span>Awaiting reply</span><strong className="editorial">{pendingCount}</strong><small>Guest records still pending</small></article>
      <article><span>Declined</span><strong className="editorial">{declinedCount}</strong><small>Responses received</small></article>
    </div>

    {(message || error) && <p className={error ? "events-message error" : "events-message task-toast"} role={error ? "alert" : "status"}>{error || message}</p>}

    <div className="invitation-live-toolbar">
      <label><Search size={17}/><input aria-label="Search invitations" placeholder="Search guests, email, or event…" value={query} onChange={(event) => setQuery(event.target.value)}/></label>
      <label>RSVP status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "ALL" | RsvpStatus)}><option value="ALL">All responses</option><option value="PENDING">Awaiting reply</option><option value="ACCEPTED">Attending</option><option value="DECLINED">Declined</option></select></label>
    </div>

    {!guests.length ? <div className="invitation-live-empty"><UsersRound size={28}/><h2 className="editorial">Add guests before sharing invitations</h2><p>Guest invitation links are created from saved guest records. Add your guests, then share their RSVP links here.</p><Link className="events-primary-button" href="/dashboard/guests">Go to Guest Directory</Link></div>
      : !visibleGuests.length ? <div className="invitation-live-empty"><h2 className="editorial">No guests match these filters</h2><p>Try another name, event, or RSVP status.</p><button className="events-secondary-button" onClick={() => { setQuery(""); setStatusFilter("ALL"); }}>Clear filters</button></div>
        : <div className="invitation-live-list">{visibleGuests.map((guest) => <article key={guest.id}>
          <div className="invitation-live-person"><span className="invitation-live-avatar"><UsersRound size={18}/></span><div><h2>{guest.name}</h2><p>{guest.email || "No email on file"}</p><small>{guest.eventNames.length ? guest.eventNames.join(" · ") : "No specific events assigned"}</small></div></div>
          <div className="invitation-live-response"><span className={`guest-rsvp-badge ${guest.rsvpStatus.toLowerCase()}`}>{statusLabels[guest.rsvpStatus]}</span>{guest.rsvpStatus === "ACCEPTED" && <strong>{guest.rsvpPartySize === null ? "Headcount not submitted" : `${guest.rsvpPartySize} attending`}</strong>}{guest.rsvpRespondedAt && <small>Replied {responseDate(guest.rsvpRespondedAt)}</small>}</div>
          {canShare ? <button className="invitation-copy-button" disabled={sharingId === guest.id} onClick={() => void copyRsvpLink(guest)}>{copiedId === guest.id ? <Check size={16}/> : <Copy size={16}/>} {sharingId === guest.id ? "Preparing…" : copiedId === guest.id ? "Copied" : "Copy RSVP link"}</button> : <span className="invitation-readonly-note">Ask an Admin or Manager to share a link</span>}
        </article>)}</div>}

    <p className="invitation-live-note">Guest links open a public invitation page without requiring an account. Workspace member invitations are managed separately on the <Link href="/dashboard/members">Members page</Link>.</p>
  </section>;
}
