"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Crop, ExternalLink, ImagePlus, Monitor, Radio, Smartphone, X } from "lucide-react";

type ThemeKey = "CLASSIC_EDITORIAL" | "CONTEMPORARY_MINIMAL" | "INDIAN_CELEBRATION";
type WebsiteEvent = { id: string; name: string; date: string; startTime: string; endTime: string; timeZone: string; venue: string; address: string; description: string; archived: boolean };
type GalleryPhoto = { id: string; caption: string; albumName: string; imageUrl: string };
type EditorData = {
  role: string; canManage: boolean; slug: string; urlPath: string; published: boolean; themeKey: ThemeKey; welcomeMessage: string; eventIds: string[]; heroPhotoId: string; heroPhotoPosition: { x: number; y: number };
  wedding: { name: string; weddingDate: string; location: string }; events: WebsiteEvent[]; photos: GalleryPhoto[]; livestream: { title: string; youtubeVideoId: string } | null;
};
const themes: Array<{ key: ThemeKey; label: string; description: string }> = [
  { key: "CLASSIC_EDITORIAL", label: "Classic Editorial", description: "Serif & warm ivory" },
  { key: "CONTEMPORARY_MINIMAL", label: "Contemporary Minimal", description: "Crisp & architectural" },
  { key: "INDIAN_CELEBRATION", label: "Indian Celebration", description: "Warm bronze & festive" },
];
const dateLabel = (date: string) => date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date)) : "Wedding date not set";
const eventDate = (event: WebsiteEvent) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${event.date}T00:00:00Z`));
const roleReadOnly = (role: string) => !["OWNER", "ADMIN", "MANAGER"].includes(role);

export function WebsiteEditor({ initialData }: { initialData: EditorData }) {
  const [data, setData] = useState(initialData);
  const [themeKey, setThemeKey] = useState(initialData.themeKey);
  const [welcomeMessage, setWelcomeMessage] = useState(initialData.welcomeMessage);
  const [eventIds, setEventIds] = useState(initialData.eventIds);
  const [heroPhotoId, setHeroPhotoId] = useState(initialData.heroPhotoId);
  const [heroPhotoPosition, setHeroPhotoPosition] = useState(initialData.heroPhotoPosition ?? { x: 50, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [framingOpen, setFramingOpen] = useState(false);
  const framingDrag = useRef<{ pointerId: number; startX: number; startY: number; x: number; y: number; overflowX: number; overflowY: number } | null>(null);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const readOnly = roleReadOnly(data.role);
  const selectedPhoto = data.photos.find((photo) => photo.id === heroPhotoId);
  const heroPhotoCssPosition = `${heroPhotoPosition.x}% ${heroPhotoPosition.y}%`;
  const verticalPositionLabel = heroPhotoPosition.y === 0 ? "Top" : `${heroPhotoPosition.y}%`;

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 4000); return () => window.clearTimeout(timer); }, [notice]);

  async function save(published = data.published) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/v1/weddings/website", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ themeKey, welcomeMessage, eventIds, heroPhotoId, heroPhotoPosition, published }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save website changes.");
      const next = result.data as EditorData;
      setData(next); setThemeKey(next.themeKey); setWelcomeMessage(next.welcomeMessage); setEventIds(next.eventIds); setHeroPhotoId(next.heroPhotoId); setHeroPhotoPosition(next.heroPhotoPosition);
      setConfirmUnpublish(false); setNotice(published ? (data.published ? "Website changes saved." : "Your wedding website is published.") : "Your wedding website is unpublished.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save website changes."); }
    finally { setBusy(false); }
  }

  async function copyPublicLink() {
    try { await navigator.clipboard.writeText(`${window.location.origin}${data.urlPath}`); setNotice("Website link copied."); }
    catch { setError("Could not copy the link. Copy it from the address bar instead."); }
  }

  function toggleEvent(id: string) { setEventIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }

  function startPhotoDrag(event: React.PointerEvent<HTMLDivElement>) {
    const image = event.currentTarget.querySelector("img");
    if (!image?.naturalWidth || !image.naturalHeight) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
    const overflowX = Math.max(0, image.naturalWidth * scale - bounds.width);
    const overflowY = Math.max(0, image.naturalHeight * scale - bounds.height);
    if (!overflowX && !overflowY) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    framingDrag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: heroPhotoPosition.x, y: heroPhotoPosition.y, overflowX, overflowY };
  }

  function movePhotoDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = framingDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const x = drag.overflowX ? Math.max(0, Math.min(100, drag.x - ((event.clientX - drag.startX) / drag.overflowX) * 100)) : drag.x;
    const y = drag.overflowY ? Math.max(0, Math.min(100, drag.y - ((event.clientY - drag.startY) / drag.overflowY) * 100)) : drag.y;
    setHeroPhotoPosition({ x: Math.round(x), y: Math.round(y) });
  }

  function endPhotoDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (framingDrag.current?.pointerId !== event.pointerId) return;
    framingDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <section className={`website-editor theme-${themeKey.toLowerCase()}`}>
    <div className="dashboard-page-heading website-editor-heading"><div><p className="eyebrow">Share your story</p><h1 className="editorial">Wedding Website</h1><p>Configure your public wedding page, theme, and visible events.</p></div>{!readOnly && <div className="website-header-actions"><button className="events-secondary-button" onClick={copyPublicLink}><Copy size={16}/>Copy Link</button>{data.published && <Link className="events-secondary-button" href={data.urlPath} target="_blank" prefetch={false}><ExternalLink size={16}/>Preview</Link>}{data.published ? <button className="website-unpublish-button" onClick={() => { setError(""); setConfirmUnpublish(true); }}>Unpublish</button> : <button className="events-primary-button" disabled={busy} onClick={() => save(true)}>{busy ? "Publishing…" : "Publish Website"}</button>}</div>}</div>
    {notice && <p className="website-notice" role="status">{notice}</p>}{error && <p className="website-error" role="alert">{error}</p>}
    <div className="website-status-bar"><span className={`website-status-dot ${data.published ? "is-published" : "is-draft"}`}/><strong>{data.published ? "Published" : "Draft · Unpublished"}</strong><span className="website-url-label">{data.urlPath}</span>{data.published && !readOnly && <button onClick={copyPublicLink} aria-label="Copy website link"><Copy size={15}/></button>}{readOnly && data.published && <Link href={data.urlPath} target="_blank" prefetch={false}>Open Public Website <ExternalLink size={14}/></Link>}</div>

    <div className="website-editor-grid"><div className="website-editor-controls">
      <section className="website-editor-section"><div className="website-section-heading"><div><p className="eyebrow">01 · Appearance</p><h2>Theme chooser</h2><p>Select the editorial aesthetic for your public invitation.</p></div></div><div className="website-theme-chooser">{themes.map((theme) => <button key={theme.key} className={themeKey === theme.key ? "selected" : ""} aria-pressed={themeKey === theme.key} disabled={readOnly} onClick={() => setThemeKey(theme.key)}><span className={`website-theme-swatch ${theme.key.toLowerCase()}`}><i>A &amp; R</i></span><strong>{theme.label}</strong><small>{theme.description}</small>{themeKey === theme.key && <span className="website-theme-check"><Check size={14}/></span>}</button>)}</div></section>

      <section className="website-editor-section">
        <div className="website-section-heading">
          <div><p className="eyebrow">02 · Photography</p><h2>Hero photo</h2><p>Choose a photo and adjust its framing so faces stay visible. Other gallery photos stay private unless separately shared.</p></div>
          {!readOnly && (selectedPhoto
            ? <div className="website-photo-actions"><button className="events-secondary-button" onClick={() => setFramingOpen(true)}><Crop size={16}/>Adjust framing</button><button className="events-secondary-button" onClick={() => setPhotoPickerOpen(true)}><ImagePlus size={16}/>Change photo</button></div>
            : <button className="events-secondary-button" onClick={() => setPhotoPickerOpen(true)}><ImagePlus size={16}/>Choose from Gallery</button>)}
        </div>
        {selectedPhoto ? <>
          <div className="website-selected-photo">
            <Image src={selectedPhoto.imageUrl} alt={selectedPhoto.caption || "Selected wedding website cover"} width={800} height={420} unoptimized style={{ objectPosition: heroPhotoCssPosition }}/>
            <div><strong>{selectedPhoto.caption || "Wedding gallery photo"}</strong><small>{selectedPhoto.albumName}</small></div>
            {!readOnly && <button aria-label="Remove hero photo" onClick={() => { setHeroPhotoId(""); setHeroPhotoPosition({ x: 50, y: 0 }); }}><X size={17}/></button>}
          </div>
        </> : <div className="website-photo-empty"><ImagePlus size={22}/><span>No cover photo selected</span>{!readOnly && <button onClick={() => setPhotoPickerOpen(true)}>Browse Gallery</button>}</div>}
      </section>

      <section className="website-editor-section"><div className="website-section-heading"><div><p className="eyebrow">03 · Details</p><h2>Wedding details &amp; welcome</h2><p>Date and location come from your saved wedding workspace details.</p></div><Link href="/dashboard/settings">Edit wedding details</Link></div><div className="website-workspace-details"><span>Wedding date<strong>{data.wedding.weddingDate ? dateLabel(data.wedding.weddingDate) : "Not set"}</strong></span><span>Location<strong>{data.wedding.location || "Not set"}</strong></span></div><label className="website-welcome-label">Welcome message<textarea rows={4} maxLength={800} value={welcomeMessage} disabled={readOnly} onChange={(event) => setWelcomeMessage(event.target.value)} placeholder="Write a warm note to welcome your guests…"/><small>{welcomeMessage.length}/800 characters</small></label></section>

      <section className="website-editor-section"><div className="website-section-heading"><div><p className="eyebrow">04 · Schedule</p><h2>Active wedding events</h2><p>Choose which celebrations appear on your public website.</p></div></div>{data.events.length ? <div className="website-events-picker">{data.events.map((event) => <label className={event.archived ? "is-archived" : ""} key={event.id}><input type="checkbox" checked={eventIds.includes(event.id)} disabled={readOnly || event.archived} onChange={() => toggleEvent(event.id)}/><span className="website-event-picker-copy"><strong>{event.name}{event.archived ? " · Archived" : ""}</strong><small>{eventDate(event)} · {event.startTime}{event.venue ? ` · ${event.venue}` : ""}</small></span><span className={`website-event-toggle ${eventIds.includes(event.id) ? "is-on" : ""}`}/></label>)}</div> : <div className="website-events-empty"><p>No active events yet</p><span>Add events to your schedule, then choose which to display here.</span><Link href="/dashboard/events">Manage events</Link></div>}</section>

      <section className="website-editor-section website-publish-section"><div><p className="eyebrow">05 · Visibility</p><h2>Public wedding website</h2><p>{data.published ? "Your page is available to guests with the link." : "Your draft stays hidden until you publish it."}</p></div>{!readOnly && <div className="website-form-actions"><button className="events-secondary-button" disabled={busy} onClick={() => save(data.published)}>{busy ? "Saving…" : "Save Changes"}</button>{data.published ? <button className="website-unpublish-button" disabled={busy} onClick={() => setConfirmUnpublish(true)}>Unpublish</button> : <button className="events-primary-button" disabled={busy} onClick={() => save(true)}>{busy ? "Publishing…" : "Publish Website"}</button>}</div>}</section>
    </div>

    <aside className={`website-live-preview preview-${previewMode}`}><div className="website-preview-toolbar"><div><p className="eyebrow">Live Preview</p><strong>{themes.find((theme) => theme.key === themeKey)?.label}</strong></div><div><button aria-label="Desktop preview" aria-pressed={previewMode === "desktop"} onClick={() => setPreviewMode("desktop")}><Monitor size={16}/></button><button aria-label="Mobile preview" aria-pressed={previewMode === "mobile"} onClick={() => setPreviewMode("mobile")}><Smartphone size={16}/></button></div></div><div className="website-preview-viewport"><PublicWebsitePreview data={data} themeKey={themeKey} welcomeMessage={welcomeMessage} eventIds={eventIds} photo={selectedPhoto ?? null} heroPhotoPosition={heroPhotoPosition}/></div><div className="website-preview-footnote">Preview updates as you edit · Guest view</div></aside></div>

    {photoPickerOpen && <div className="website-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPhotoPickerOpen(false); }}><section className="website-photo-picker" role="dialog" aria-modal="true" aria-labelledby="website-photo-picker-title"><button className="website-modal-close" aria-label="Close photo picker" onClick={() => setPhotoPickerOpen(false)}><X size={19}/></button><p className="eyebrow">Wedding gallery</p><h2 id="website-photo-picker-title">Choose a hero photo</h2><p className="website-photo-privacy-note">Only the photo you select here will be displayed on your public website. This does not change album sharing.</p>{data.photos.length ? <div className="website-photo-grid">{data.photos.map((photo) => <button key={photo.id} className={heroPhotoId === photo.id ? "selected" : ""} onClick={() => { if (heroPhotoId !== photo.id) setHeroPhotoPosition({ x: 50, y: 0 }); setHeroPhotoId(photo.id); setPhotoPickerOpen(false); }}><Image src={photo.imageUrl} alt={photo.caption || `Photo from ${photo.albumName}`} width={280} height={190} unoptimized style={{ objectPosition: heroPhotoId === photo.id ? heroPhotoCssPosition : "50% 0%" }}/><span>{photo.caption || photo.albumName}</span>{heroPhotoId === photo.id && <i><Check size={15}/></i>}</button>)}</div> : <div className="website-photo-empty"><ImagePlus size={23}/><strong>Your gallery is empty</strong><span>Upload photos in Gallery, then choose one for the website.</span><Link className="events-secondary-button" href="/dashboard/gallery">Open Gallery</Link></div>}</section></div>}

    {framingOpen && selectedPhoto && <div className="website-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFramingOpen(false); }}><section className="website-framing-dialog" role="dialog" aria-modal="true" aria-labelledby="website-framing-title"><button className="website-modal-close" aria-label="Close framing controls" onClick={() => setFramingOpen(false)}><X size={19}/></button><p className="eyebrow">Wedding website hero</p><h2 id="website-framing-title">Adjust photo framing</h2><p>Drag the photo to reposition it. Use the sliders for fine adjustments.</p><div className="website-framing-preview" onPointerDown={startPhotoDrag} onPointerMove={movePhotoDrag} onPointerUp={endPhotoDrag} onPointerCancel={endPhotoDrag}><Image src={selectedPhoto.imageUrl} alt={selectedPhoto.caption || "Wedding photo framing preview"} width={1400} height={800} unoptimized draggable={false} style={{ objectPosition: heroPhotoCssPosition }}/></div><div className="website-framing-controls"><label>Horizontal framing <span>{heroPhotoPosition.x}%</span><input type="range" min="0" max="100" value={heroPhotoPosition.x} onChange={(event) => setHeroPhotoPosition((current) => ({ ...current, x: Number(event.target.value) }))}/></label><label>Vertical framing <span>{verticalPositionLabel}</span><input type="range" min="0" max="100" value={heroPhotoPosition.y} onChange={(event) => setHeroPhotoPosition((current) => ({ ...current, y: Number(event.target.value) }))}/></label><button className="events-secondary-button" onClick={() => setHeroPhotoPosition({ x: 50, y: 0 })}>Reset to top center</button></div><div className="website-framing-actions"><small>Remember to save your website changes when you’re done.</small><button className="events-primary-button" onClick={() => setFramingOpen(false)}>Done</button></div></section></div>}

    {confirmUnpublish && <div className="website-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmUnpublish(false); }}><section className="website-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="website-unpublish-title"><button className="website-modal-close" aria-label="Close" onClick={() => setConfirmUnpublish(false)}><X size={19}/></button><p className="eyebrow">Website visibility</p><h2 id="website-unpublish-title">Unpublish this website?</h2><p>Guests with the link will no longer be able to view the wedding page. Your saved content will remain in the workspace.</p><div><button className="events-secondary-button" onClick={() => setConfirmUnpublish(false)}>Keep Published</button><button className="website-unpublish-button" disabled={busy} onClick={() => save(false)}>{busy ? "Unpublishing…" : "Unpublish Website"}</button></div></section></div>}
  </section>;
}

function PublicWebsitePreview({ data, themeKey, welcomeMessage, eventIds, photo, heroPhotoPosition }: { data: EditorData; themeKey: ThemeKey; welcomeMessage: string; eventIds: string[]; photo: GalleryPhoto | null; heroPhotoPosition: { x: number; y: number } }) {
  const events = data.events.filter((event) => eventIds.includes(event.id) && !event.archived);
  const photoPosition = `${heroPhotoPosition.x}% ${heroPhotoPosition.y}%`;
  return <div className={`website-preview-page public-theme-${themeKey.toLowerCase()}`}><div className="website-preview-monogram">A<span>&amp;</span>R</div>{photo && <Image className="website-preview-hero-image" src={photo.imageUrl} alt="Selected wedding cover" width={900} height={380} unoptimized style={{ objectPosition: photoPosition }}/>}<p className="eyebrow">Together, forever</p><h2 className="editorial">{data.wedding.name}</h2><p className="website-preview-date">{data.wedding.weddingDate ? dateLabel(data.wedding.weddingDate) : "Our wedding celebration"}{data.wedding.location && ` · ${data.wedding.location}`}</p>{welcomeMessage && <p className="website-preview-welcome">{welcomeMessage}</p>}<div className="website-preview-schedule"><p className="eyebrow">Celebration Schedule</p>{events.length ? events.map((event) => <article key={event.id}><strong>{event.name}</strong><span>{eventDate(event)} · {event.startTime}</span>{event.venue && <small>{event.venue}</small>}</article>) : <p className="website-preview-empty">No events selected for display.</p>}</div>{data.livestream && <p className="website-preview-stream"><Radio size={14}/> Watch the celebration livestream</p>}<p className="website-preview-brand">Crafted with Make My Marriage</p></div>;
}
