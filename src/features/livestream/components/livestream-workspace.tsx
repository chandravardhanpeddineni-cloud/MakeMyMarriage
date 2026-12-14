"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Eye, EyeOff, Pencil, Play, Radio, X } from "lucide-react";
import { youtubeVideoIdFromUrl } from "@/features/livestream/schemas";

type Stream = { title: string; youtubeVideoId: string; youtubeUrl: string; eventId: string; visible: boolean };
type EventOption = { id: string; name: string; date: string; startTime: string; archived?: boolean };
type Draft = { title: string; youtubeUrl: string; eventId: string; visible: boolean };
const emptyDraft = (): Draft => ({ title: "", youtubeUrl: "", eventId: "", visible: false });
const manageRole = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);
const dateLabel = (date: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

function Player({ videoId, title }: { videoId: string; title: string }) {
  return <div className="livestream-player-frame"><iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /><div className="livestream-player-fallback"><p>This broadcast may be private, removed, or restricted from embedding.</p><a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">Open on YouTube <ExternalLink size={14}/></a></div></div>;
}

export function LivestreamWorkspace({ initialStream, events, role, slug }: { initialStream: Stream | null; events: EventOption[]; role: string; slug: string }) {
  const [stream, setStream] = useState(initialStream);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canManage = manageRole(role);
  const event = stream?.eventId ? events.find((item) => item.id === stream.eventId) : null;
  const previewId = youtubeVideoIdFromUrl(draft.youtubeUrl);

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 4000); return () => window.clearTimeout(timer); }, [notice]);

  function openEditor() {
    setDraft(stream ? { title: stream.title, youtubeUrl: stream.youtubeUrl, eventId: stream.eventId, visible: stream.visible } : emptyDraft());
    setError("");
    setEditing(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/weddings/livestream", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save livestream settings.");
      setStream(result.data.livestream as Stream);
      setEditing(false);
      setNotice("Livestream settings updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save livestream settings.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="livestream-workspace">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Guest access</p><h1 className="editorial">Livestream</h1><p>Embed an existing YouTube broadcast for guests who cannot attend in person.</p></div>{canManage && stream && <button className="events-secondary-button" onClick={openEditor}><Pencil size={16}/>Edit livestream</button>}</div>
    <p className="livestream-disclaimer"><Radio size={17}/> Make My Marriage embeds a YouTube stream and does not host or operate the broadcast.</p>
    {notice && <p className="livestream-notice" role="status">{notice}</p>}

    {stream ? <div className="livestream-configured">
      <article className="livestream-summary-card"><div className="livestream-summary-heading"><span className="livestream-youtube-mark"><Play size={17} fill="currentColor"/></span><div><p className="eyebrow">YouTube livestream</p><h2>{stream.title}</h2></div><span className={`livestream-visibility ${stream.visible ? "is-visible" : "is-hidden"}`}>{stream.visible ? <Eye size={14}/> : <EyeOff size={14}/>} {stream.visible ? "Visible on Wedding Website" : "Hidden from Wedding Website"}</span></div>
        {event && <p className="livestream-linked-event"><strong>{event.name}</strong><span>{dateLabel(event.date)} · {event.startTime}</span></p>}
        {canManage && stream.visible && <a className="livestream-public-link" href={`/w/${slug}`} target="_blank" rel="noreferrer">Open public wedding page <ExternalLink size={15}/></a>}
      </article>
      <article className="livestream-preview-card"><div className="livestream-preview-heading"><div><h2>Embed preview</h2><p>{stream.visible ? "This stream is enabled for your public wedding page." : "The stream is hidden from guests until you enable it."}</p></div><span>16:9</span></div>{stream.visible ? <Player videoId={stream.youtubeVideoId} title={stream.title}/> : <div className="livestream-hidden-preview"><EyeOff size={22}/><p>Guest playback is turned off</p><span>Enable “Show on public wedding website” to make the stream available to guests.</span></div>}</article>
    </div> : <div className="livestream-empty"><span><Radio size={25}/></span><h2>No livestream configured</h2><p>Embed an existing YouTube livestream so guests who cannot attend in person can watch the celebration.</p>{canManage && <button className="events-primary-button" onClick={openEditor}><Play size={16}/>Add livestream</button>}</div>}

    {!canManage && stream && <p className="livestream-readonly-note">You can view these livestream settings. Ask a wedding Admin or Manager to make changes.</p>}

    {editing && <div className="livestream-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditing(false); }}><section className="livestream-editor" role="dialog" aria-modal="true" aria-labelledby="livestream-editor-title"><button className="livestream-close" aria-label="Close" onClick={() => setEditing(false)}><X size={19}/></button><div className="livestream-editor-main"><div className="livestream-editor-breadcrumb"><button onClick={() => setEditing(false)}>Livestream</button><span>›</span><span>Add &amp; Manage Livestream</span></div><p className="eyebrow">Stream settings</p><h2 id="livestream-editor-title">{stream ? "Edit livestream" : "Add livestream"}</h2><form className="livestream-form" onSubmit={save}>
        <label>Stream title<input required minLength={2} maxLength={120} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="e.g., Aditi & Rahul — Wedding Ceremony" autoFocus/></label>
        <label>YouTube URL<input required type="url" maxLength={500} value={draft.youtubeUrl} onChange={(event) => setDraft((current) => ({ ...current, youtubeUrl: event.target.value }))} placeholder="https://www.youtube.com/live/…" aria-invalid={Boolean(draft.youtubeUrl && !previewId)}/>{draft.youtubeUrl && !previewId && <small className="livestream-field-error">Enter a valid YouTube watch, live, or share URL.</small>}<small>Use a YouTube livestream or watch link. Unlisted broadcasts work as long as YouTube allows embedding.</small></label>
        <label>Associated wedding event <span className="livestream-optional">Optional</span><select value={draft.eventId} onChange={(event) => setDraft((current) => ({ ...current, eventId: event.target.value }))}><option value="">No linked event</option>{events.map((item) => <option key={item.id} value={item.id}>{item.name} · {dateLabel(item.date)}{item.archived ? " (archived)" : ""}</option>)}</select></label>
        <label className="livestream-toggle"><input type="checkbox" checked={draft.visible} onChange={(event) => setDraft((current) => ({ ...current, visible: event.target.checked }))}/><span><strong>Show on public wedding website</strong><small>Guests visiting your wedding page can watch this stream.</small></span></label>
        <p className="livestream-form-info"><strong>ⓘ</strong> Make My Marriage embeds a YouTube stream and does not host or operate the broadcast.</p>
        {error && <p className="livestream-error" role="alert">{error}</p>}
        <div className="livestream-form-actions"><button type="button" className="events-secondary-button" disabled={busy} onClick={() => setEditing(false)}>Cancel</button><button className="events-primary-button" disabled={busy}>{busy ? "Saving…" : "Save livestream"}</button></div>
      </form></div><aside className="livestream-editor-preview"><p className="eyebrow">Live preview</p>{draft.visible ? <span className="livestream-visibility is-visible"><Eye size={14}/> Visible on Website</span> : <span className="livestream-visibility is-hidden"><EyeOff size={14}/> Hidden from Website</span>}{previewId ? <Player videoId={previewId} title={draft.title || "YouTube livestream preview"}/> : <div className="livestream-preview-placeholder"><Play size={24}/><span>16:9 YouTube preview</span></div>}<h3>{draft.title || "Your livestream title"}</h3><p>{draft.eventId ? `Linked event: ${events.find((item) => item.id === draft.eventId)?.name ?? "Selected event"}` : "No associated event"}</p></aside></section></div>}
  </section>;
}
