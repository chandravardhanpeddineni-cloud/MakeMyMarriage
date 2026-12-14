"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, MapPin, Mail, Phone, Plus, Search, Store, Trash2, Pencil, X, Globe2, ExternalLink } from "lucide-react";

export type VendorView = { id: string; name: string; category: string; phone: string; email: string; website: string; location: string; googlePlaceId: string; notes: string };
type Place = { id: string; displayName: string; address: string; category: string; mapsUrl: string };
type Draft = Omit<VendorView, "id">;
const blankDraft = (): Draft => ({ name: "", category: "", phone: "", email: "", website: "", location: "", googlePlaceId: "", notes: "" });

export function VendorWorkspace({ initialVendors, canManage, placesConfigured }: { initialVendors: VendorView[]; canManage: boolean; placesConfigured: boolean }) {
  const [vendors, setVendors] = useState(initialVendors);
  const [tab, setTab] = useState<"saved" | "discover">("saved");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchStarted, setSearchStarted] = useState(false);
  const [dialog, setDialog] = useState<"add" | "edit" | "view" | "delete" | null>(null);
  const [selected, setSelected] = useState<VendorView | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [draft, setDraft] = useState<Draft>(blankDraft());
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const categories = useMemo(() => ["All categories", ...Array.from(new Set(vendors.map((vendor) => vendor.category).filter(Boolean))).sort()], [vendors]);
  const visible = useMemo(() => vendors.filter((vendor) => {
    const text = `${vendor.name} ${vendor.category} ${vendor.location} ${vendor.email} ${vendor.phone}`.toLowerCase();
    return (!query.trim() || text.includes(query.trim().toLowerCase())) && (category === "All categories" || vendor.category === category);
  }), [vendors, query, category]);

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 4000); return () => window.clearTimeout(timer); }, [notice]);

  async function reload() {
    const response = await fetch("/api/v1/weddings/vendors", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message ?? "Could not reload vendors.");
    setVendors((result.data.vendors as Array<Record<string, unknown>>).map((v) => ({ id: String(v._id), name: String(v.name ?? ""), category: String(v.category ?? ""), phone: String(v.phone ?? ""), email: String(v.email ?? ""), website: String(v.website ?? ""), location: String(v.location ?? ""), googlePlaceId: String(v.googlePlaceId ?? ""), notes: String(v.notes ?? "") })));
  }

  function beginCreate(place?: Place) {
    setSelected(null); setSelectedPlace(place ?? null); setDraft({ ...blankDraft(), googlePlaceId: place?.id ?? "" }); setError(""); setDialog("add");
  }
  function beginEdit(vendor: VendorView) { setSelected(vendor); setSelectedPlace(null); setDraft({ ...vendor }); setError(""); setDialog("edit"); }
  function updateDraft(key: keyof Draft, value: string) { setDraft((current) => ({ ...current, [key]: value })); }

  async function saveVendor(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(dialog === "edit" && selected ? `/api/v1/weddings/vendors/${selected.id}` : "/api/v1/weddings/vendors", { method: dialog === "edit" ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save vendor.");
      await reload(); setDialog(null); setNotice(dialog === "edit" ? "Vendor updated." : "Vendor added.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save vendor."); }
    finally { setBusy(false); }
  }

  async function deleteVendor() {
    if (!selected) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/vendors/${selected.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete vendor.");
      setVendors((items) => items.filter((item) => item.id !== selected.id)); setDialog(null); setSelected(null); setNotice("Vendor deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete vendor."); }
    finally { setBusy(false); }
  }

  async function discover(event: React.FormEvent) {
    event.preventDefault(); if (query.trim().length < 2) return;
    setSearching(true); setError(""); setSearchStarted(true);
    try {
      const response = await fetch("/api/v1/weddings/vendors/discover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not search Google Maps.");
      setPlaces(result.data.places as Place[]);
    } catch (cause) { setPlaces([]); setError(cause instanceof Error ? cause.message : "Could not search Google Maps."); }
    finally { setSearching(false); }
  }

  const hasPlace = (id: string) => vendors.some((vendor) => vendor.googlePlaceId === id);

  return <section className="vendor-workspace">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Wedding planning</p><h1 className="editorial">Vendors</h1><p>Keep the people helping bring your celebration to life in one place.</p></div>{canManage && <button className="events-primary-button" onClick={() => beginCreate()}><Plus size={18}/>Add vendor</button>}</div>
    <div className="vendor-toolbar"><div className="vendor-tabs" role="tablist" aria-label="Vendor directory"><button role="tab" aria-selected={tab === "saved"} className={tab === "saved" ? "is-active" : ""} onClick={() => { setTab("saved"); setError(""); }}>Saved vendors <span>{vendors.length}</span></button><button role="tab" aria-selected={tab === "discover"} className={tab === "discover" ? "is-active" : ""} onClick={() => { setTab("discover"); setError(""); }}>Discover</button></div>
      {tab === "saved" ? <div className="vendor-filters"><label className="vendor-search"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search vendors, locations..." aria-label="Search vendors"/></label><select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div> : <form className="vendor-discover-search" onSubmit={discover}><label className="vendor-search"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “Florist in Udaipur”" aria-label="Search Google Maps vendors"/></label><button className="events-primary-button" disabled={searching || query.trim().length < 2}>{searching ? "Searching…" : "Search"}</button></form>}
    </div>
    {notice && <div className="vendor-notice" role="status">{notice}</div>}{error && !dialog && <div className="vendor-error" role="alert">{error}</div>}
    {tab === "saved" ? visible.length ? <div className="vendor-grid">{visible.map((vendor) => <article className="vendor-card" key={vendor.id}><div className="vendor-card-top"><div className="vendor-mark"><Store size={20}/></div>{vendor.category && <span className="vendor-category">{vendor.category}</span>}</div><h2>{vendor.name}</h2>{vendor.location && <p className="vendor-location"><MapPin size={15}/>{vendor.location}</p>}{vendor.phone && <a href={`tel:${vendor.phone}`}><Phone size={15}/>{vendor.phone}</a>}{vendor.email && <a href={`mailto:${vendor.email}`}><Mail size={15}/>{vendor.email}</a>}{vendor.website && <a href={vendor.website} target="_blank" rel="noreferrer"><Globe2 size={15}/>Website <ExternalLink size={13}/></a>}<div className="vendor-card-actions"><button onClick={() => { setSelected(vendor); setDialog("view"); }}>View details <ArrowUpRight size={15}/></button>{canManage && <><button aria-label={`Edit ${vendor.name}`} onClick={() => beginEdit(vendor)}><Pencil size={16}/></button><button aria-label={`Delete ${vendor.name}`} onClick={() => { setSelected(vendor); setError(""); setDialog("delete"); }}><Trash2 size={16}/></button></>}</div></article>)}</div> : <div className="vendor-empty"><span className="vendor-mark"><Store size={24}/></span><h2>{vendors.length ? "No vendors match your search" : "Your vendor list starts here"}</h2><p>{vendors.length ? "Try another name, location, or category." : "Save the people and businesses helping make your wedding happen."}</p>{canManage && !vendors.length && <div><button className="events-primary-button" onClick={() => beginCreate()}><Plus size={17}/>Add vendor</button><button className="events-secondary-button" onClick={() => setTab("discover")}>Discover vendors</button></div>}</div>
      : <div className="vendor-discover-panel"><div className="vendor-google-attribution">Google Maps results</div>{!placesConfigured && <div className="vendor-config-help">Search becomes available when <code>GOOGLE_PLACES_API_KEY</code> is configured on the server. You can add vendors manually meanwhile.</div>}{searching ? <div className="vendor-empty"><p>Searching Google Maps…</p></div> : places.length ? <div className="vendor-grid">{places.map((place) => <article className="vendor-card vendor-result" key={place.id}><div className="vendor-card-top"><div className="vendor-mark"><MapPin size={19}/></div>{place.category && <span className="vendor-category">{place.category}</span>}</div><h2>{place.displayName}</h2>{place.address && <p className="vendor-location"><MapPin size={15}/>{place.address}</p>}<a href={place.mapsUrl} target="_blank" rel="noreferrer">View on Google Maps <ExternalLink size={13}/></a>{canManage && <button className="vendor-save-button" disabled={hasPlace(place.id)} onClick={() => beginCreate(place)}>{hasPlace(place.id) ? "Already saved" : "Save vendor"}</button>}</article>)}</div> : <div className="vendor-empty"><span className="vendor-mark"><Search size={22}/></span><h2>{searchStarted ? "No places found" : "Find vendors near your celebration"}</h2><p>{searchStarted ? "Try a different name, category, or city." : "Search for a vendor by name, service, or location."}</p></div>}</div>}
    {dialog && <div className="vendor-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setDialog(null); }}><section className="vendor-modal" role="dialog" aria-modal="true" aria-labelledby="vendor-modal-title"><button className="vendor-modal-close" aria-label="Close" onClick={() => setDialog(null)}><X size={19}/></button>
      {dialog === "view" && selected ? <><p className="eyebrow">Vendor details</p><h2 id="vendor-modal-title">{selected.name}</h2>{selected.category && <span className="vendor-category">{selected.category}</span>}{selected.location && <p className="vendor-detail-line"><MapPin size={17}/>{selected.location}</p>}{selected.phone && <p className="vendor-detail-line"><Phone size={17}/><a href={`tel:${selected.phone}`}>{selected.phone}</a></p>}{selected.email && <p className="vendor-detail-line"><Mail size={17}/><a href={`mailto:${selected.email}`}>{selected.email}</a></p>}{selected.website && <p className="vendor-detail-line"><Globe2 size={17}/><a href={selected.website} target="_blank" rel="noreferrer">{selected.website}</a></p>}{selected.notes && <div className="vendor-notes"><h3>Notes</h3><p>{selected.notes}</p></div>}{selected.googlePlaceId && <a className="vendor-maps-link" href={`https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(selected.googlePlaceId)}`} target="_blank" rel="noreferrer">Open in Google Maps <ExternalLink size={15}/></a>}</>
      : dialog === "delete" && selected ? <><p className="eyebrow">Remove vendor</p><h2 id="vendor-modal-title">Delete {selected.name}?</h2><p>This vendor will be removed from your wedding directory.</p>{error && <div className="vendor-error" role="alert">{error}</div>}<div className="vendor-modal-actions"><button className="events-secondary-button" onClick={() => setDialog(null)}>Cancel</button><button className="vendor-danger-button" disabled={busy} onClick={deleteVendor}>{busy ? "Deleting…" : "Delete vendor"}</button></div></>
      : <><p className="eyebrow">{dialog === "edit" ? "Update your directory" : "Grow your directory"}</p><h2 id="vendor-modal-title">{dialog === "edit" ? "Edit vendor" : "Add a vendor"}</h2>{selectedPlace && dialog === "add" && <div className="vendor-place-context"><strong>{selectedPlace.displayName}</strong>{selectedPlace.category && <span> · {selectedPlace.category}</span>}{selectedPlace.address && <p>{selectedPlace.address}</p>}<small>Enter the vendor details below to save them in your directory.</small></div>}<form onSubmit={saveVendor} className="vendor-form"><label>Vendor name *<input required minLength={2} maxLength={120} value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} autoFocus/></label><label>Category<input maxLength={80} placeholder="Photographer, florist, venue…" value={draft.category} onChange={(e) => updateDraft("category", e.target.value)}/></label><label>Location / address<input maxLength={300} value={draft.location} onChange={(e) => updateDraft("location", e.target.value)}/></label><div className="vendor-form-row"><label>Phone<input type="tel" maxLength={32} value={draft.phone} onChange={(e) => updateDraft("phone", e.target.value)}/></label><label>Email<input type="email" maxLength={254} value={draft.email} onChange={(e) => updateDraft("email", e.target.value)}/></label></div><label>Website<input type="url" maxLength={300} placeholder="https://" value={draft.website} onChange={(e) => updateDraft("website", e.target.value)}/></label><label>Notes<textarea rows={3} maxLength={1200} value={draft.notes} onChange={(e) => updateDraft("notes", e.target.value)}/></label>{error && <div className="vendor-error" role="alert">{error}</div>}<div className="vendor-modal-actions"><button type="button" className="events-secondary-button" onClick={() => setDialog(null)}>Cancel</button><button className="events-primary-button" disabled={busy}>{busy ? "Saving…" : dialog === "edit" ? "Save changes" : "Add vendor"}</button></div></form></>}
    </section></div>}
  </section>;
}
