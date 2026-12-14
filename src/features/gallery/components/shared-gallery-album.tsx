"use client";

import { useState } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import { PhotoViewer, type GalleryViewerPhoto } from "@/features/gallery/components/photo-viewer";

type SharedPhoto = GalleryViewerPhoto;

export function SharedGalleryAlbum({
  album,
  token,
}: {
  album: { id: string; name: string; description: string; photos: SharedPhoto[] };
  token: string;
}) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const photos = album.photos.map((photo) => ({
    ...photo,
    downloadUrl: `/api/v1/public/gallery/${encodeURIComponent(token)}/photos/${photo.id}/download`,
  }));

  return <>
    <div className="public-gallery-photo-grid">
      {photos.map((photo, index) => <figure key={photo.id}>
        <button className="public-gallery-photo-open" type="button" onClick={() => setViewerIndex(index)} aria-label={`View ${photo.caption || `photo ${index + 1}`} in ${album.name}`}>
          <Image src={photo.imageUrl} alt={photo.caption || album.name} width={photo.width} height={photo.height} unoptimized/>
        </button>
        {photo.caption && <figcaption>{photo.caption}</figcaption>}
        <a className="public-gallery-download" href={photo.downloadUrl}><Download size={15}/>Download photo</a>
      </figure>)}
    </div>
    {viewerIndex !== null && <PhotoViewer photos={photos} albumName={album.name} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)}/>}
  </>;
}
