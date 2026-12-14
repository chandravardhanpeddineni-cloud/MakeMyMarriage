import Image from "next/image";
import {
  ArrowDownToLine,
  Globe2,
  Plus,
  Search,
  Video,
} from "lucide-react";

export type DashboardSectionVariant =
  | "guests"
  | "website"
  | "livestream";

type DashboardSectionProps = {
  title: string;
  description: string;
  variant: DashboardSectionVariant;
};

const sampleGuests = [
  { name: "Vikram & Ananya Sharma", email: "vikram.sharma@example.com", phone: "+91 98201 44512", party: "2", note: "Vegetarian menu", status: "Attending" },
  { name: "Dr. Kavita Iyer", email: "kavita.iyer@example.org", phone: "+91 98450 77821", party: "1", note: "Airport transfer", status: "Pending" },
  { name: "Rohan Malhotra", email: "rohan.malhotra@example.com", phone: "+44 7700 900412", party: "1", note: "Travelling from London", status: "Attending" },
  { name: "Priya & Siddharth Nair", email: "priya.nair@example.com", phone: "+91 99102 33489", party: "3", note: "Sangeet and ceremony", status: "Attending" },
  { name: "Meera & Arjun Kapoor", email: "arjun.kapoor@example.com", phone: "+91 98111 62094", party: "2", note: "Confirming suite preference", status: "Pending" },
  { name: "Nandini Deshmukh", email: "nandini.d@example.com", phone: "+1 415 555 0198", party: "1", note: "Nut allergy", status: "Declined" },
];

function SampleNotice() {
  return <p className="dashboard-sample-notice">Illustrative sample content · Not saved to your workspace</p>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: string }) {
  return <div className="dashboard-page-heading"><div><p className="eyebrow">{eyebrow}</p><h1 className="editorial">{title}</h1><p>{description}</p></div>{action && <button className="dashboard-demo-button" disabled type="button"><Plus size={17} />{action}</button>}</div>;
}

function DemoSearch({ placeholder }: { placeholder: string }) {
  return <label className="dashboard-demo-search"><Search aria-hidden="true" size={17} /><input aria-label={placeholder} placeholder={placeholder} readOnly /></label>;
}

function GuestsView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Guest list" title="Guest Directory" description="Manage guest details, invitations, and RSVP responses." action="Add Guest" /><div className="guest-metrics demo-panel">{[["Total invited", "240", "guests"], ["Accepted", "164", "68%"], ["Declined", "24", "10%"], ["Pending", "52", "22%"]].map(([label, value, note]) => <div key={label}><span>{label}</span><strong>{value}<small>{note}</small></strong></div>)}<div className="guest-progress"><i /></div></div><div className="dashboard-toolbar"><DemoSearch placeholder="Search by guest name, email, or notes..." /><button className="dashboard-demo-button secondary" disabled type="button"><ArrowDownToLine size={16} /> Export CSV</button></div><SampleNotice /><div className="dashboard-data-table guest-table"><div className="dashboard-table-head"><span>Guest name</span><span>Email address</span><span>Phone number</span><span>Party size</span><span>Notes</span><span>RSVP</span></div>{sampleGuests.map((guest) => <div className="dashboard-table-row" key={guest.email}><strong>{guest.name}</strong><span>{guest.email}</span><span>{guest.phone}</span><span>{guest.party}</span><span>{guest.note}</span><span><em className={`demo-chip ${guest.status.toLowerCase()}`}>{guest.status}</em></span></div>)}</div></div>;
}

function WebsiteView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Share your story" title="Wedding Website" description="Share wedding details and schedule with a predefined theme." action="Publish Website" /><SampleNotice /><div className="website-dashboard-layout"><section className="demo-panel"><div className="website-status"><span><i /> Sample published preview</span><span>makemymarriage.com/aditi-and-rahul</span></div><h2>Choose a theme</h2><p>Select a curated editorial layout for your wedding website.</p><div className="website-theme-picker"><article className="selected"><div className="website-theme-swatch classic"><span>Aditi &amp; Rahul</span></div><strong>Classic Editorial</strong><small>Serif typography &amp; warm ivory</small></article><article><div className="website-theme-swatch minimal"><span>ADITI / RAHUL</span></div><strong>Contemporary Minimal</strong><small>Clean grid &amp; sans-serif</small></article><article><div className="website-theme-swatch celebration"><span>Aditi weds Rahul</span></div><strong>Indian Celebration</strong><small>Muted bronze &amp; festive warmth</small></article></div><h2>Website content</h2><p>Sample welcome message and event details shown in the preview.</p></section><aside className="website-live-preview"><div className="website-preview-bar"><span>Live desktop preview</span><Globe2 size={16} /></div><Image alt="Wedding reception in a courtyard" className="website-preview-image" height={280} src="/images/marketing/reception-evening.jpg" width={460} /><div><p>18 February 2027 · Udaipur, Rajasthan</p><h2 className="editorial">Aditi &amp; Rahul</h2><span>Together with our families, we invite you to celebrate.</span><hr /><strong>Celebration schedule</strong><p>Mehendi · Sangeet · Wedding Ceremony · Reception</p></div></aside></div></div>;
}

function LivestreamView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Guest access" title="Livestream" description="Embed an existing YouTube livestream on your public wedding website." action="Save Configuration" /><p className="livestream-disclaimer"><Video size={17} /> Make My Marriage embeds your YouTube livestream on your wedding website; it does not host or operate the livestream.</p><SampleNotice /><div className="livestream-dashboard-grid"><section className="demo-panel"><h2>Stream configuration</h2><p>Sample YouTube broadcast details and visibility.</p><label>YouTube livestream URL<input readOnly value="https://youtube.com/live/sample-wedding-stream" /></label><label>Stream title<input readOnly value="Aditi & Rahul — Wedding Ceremony" /></label><label>Associated wedding event<input readOnly value="Wedding Ceremony · 18 Feb 2027" /></label><span className="demo-switch"><i /> Display on wedding website</span></section><section className="demo-panel livestream-player"><div className="player-screen"><Video size={42} /><span>Sample YouTube player preview</span><button aria-label="Play preview" disabled type="button">▶</button></div><div><span className="demo-chip accepted">Scheduled · 18 Feb 2027</span><h2>Aditi &amp; Rahul — Wedding Ceremony</h2><p>Preview only · Not connected to a live broadcast</p></div></section></div></div>;
}

export function DashboardSection({ title, description, variant }: DashboardSectionProps) {
  switch (variant) {
    case "guests": return <GuestsView />;
    case "website": return <WebsiteView />;
    case "livestream": return <LivestreamView />;
    default: return <div className="dashboard-demo-page"><PageHeading eyebrow="Wedding workspace" title={title} description={description} /><SampleNotice /></div>;
  }
}
