"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Images, ImagePlus, Link2, LockKeyhole, Pencil, Plus, Share2, Trash2, Upload, X } from "lucide-react";
import Image from "next/image";
import { PhotoViewer, type GalleryViewerPhoto } from "@/features/gallery/components/photo-viewer";

type GalleryPhoto = { id: string; caption: string; createdAt: string; width: number; height: number; imageUrl: string; albumId?: string };
type GalleryAlbum = { id: string; name: string; description: string; eventId: string; eventName: string; sharedWithGuests: boolean; coverPhotoId: string; coverUrl: string; photos: GalleryPhoto[] };
type GalleryData = { weddingName: string; role: string; canManage: boolean; albums: GalleryAlbum[]; events: { id: string; name: string }[]; share: { enabled: boolean; url: string } };
type AlbumDraft = { name: string; description: string; eventId: string; sharedWithGuests: boolean };
const blankAlbum = (): AlbumDraft => ({ name: "", description: "", eventId: "", sharedWithGuests: false });
const photoLimit = 10 * 1024 * 1024;

async function readResponse(response: Response) {
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Something went wrong.");
  return result.data;
}

export function GalleryWorkspace() {
  const [data, setData] = useState<GalleryData | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<GalleryAlbum | null | false>(false);
  const [draft, setDraft] = useState<AlbumDraft>(blankAlbum());
  const [captionDraft, setCaptionDraft] = useState<Record<string, string>>({});
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{ type: "photo" | "album"; id: string; title: string } | null>(null);
  const [uploadProgress, setUploadProgress] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const canManage = data?.canManage ?? false;
  const activeAlbum = data?.albums.find((album) => album.id === selectedId) ?? data?.albums[0] ?? null;
  const galleryPhotos = useMemo(() => activeAlbum?.photos ?? [], [activeAlbum]);

  const loadGallery = useCallback(async () => {
    const result = await readResponse(await fetch("/api/v1/weddings/gallery", { cache: "no-store" }));
    setData(result);
    setSelectedId((current) => result.albums.some((album: GalleryAlbum) => album.id === current) ? current : result.albums[0]?.id ?? "");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/weddings/gallery", { cache: "no-store" })
      .then(readResponse)
      .then((result: GalleryData) => {
        if (!active) return;
        setData(result);
        setSelectedId(result.albums[0]?.id ?? "");
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load your gallery."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function openCreateAlbum() { setDraft(blankAlbum()); setEditing(null); setError(""); }
  function openEditAlbum(album: GalleryAlbum) {
    setDraft({ name: album.name, description: album.description, eventId: album.eventId, sharedWithGuests: album.sharedWithGuests });
    setEditing(album); setError("");
  }

  async function saveAlbum(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(editing ? `/api/v1/weddings/gallery/albums/${editing.id}` : "/api/v1/weddings/gallery/albums", {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft),
      });
      const result = await readResponse(response);
      setEditing(false);
      await loadGallery();
      if (!editing) setSelectedId(result.id);
      setNotice(editing ? "Album updated." : "Album created.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the album."); }
    finally { setBusy(false); }
  }

  async function updateAlbum(album: GalleryAlbum, patch: Record<string, unknown>, message: string) {
    setBusy(true); setError("");
    try {
      await readResponse(await fetch(`/api/v1/weddings/gallery/albums/${album.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }));
      await loadGallery(); setNotice(message);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update the album."); }
    finally { setBusy(false); }
  }

  async function uploadFiles(files: FileList | null) {
    if (!files?.length || !activeAlbum) return;
    const selected = Array.from(files);
    setBusy(true); setError("");
    try {
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index];
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > photoLimit) throw new Error(`${file.name}: use a JPG, PNG, or WebP image up to 10 MB.`);
        setUploadProgress(`Uploading ${index + 1} of ${selected.length}: ${file.name}`);
        const signature = await readResponse(await fetch("/api/v1/weddings/gallery/upload-signature", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ albumId: activeAlbum.id, fileName: file.name, contentType: file.type, bytes: file.size }) }));
        const form = new FormData();
        form.set("file", file); form.set("api_key", signature.apiKey); form.set("timestamp", String(signature.timestamp)); form.set("signature", signature.signature);
        form.set("public_id", signature.publicId); form.set("overwrite", "false"); form.set("allowed_formats", "jpg,png,webp"); form.set("type", "authenticated");
        const uploadResponse = await fetch(signature.uploadUrl, { method: "POST", body: form });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok || uploadResult.public_id !== signature.publicId) throw new Error(uploadResult.error?.message ?? `Cloudinary could not upload ${file.name}.`);
        await readResponse(await fetch("/api/v1/weddings/gallery/photos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ albumId: activeAlbum.id, publicId: signature.publicId }) }));
      }
      await loadGallery(); setNotice(selected.length === 1 ? "Photo uploaded." : `${selected.length} photos uploaded.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not upload photos."); await loadGallery().catch(() => undefined); }
    finally { setBusy(false); setUploadProgress(""); if (fileInput.current) fileInput.current.value = ""; }
  }

  async function updateCaption(photo: GalleryPhoto) {
    const caption = captionDraft[photo.id] ?? photo.caption;
    if (caption === photo.caption) return;
    setBusy(true); setError("");
    try { await readResponse(await fetch(`/api/v1/weddings/gallery/photos/${photo.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caption }) })); setCaptionDraft((current) => ({ ...current, [photo.id]: caption })); await loadGallery(); setNotice("Caption saved."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this caption."); }
    finally { setBusy(false); }
  }

  async function deleteItem() {
    if (!confirm) return;
    setBusy(true); setError("");
    try {
      const url = confirm.type === "album" ? `/api/v1/weddings/gallery/albums/${confirm.id}` : `/api/v1/weddings/gallery/photos/${confirm.id}`;
      await readResponse(await fetch(url, { method: "DELETE" }));
      setConfirm(null); setViewerIndex(null); await loadGallery(); setNotice(confirm.type === "album" ? "Album and its photos deleted." : "Photo deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete this item."); }
    finally { setBusy(false); }
  }

  async function setGuestLink(enabled: boolean) {
    setBusy(true); setError("");
    try {
      const result = await readResponse(await fetch("/api/v1/weddings/gallery/share", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) }));
      await loadGallery();
      if (enabled && result.url) {
        try { await navigator.clipboard.writeText(result.url); setNotice("Guest gallery link enabled and copied."); }
        catch { setNotice("Guest gallery link enabled. Use Copy link to share it."); }
      } else setNotice("Guest gallery link disabled.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update gallery sharing."); }
    finally { setBusy(false); }
  }

  async function copyGuestLink() {
    if (!data?.share.url) return;
    try { await navigator.clipboard.writeText(data.share.url); setNotice("Guest gallery link copied."); }
    catch { setError("Could not copy the link. Check your browser clipboard permissions."); }
  }

  if (loading) return <section className="gallery-page"><p className="eyebrow">Private by default</p><h1 className="editorial">Wedding Gallery</h1><p>Loading your albums…</p></section>;

  return <section className="gallery-page">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Private by default</p><h1 className="editorial">Wedding Gallery</h1><p>Keep the moments that matter together, and share only the albums you choose.</p></div>{canManage && <div className="gallery-heading-actions"><button className="events-secondary-button" onClick={openCreateAlbum}><Plus size={17}/>Create album</button><button className="events-primary-button" disabled={busy || !activeAlbum} onClick={() => fileInput.current?.click()}><Upload size={17}/>Upload photos</button><input ref={fileInput} className="gallery-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void uploadFiles(event.target.files)}/></div>}</div>
    <div className="gallery-privacy-banner"><LockKeyhole size={18}/><span><strong>Private by default</strong> — only workspace members can browse until you share selected albums.</span></div>
    {canManage && <div className="gallery-share-panel"><div className="gallery-share-copy"><span className="gallery-icon-badge"><Share2 size={18}/></span><div><strong>Guest gallery link</strong><p>{data?.share.enabled ? "Guests can view albums marked as shared. Anyone with the link can forward it." : "Create one unlisted link for guests. Only albums you mark as shared will appear."}</p></div></div><div className="gallery-share-actions">{data?.share.enabled && <button className="events-secondary-button" onClick={() => void copyGuestLink()}><Link2 size={16}/>Copy link</button>}<button className={data?.share.enabled ? "gallery-disable-button" : "events-primary-button"} disabled={busy} onClick={() => void setGuestLink(!data?.share.enabled)}>{data?.share.enabled ? "Disable guest link" : "Enable guest link"}</button></div></div>}
    {(notice || error) && <p className={error ? "events-message error" : "events-message"} role={error ? "alert" : "status"}>{error || notice}<button aria-label="Dismiss message" onClick={() => { setError(""); setNotice(""); }}><X size={15}/></button></p>}
    {uploadProgress && <p className="gallery-upload-progress" role="status">{uploadProgress}</p>}
    {!data ? <div className="gallery-empty"><span><Images size={28}/></span><h2 className="editorial">Your gallery could not load.</h2><p>Check your connection, then try again.</p><button className="events-secondary-button" onClick={() => { setLoading(true); setError(""); void loadGallery().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load your gallery.")).finally(() => setLoading(false)); }}>Try again</button></div>
      : !data.albums.length ? <div className="gallery-empty"><span><Images size={28}/></span><h2 className="editorial">Your memories start here.</h2><p>Create an album for a ceremony or a collection of your choice, then add photos for your family to enjoy.</p>{canManage && <button className="events-primary-button" onClick={openCreateAlbum}><Plus size={17}/>Create your first album</button>}</div>
      : <>
        <div className="gallery-album-heading"><div><p className="eyebrow">Your collections</p><h2 className="editorial">Albums</h2></div><span>{data.albums.length} {data.albums.length === 1 ? "album" : "albums"}</span></div>
        <div className="gallery-album-grid">{data.albums.map((album) => <button key={album.id} className={`gallery-album-card ${activeAlbum?.id === album.id ? "selected" : ""}`} onClick={() => { setSelectedId(album.id); setViewerIndex(null); }} aria-pressed={activeAlbum?.id === album.id}>
          {album.coverUrl ? <Image src={album.coverUrl} alt="" width={900} height={514} unoptimized/> : <span className="gallery-cover-empty"><ImagePlus size={24}/></span>}
          <span className="gallery-album-card-copy"><strong>{album.name}</strong><small>{album.photos.length} {album.photos.length === 1 ? "photo" : "photos"}{album.eventName ? ` · ${album.eventName}` : ""}</small></span>
          {album.sharedWithGuests && <span className="gallery-shared-chip">Shared</span>}
        </button>)}</div>
        {activeAlbum && <section className="gallery-active-album" aria-labelledby="active-album-title">
          <div className="gallery-active-heading"><div><p className="eyebrow">{activeAlbum.eventName || "Wedding collection"}{activeAlbum.sharedWithGuests ? " · Shared with guests" : " · Members only"}</p><h2 id="active-album-title" className="editorial">{activeAlbum.name}</h2>{activeAlbum.description && <p>{activeAlbum.description}</p>}<span>{activeAlbum.photos.length} {activeAlbum.photos.length === 1 ? "photo" : "photos"}</span></div>
            {canManage && <div className="gallery-album-actions"><button className="events-secondary-button" onClick={() => openEditAlbum(activeAlbum)}><Pencil size={15}/>Edit album</button><button className="gallery-delete-icon" aria-label={`Delete ${activeAlbum.name}`} onClick={() => setConfirm({ type: "album", id: activeAlbum.id, title: activeAlbum.name })}><Trash2 size={16}/></button><button className="events-primary-button" disabled={busy} onClick={() => fileInput.current?.click()}><Upload size={16}/>Add photos</button></div>}
          </div>
          {canManage && <label className="gallery-share-toggle"><input type="checkbox" checked={activeAlbum.sharedWithGuests} disabled={busy} onChange={(event) => void updateAlbum(activeAlbum, { sharedWithGuests: event.target.checked }, event.target.checked ? "Album shared with guests." : "Album hidden from guests.")}/><span>Include this album in the guest gallery</span></label>}
          {!galleryPhotos.length ? <div className="gallery-album-empty"><ImagePlus size={22}/><strong>This album is waiting for its first photo.</strong><span>Upload JPG, PNG, or WebP images up to 10 MB each.</span>{canManage && <button className="events-secondary-button" onClick={() => fileInput.current?.click()}><Upload size={16}/>Upload photos</button>}</div>
            : <div className="gallery-photo-grid gallery-photo-grid-live">{galleryPhotos.map((photo, index) => <article key={photo.id} className="gallery-photo-card"><button type="button" className="gallery-photo-open" onClick={() => setViewerIndex(index)} aria-label={`View ${photo.caption || `photo ${index + 1}`} in ${activeAlbum.name}`}><Image src={photo.imageUrl} alt={photo.caption || activeAlbum.name} width={photo.width} height={photo.height} unoptimized/></button><div className="gallery-photo-caption">{canManage ? <><input aria-label="Photo caption" maxLength={240} placeholder="Add a caption…" value={captionDraft[photo.id] ?? photo.caption} onChange={(event) => setCaptionDraft((current) => ({ ...current, [photo.id]: event.target.value }))} onBlur={() => void updateCaption(photo)}/>{photo.id === activeAlbum.coverPhotoId ? <span className="gallery-cover-label">Album cover</span> : <button onClick={() => void updateAlbum(activeAlbum, { coverPhotoId: photo.id }, "Album cover updated.")}>Set as cover</button>}<button className="gallery-delete-photo" aria-label="Delete photo" onClick={() => setConfirm({ type: "photo", id: photo.id, title: photo.caption || "this photo" })}><Trash2 size={15}/></button></> : <span>{photo.caption || " "}</span>}<a className="gallery-download-photo" href={`/api/v1/weddings/gallery/photos/${photo.id}/download`} aria-label={`Download ${photo.caption || "photo"}`} title="Download photo"><Download size={16}/></a></div></article>)}</div>}
        </section>}
      </>}
    {editing !== false && <div className="events-modal-backdrop" role="presentation"><form className="events-form-modal gallery-album-form" role="dialog" aria-modal="true" aria-labelledby="gallery-album-form-title" onSubmit={(event) => void saveAlbum(event)}>
      <div className="events-modal-heading"><div><p className="eyebrow">Gallery management</p><h2 className="editorial" id="gallery-album-form-title">{editing ? "Edit album" : "Create an album"}</h2></div><button type="button" aria-label="Close" onClick={() => { setEditing(false); setError(""); }}><X size={20}/></button></div>
      <div className="events-form-grid"><label className="span-two">Album name<input required minLength={2} maxLength={100} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}/></label><label className="span-two">Description <span className="optional-label">Optional</span><textarea rows={3} maxLength={600} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}/></label><label className="span-two">Related event <span className="optional-label">Optional</span><select value={draft.eventId} onChange={(event) => setDraft((current) => ({ ...current, eventId: event.target.value }))}><option value="">No event association</option>{data?.events.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="gallery-modal-check"><input type="checkbox" checked={draft.sharedWithGuests} onChange={(event) => setDraft((current) => ({ ...current, sharedWithGuests: event.target.checked }))}/><span><strong>Share this album with guests</strong><small>It appears on your unlisted gallery page when the guest link is enabled.</small></span></label></div>
      {error && <p className="events-message error" role="alert">{error}</p>}<div className="events-modal-actions"><button className="events-secondary-button" type="button" onClick={() => { setEditing(false); setError(""); }}>Cancel</button><button className="events-primary-button" disabled={busy} type="submit">{busy ? "Saving…" : "Save album"}</button></div>
    </form></div>}
    {confirm && <div className="events-modal-backdrop" role="presentation"><section className="events-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="gallery-delete-title"><h2 id="gallery-delete-title" className="editorial">Delete {confirm.type === "album" ? `“${confirm.title}” and its photos` : confirm.title}?</h2><p>This will permanently remove {confirm.type === "album" ? "the album and its photos from this gallery and Cloudinary" : "this photo from the gallery and Cloudinary"}.</p>{error && <p className="events-message error" role="alert">{error}</p>}<div><button className="events-secondary-button" disabled={busy} onClick={() => { setConfirm(null); setError(""); }}>Cancel</button><button className="events-danger-button" disabled={busy} onClick={() => void deleteItem()}>{busy ? "Deleting…" : "Delete"}</button></div></section></div>}
    {viewerIndex !== null && activeAlbum && <PhotoViewer photos={galleryPhotos.map((photo): GalleryViewerPhoto => ({ ...photo, downloadUrl: `/api/v1/weddings/gallery/photos/${photo.id}/download` }))} albumName={activeAlbum.name} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)}/>}
  </section>;
}
