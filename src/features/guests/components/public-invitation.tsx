"use client";

import Image from "next/image";
import { useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, MapPin, UsersRound } from "lucide-react";
import type { getPublicGuestInvitation } from "@/features/guests/services/public-invitation-service";
import { localDateTimeInstant } from "@/lib/date-time";

type Invitation = NonNullable<Awaited<ReturnType<typeof getPublicGuestInvitation>>>;
type Response = "ACCEPTED" | "DECLINED" | "";
const dateLabel = (date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const clockLabel = (date: string, time: string, zone: string) => {
  const instant = localDateTimeInstant(date, time, zone);
  return instant ? new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: zone }).format(instant) : time;
};
const zoneLabel = (date: string, zone: string) => new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(`${date}T12:00:00Z`)).find((part) => part.type === "timeZoneName")?.value ?? zone;

export function PublicInvitation({ invitation, token }: { invitation: Invitation | null; token: string }) {
  const [response, setResponse] = useState<Response>(invitation?.rsvp.response === "ACCEPTED" || invitation?.rsvp.response === "DECLINED" ? invitation.rsvp.response : "");
  const [partySize, setPartySize] = useState(String(invitation?.rsvp.partySize ?? 1));
  const [message, setMessage] = useState(invitation?.rsvp.message ?? "");
  const [saved, setSaved] = useState(Boolean(invitation?.rsvp.respondedAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!invitation) return <main className="public-invitation-page"><div className="public-invitation-brand">Make My Marriage</div><section className="public-invitation-unavailable"><span aria-hidden="true">↗</span><p className="eyebrow">Private invitation</p><h1 className="editorial">This invitation link is unavailable</h1><p>Please contact your hosts for a new invitation link.</p></section></main>;
  const validInvitation = invitation;

  async function submitRsvp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!response) { setError("Please choose whether you will be attending."); return; }
    const headcount = Number(partySize);
    if (response === "ACCEPTED" && (!Number.isInteger(headcount) || headcount < 1 || headcount > validInvitation.maxPartySize)) {
      setError(`Please enter between 1 and ${validInvitation.maxPartySize} guests.`);
      return;
    }
    setSaving(true);
    try {
      const result = await fetch(`/api/v1/public/guests/${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, ...(response === "ACCEPTED" ? { partySize: headcount } : {}), message }),
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error?.message ?? "We could not save your RSVP. Please try again.");
      setSaved(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We could not save your RSVP. Please try again."); }
    finally { setSaving(false); }
  }

  return <main className="public-invitation-page">
    <div className="public-invitation-brand">Make My Marriage</div>
    <div className="public-invitation-container">
      <div className="public-invitation-hero-image"><Image src="/images/marketing/reception-evening.jpg" alt="An evening wedding celebration" fill priority sizes="(max-width: 720px) 100vw, 1100px"/></div>
      <section className="public-invitation-intro"><p className="eyebrow">You are invited to celebrate</p><h1 className="editorial">{invitation.coupleName}</h1><p className="public-wedding-date">{invitation.weddingDate ? dateLabel(invitation.weddingDate) : ""}{invitation.weddingDate && invitation.weddingLocation ? " · " : ""}{invitation.weddingLocation}</p><div className="public-invitation-divider"/><p className="public-welcome">Dear {invitation.guestName}, we would be honored to have you join us as we begin our new chapter together.</p></section>
      <section className="public-invited-events"><div className="public-section-heading"><h2 className="editorial">Your Celebration Schedule</h2><span>{invitation.events.length} {invitation.events.length === 1 ? "Event" : "Events"}</span></div>{invitation.events.length ? <div className="public-event-list">{invitation.events.map((item) => <article className="public-event-card" key={`${item.name}-${item.date}`}><div><span className="public-event-dot"/><h3 className="editorial">{item.name}</h3><p><CalendarDays size={16}/>{dateLabel(item.date, { day: "numeric", month: "short", year: "numeric" })}<span>·</span><Clock3 size={16}/>{clockLabel(item.date, item.startTime, item.timeZone)}{item.endTime ? ` – ${clockLabel(item.date, item.endTime, item.timeZone)}` : ""} {zoneLabel(item.date, item.timeZone)}</p></div>{(item.venue || item.address) && <p className="public-event-location"><MapPin size={16}/>{[item.venue, item.address].filter(Boolean).join(", ")}</p>}</article>)}</div> : <p className="public-no-events">Your hosts haven’t added event schedule details to this invitation yet. Please contact them if you need more information.</p>}</section>
      <section className="public-rsvp-panel"><div className="public-section-heading"><div><h2 className="editorial">Kindly Reply</h2><p>Please let us know if you will be able to join us.</p></div>{saved && <span className="public-saved-badge"><CheckCircle2 size={16}/>Response saved</span>}</div>
        {saved && <div className="public-response-summary"><strong>Thank you, {invitation.guestName}</strong><span>{response === "ACCEPTED" ? `Accept with pleasure · ${partySize} ${Number(partySize) === 1 ? "guest" : "guests"} attending` : "Regretfully decline · Sending our warmest wishes from afar"}</span>{message && <p>“{message}”</p>}<small>You can update your response using this same invitation link.</small></div>}
        <form className="public-rsvp-form" onSubmit={submitRsvp}>
          <fieldset><legend>Attendance Response</legend><div className="public-response-options"><button type="button" aria-pressed={response === "ACCEPTED"} className={response === "ACCEPTED" ? "selected" : ""} onClick={() => { setResponse("ACCEPTED"); setSaved(false); }}><CheckCircle2 size={19}/><span><strong>Accept with pleasure</strong><small>We will be there to celebrate</small></span></button><button type="button" aria-pressed={response === "DECLINED"} className={response === "DECLINED" ? "selected" : ""} onClick={() => { setResponse("DECLINED"); setSaved(false); }}><span className="public-radio-dot"/><span><strong>Regretfully decline</strong><small>Sending our warmest wishes from afar</small></span></button></div></fieldset>
          {response === "ACCEPTED" && <label className="public-party-size"><span>Number of Guests Attending</span><div><UsersRound size={18}/><input type="number" min={1} max={invitation.maxPartySize} step={1} required value={partySize} onChange={(event) => { setPartySize(event.target.value); setSaved(false); }}/></div><small>Please enter between 1 and {invitation.maxPartySize} {invitation.maxPartySize === 1 ? "guest" : "guests"} (your invited party size).</small></label>}
          <label className="public-message-label">Message to the Couple <span>(Optional)</span><textarea rows={4} maxLength={1000} placeholder="Share a note, dietary preference, or warm wishes…" value={message} onChange={(event) => { setMessage(event.target.value); setSaved(false); }}/></label>
          {error && <p className="public-rsvp-error" role="alert">{error}</p>}
          <button className="public-save-rsvp" type="submit" disabled={saving}>{saving ? "Saving your RSVP…" : saved ? "Update RSVP" : "Save RSVP"}</button>
          <p className="public-rsvp-note">You can return to this same invitation link anytime later to update your response.</p>
        </form>
      </section>
    </div>
    <footer className="public-invitation-footer">Make My Marriage · Private invitation</footer>
  </main>;
}
