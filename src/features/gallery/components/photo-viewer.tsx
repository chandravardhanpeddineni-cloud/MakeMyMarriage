"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";

export type GalleryViewerPhoto = {
  id: string;
  caption: string;
  imageUrl: string;
  width: number;
  height: number;
  downloadUrl?: string;
};

export function PhotoViewer({
  photos,
  albumName,
  initialIndex,
  onClose,
}: {
  photos: GalleryViewerPhoto[];
  albumName: string;
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const photo = photos[index];

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") setIndex((current) => Math.max(0, current - 1));
      if (event.key === "ArrowRight") setIndex((current) => Math.min(photos.length - 1, current + 1));
      if (event.key === "Tab") {
        const focusable = document.querySelectorAll<HTMLElement>(".gallery-viewer [href], .gallery-viewer button:not(:disabled)");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose, photos.length]);

  if (!photo) return null;

  function changeBy(delta: number) {
    setIndex((current) => Math.max(0, Math.min(photos.length - 1, current + delta)));
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distance) > 48) changeBy(distance > 0 ? -1 : 1);
    touchStartX.current = null;
  }

  return <div className="gallery-viewer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="gallery-viewer" role="dialog" aria-modal="true" aria-label={`${albumName} photo viewer`}>
      <header className="gallery-viewer-toolbar">
        <div><strong>{albumName}</strong><span>{index + 1} of {photos.length}</span></div>
        {photo.downloadUrl && <a className="gallery-viewer-download" href={photo.downloadUrl} aria-label={`Download ${photo.caption || "photo"}`}><Download size={17}/><span>Download</span></a>}
        <button ref={closeButton} type="button" className="gallery-viewer-close" onClick={onClose} aria-label="Close photo viewer"><X size={22}/></button>
      </header>
      <div className="gallery-viewer-stage" onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }} onTouchEnd={handleTouchEnd}>
        {index > 0 && <button type="button" className="gallery-viewer-nav previous" onClick={() => changeBy(-1)} aria-label="Previous photo"><ChevronLeft size={28}/></button>}
        <Image key={photo.id} src={photo.imageUrl} alt={photo.caption || albumName} width={photo.width} height={photo.height} unoptimized priority/>
        {index < photos.length - 1 && <button type="button" className="gallery-viewer-nav next" onClick={() => changeBy(1)} aria-label="Next photo"><ChevronRight size={28}/></button>}
      </div>
      <footer className="gallery-viewer-caption" aria-live="polite">{photo.caption || <span>{albumName}</span>}</footer>
    </section>
  </div>;
}
