import Image from "next/image";
import { CalendarDays, MapPin, Images } from "lucide-react";
import { localDateTimeInstant } from "@/lib/date-time";

type PublicEvent = { id: string; name: string; date: string; startTime: string; endTime: string; timeZone: string; venue: string; address: string; description: string };
type PublicWebsite = {
  published: true; themeKey: string; wedding: { name: string; weddingDate: string; location: string }; welcomeMessage: string;
  heroPhoto: { imageUrl: string; caption: string; position: { x: number; y: number } } | null; events: PublicEvent[];
  livestream: { title: string; youtubeVideoId: string; eventId: string } | null; galleryUrl: string;
};

const dateLabel = (date: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));
function eventTimeLabel(event: PublicEvent) {
  const instant = localDateTimeInstant(event.date, event.startTime, event.timeZone);
  return instant ? new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: event.timeZone, timeZoneName: "short" }).format(instant) : event.startTime;
}

export function PublicWeddingPage({ data }: { data: PublicWebsite }) {
  return <main className={`public-wedding-site public-theme-${data.themeKey.toLowerCase()}`}>
    <header className="public-wedding-brand"><span className="public-wedding-monogram">{data.wedding.name.slice(0, 1).toUpperCase()}</span><span>MAKE MY MARRIAGE</span></header>
    <section className="public-wedding-hero">
      {data.heroPhoto && <figure className="public-wedding-cover"><Image src={data.heroPhoto.imageUrl} alt={data.heroPhoto.caption || `${data.wedding.name} wedding`} width={1800} height={850} priority unoptimized style={{ objectPosition: `${data.heroPhoto.position.x}% ${data.heroPhoto.position.y}%` }}/><figcaption>{data.heroPhoto.caption}</figcaption></figure>}
      <p className="eyebrow">Together, forever</p><h1 className="editorial">{data.wedding.name}</h1>
      {(data.wedding.weddingDate || data.wedding.location) && <p className="public-wedding-meta">{data.wedding.weddingDate && <span><CalendarDays size={16}/>{dateLabel(data.wedding.weddingDate)}</span>}{data.wedding.location && <span><MapPin size={16}/>{data.wedding.location}</span>}</p>}
      {data.welcomeMessage && <p className="public-wedding-welcome">{data.welcomeMessage}</p>}
    </section>
    {data.events.length > 0 && <section className="public-wedding-events"><div className="public-wedding-section-heading"><p className="eyebrow">Our celebration</p><h2 className="editorial">Celebration Schedule</h2><p>We would be delighted to celebrate these moments with you.</p></div><div className="public-wedding-event-list">{data.events.map((event, index) => <article className="public-wedding-event" key={event.id}><div className="public-wedding-event-index">{String(index + 1).padStart(2, "0")}</div><div className="public-wedding-event-copy"><p className="eyebrow">{dateLabel(event.date)}</p><h3 className="editorial">{event.name}</h3>{event.description && <p>{event.description}</p>}<div className="public-wedding-event-details"><span><CalendarDays size={15}/>{eventTimeLabel(event)}{event.endTime && ` – ${event.endTime}`}</span>{(event.venue || event.address) && <span><MapPin size={15}/>{[event.venue, event.address].filter(Boolean).join(", ")}</span>}</div></div></article>)}</div></section>}
    {data.livestream && <section className="public-wedding-livestream"><div className="public-wedding-section-heading"><p className="eyebrow">For loved ones joining from afar</p><h2 className="editorial">Watch the Celebration</h2><p>{data.livestream.title}</p></div><div className="public-wedding-video"><iframe src={`https://www.youtube-nocookie.com/embed/${data.livestream.youtubeVideoId}?rel=0`} title={data.livestream.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div><p className="public-wedding-video-fallback">If playback is unavailable, <a href={`https://www.youtube.com/watch?v=${data.livestream.youtubeVideoId}`} target="_blank" rel="noreferrer">open the stream on YouTube</a>.</p></section>}
    {data.galleryUrl && <section className="public-wedding-gallery"><Images size={20}/><div><p className="eyebrow">Memories together</p><h2 className="editorial">Shared Photo Gallery</h2><p>Browse the moments we have chosen to share with our guests.</p></div><a href={data.galleryUrl}>View shared gallery <span aria-hidden="true">→</span></a></section>}
    <footer className="public-wedding-footer">Crafted with Make My Marriage</footer>
  </main>;
}

export function UnpublishedWeddingPage() {
  return <main className="public-wedding-unpublished"><span className="public-wedding-monogram">M</span><p className="eyebrow">MAKE MY MARRIAGE</p><div><span className="public-wedding-lock">◇</span><h1 className="editorial">This wedding website is currently unpublished.</h1><p>Please check back later or contact the couple.</p></div><footer>Crafted with Make My Marriage</footer></main>;
}
