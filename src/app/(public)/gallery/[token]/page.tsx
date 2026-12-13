import type { Metadata } from "next";
import { Download, Images } from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";
import { getSharedGallery } from "@/features/gallery/services/gallery-service";

export const metadata: Metadata = {
  title: "Wedding Gallery | Make My Marriage",
  robots: { index: false, follow: false },
};

export default async function PublicGalleryPage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  let gallery = null;
  try { gallery = await getSharedGallery(token); } catch { /* keep unavailable galleries indistinguishable */ }

  if (!gallery) return <main className="public-gallery-page"><div className="public-gallery-unavailable"><Images size={28}/><p className="eyebrow">Shared memories</p><h1 className="editorial">This gallery is unavailable.</h1><p>The link may be incorrect or the couple may have turned off guest access.</p></div></main>;

  return <main className="public-gallery-page">
    <header className="public-gallery-header"><p className="eyebrow">Shared wedding memories</p><h1 className="editorial">{gallery.weddingName}</h1><p>A collection of moments shared by the couple and their family.</p></header>
    {!gallery.albums.length ? <section className="public-gallery-empty"><Images size={28}/><h2 className="editorial">Albums are on their way.</h2><p>The couple has not shared any albums yet. Please check again later.</p></section>
      : <div className="public-gallery-albums">{gallery.albums.map((album) => <section className="public-gallery-album" key={album.id}><div className="public-gallery-album-heading"><div><h2 className="editorial">{album.name}</h2>{album.description && <p>{album.description}</p>}</div><span>{album.photos.length} {album.photos.length === 1 ? "photo" : "photos"}</span></div>{album.photos.length ? <div className="public-gallery-photo-grid">{album.photos.map((photo) => <figure key={photo.id}><Image src={photo.imageUrl} alt={photo.caption || album.name} width={photo.width} height={photo.height} unoptimized/>{photo.caption && <figcaption>{photo.caption}</figcaption>}<a className="public-gallery-download" href={`/api/v1/public/gallery/${encodeURIComponent(token)}/photos/${photo.id}/download`}><Download size={15}/>Download photo</a></figure>)}</div> : <p className="public-gallery-no-photos">Photos will appear here when the couple adds them.</p>}</section>)}</div>}
    <footer className="public-gallery-footer">Shared with love · {gallery.weddingName}</footer>
  </main>;
}
