import Image from "next/image";
import {
  ArrowDownToLine,
  Check,
  ExternalLink,
  Globe2,
  ImagePlus,
  LockKeyhole,
  MapPin,
  Plus,
  Search,
  Video,
} from "lucide-react";

export type DashboardSectionVariant =
  | "tasks"
  | "guests"
  | "invitations"
  | "vendors"
  | "expenses"
  | "website"
  | "gallery"
  | "livestream";

type DashboardSectionProps = {
  title: string;
  description: string;
  variant: DashboardSectionVariant;
};

const sampleTasks = [
  { title: "Finalize wedding venue", event: "Wedding Ceremony", due: "12 Oct 2026", owner: "Aditi", done: false },
  { title: "Confirm photographer", event: "General", due: "20 Oct 2026", owner: "Rahul", done: false },
  { title: "Review digital invitations", event: "General", due: "02 Nov 2026", owner: "Aditi", done: true },
  { title: "Finalize guest list", event: "Wedding Ceremony", due: "15 Nov 2026", owner: "Meera Sharma", done: false },
  { title: "Coordinate decoration", event: "Sangeet", due: "28 Nov 2026", owner: "Meera Sharma", done: false },
  { title: "Approve Sangeet playlist", event: "Sangeet", due: "18 Dec 2026", owner: "Rahul", done: true },
  { title: "Confirm catering menu", event: "Reception", due: "14 Jan 2027", owner: "Meera Sharma", done: true },
];

const sampleGuests = [
  { name: "Vikram & Ananya Sharma", email: "vikram.sharma@example.com", phone: "+91 98201 44512", party: "2", note: "Vegetarian menu", status: "Attending" },
  { name: "Dr. Kavita Iyer", email: "kavita.iyer@example.org", phone: "+91 98450 77821", party: "1", note: "Airport transfer", status: "Pending" },
  { name: "Rohan Malhotra", email: "rohan.malhotra@example.com", phone: "+44 7700 900412", party: "1", note: "Travelling from London", status: "Attending" },
  { name: "Priya & Siddharth Nair", email: "priya.nair@example.com", phone: "+91 99102 33489", party: "3", note: "Sangeet and ceremony", status: "Attending" },
  { name: "Meera & Arjun Kapoor", email: "arjun.kapoor@example.com", phone: "+91 98111 62094", party: "2", note: "Confirming suite preference", status: "Pending" },
  { name: "Nandini Deshmukh", email: "nandini.d@example.com", phone: "+1 415 555 0198", party: "1", note: "Nut allergy", status: "Declined" },
];

const sampleInvitations = [
  { name: "Vikram & Meera Kapoor", email: "vikram.kapoor@example.com", guests: "2 guests", state: "Accepted", delivery: "Sent" },
  { name: "Ananya Sharma", email: "ananya.sharma@example.com", guests: "1 guest", state: "Pending", delivery: "Sent" },
  { name: "Dr. Arvind & Sunita Rao", email: "arvind.rao@example.com", guests: "4 guests", state: "Pending", delivery: "Queued" },
  { name: "Rohan Malhotra", email: "rohan.m@example.com", guests: "2 guests", state: "Pending", delivery: "Draft" },
  { name: "Neha & Kabir Verma", email: "neha.verma@example.com", guests: "2 guests", state: "Declined", delivery: "Sent" },
];

const sampleVendors = [
  { type: "Venues", name: "Jagmandir Courtyard", place: "Udaipur, Rajasthan", detail: "Shortlisted for the sunset Sangeet and lakeside reception." },
  { type: "Photographers", name: "Atelier Veda Studios", place: "Udaipur, Rajasthan", detail: "Editorial and candid photography. Portfolio review to schedule." },
  { type: "Caterers", name: "Saffron & Spice Catering", place: "Udaipur, Rajasthan", detail: "Rajasthani menu tasting and vegetarian options requested." },
  { type: "Decorators", name: "Marigold & Moss Decor", place: "Udaipur, Rajasthan", detail: "Ivory mogra, brass accents, and olive foliage moodboard." },
];

const sampleExpenses = [
  { title: "Venue booking advance", category: "Venues", vendor: "Jagmandir Courtyard", paidBy: "Aditi", date: "12 Jan 2027", amount: "₹6,00,000" },
  { title: "Photography retainer", category: "Photography", vendor: "Atelier Veda Studios", paidBy: "Rahul", date: "18 Jan 2027", amount: "₹1,25,000" },
  { title: "Catering tasting", category: "Catering", vendor: "Saffron & Spice", paidBy: "Meera", date: "24 Jan 2027", amount: "₹35,000" },
  { title: "Floral design deposit", category: "Decor", vendor: "Marigold & Moss", paidBy: "Aditi", date: "02 Feb 2027", amount: "₹85,000" },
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

function TasksView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Shared checklist" title="Planning Tasks" description="Keep every responsibility organized across your wedding workspace." action="Add Task" /><div className="dashboard-filter-row"><div><span className="selected">All Tasks (18)</span><span>Pending (6)</span><span>Completed (12)</span></div><DemoSearch placeholder="Search tasks..." /></div><SampleNotice /><div className="dashboard-data-table task-table"><div className="dashboard-table-head"><span>Task</span><span>Event</span><span>Due date</span><span>Assigned to</span></div>{sampleTasks.map((task) => <div className="dashboard-table-row" key={task.title}><span className="task-name"><i className={task.done ? "checked" : ""}>{task.done && <Check size={13} />}</i><strong className={task.done ? "completed" : ""}>{task.title}</strong></span><span><em className="demo-chip">{task.event}</em></span><span>{task.due}</span><span><i className="demo-avatar">{task.owner.slice(0, 1)}</i>{task.owner}</span></div>)}</div></div>;
}

function GuestsView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Guest list" title="Guest Directory" description="Manage guest details, invitations, and RSVP responses." action="Add Guest" /><div className="guest-metrics demo-panel">{[["Total invited", "240", "guests"], ["Accepted", "164", "68%"], ["Declined", "24", "10%"], ["Pending", "52", "22%"]].map(([label, value, note]) => <div key={label}><span>{label}</span><strong>{value}<small>{note}</small></strong></div>)}<div className="guest-progress"><i /></div></div><div className="dashboard-toolbar"><DemoSearch placeholder="Search by guest name, email, or notes..." /><button className="dashboard-demo-button secondary" disabled type="button"><ArrowDownToLine size={16} /> Export CSV</button></div><SampleNotice /><div className="dashboard-data-table guest-table"><div className="dashboard-table-head"><span>Guest name</span><span>Email address</span><span>Phone number</span><span>Party size</span><span>Notes</span><span>RSVP</span></div>{sampleGuests.map((guest) => <div className="dashboard-table-row" key={guest.email}><strong>{guest.name}</strong><span>{guest.email}</span><span>{guest.phone}</span><span>{guest.party}</span><span>{guest.note}</span><span><em className={`demo-chip ${guest.status.toLowerCase()}`}>{guest.status}</em></span></div>)}</div></div>;
}

function InvitationsView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Guest experience" title="Digital Invitations" description="Create, send, and track digital invitations for your guests." action="Create Invitation" /><div className="invitation-summary demo-panel">{[["Accepted", "142"], ["Pending", "38"], ["Declined", "12"]].map(([label, value]) => <span key={label}><i className={label.toLowerCase()} />{label}<strong>{value}</strong></span>)}</div><SampleNotice /><div className="invitation-layout"><div className="invitation-demo-list"><div className="dashboard-filter-row"><div><span className="selected">All</span><span>Draft</span><span>Queued</span><span>Sent</span></div><span>6 sample invitations</span></div>{sampleInvitations.map((invite) => <article key={invite.email}><div><h2>{invite.name}</h2><em className={`demo-chip ${invite.state.toLowerCase()}`}>{invite.state}</em><p>{invite.email} · {invite.guests} · {invite.delivery}</p></div><div><span>Send by email</span><span>Copy sharing link</span></div></article>)}</div><aside className="invitation-card-preview"><p>Live invitation preview</p><div className="invitation-cover"><Image alt="Sample wedding celebration" fill sizes="(max-width: 800px) 90vw, 30vw" src="/images/marketing/reception-evening.jpg" /><span>UDAIPUR, RAJASTHAN · 18 FEB 2027</span></div><div className="invitation-preview-copy"><span>A&amp;R</span><h2 className="editorial">Aditi &amp; Rahul</h2><p>Together with their families, Aditi &amp; Rahul invite you to celebrate their wedding on 18 February 2027 in Udaipur.</p><strong>Celebration schedule</strong><span>Haldi · Sangeet · Wedding ceremony</span></div></aside></div></div>;
}

function VendorsView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Wedding directory" title="Vendors" description="Discover wedding vendors and keep your saved directory organized." action="Add Vendor" /><div className="dashboard-filter-row"><div><span className="selected">Saved Vendors (6)</span><span>Discover Vendors</span></div><div className="dashboard-demo-toggle"><span className="selected">All</span><span>Venues</span><span>Photographers</span><span>Caterers</span></div></div><SampleNotice /><div className="vendor-demo-grid">{sampleVendors.map((vendor) => <article className="demo-panel" key={vendor.name}><span className="eyebrow">{vendor.type}</span><h2 className="editorial">{vendor.name}</h2><p className="vendor-place"><MapPin size={15} />{vendor.place}</p><p>{vendor.detail}</p><div className="vendor-card-footer"><span>Saved to your sample list</span><ExternalLink size={15} /></div></article>)}</div></div>;
}

function ExpensesView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Wedding budget" title="Expenses" description="Maintain a clear record of your wedding expenses." action="Add Expense" /><div className="expense-summary-grid"><article className="demo-panel"><span>Total recorded expenses</span><strong className="editorial">₹18,40,000</strong><small>Sample total · 12 entries</small></article><article className="demo-panel"><span>Category breakdown</span><div className="expense-categories"><span>Venues <i><b style={{ width: "78%" }} /></i></span><span>Photography <i><b style={{ width: "56%" }} /></i></span><span>Catering <i><b style={{ width: "42%" }} /></i></span><span>Decor <i><b style={{ width: "30%" }} /></i></span></div></article></div><div className="dashboard-filter-row"><div><span className="selected">All Categories</span><span>Venues</span><span>Photography</span><span>Catering</span><span>Decor</span></div><span>Sort: Newest first</span></div><SampleNotice /><div className="dashboard-data-table expense-table"><div className="dashboard-table-head"><span>Expense title</span><span>Category</span><span>Vendor</span><span>Paid by</span><span>Date</span><span>Amount</span></div>{sampleExpenses.map((expense) => <div className="dashboard-table-row" key={expense.title}><strong>{expense.title}</strong><span>{expense.category}</span><span>{expense.vendor}</span><span>{expense.paidBy}</span><span>{expense.date}</span><strong>{expense.amount}</strong></div>)}</div></div>;
}

function WebsiteView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Share your story" title="Wedding Website" description="Share wedding details and schedule with a predefined theme." action="Publish Website" /><SampleNotice /><div className="website-dashboard-layout"><section className="demo-panel"><div className="website-status"><span><i /> Sample published preview</span><span>makemymarriage.com/aditi-and-rahul</span></div><h2>Choose a theme</h2><p>Select a curated editorial layout for your wedding website.</p><div className="website-theme-picker"><article className="selected"><div className="website-theme-swatch classic"><span>Aditi &amp; Rahul</span></div><strong>Classic Editorial</strong><small>Serif typography &amp; warm ivory</small></article><article><div className="website-theme-swatch minimal"><span>ADITI / RAHUL</span></div><strong>Contemporary Minimal</strong><small>Clean grid &amp; sans-serif</small></article><article><div className="website-theme-swatch celebration"><span>Aditi weds Rahul</span></div><strong>Indian Celebration</strong><small>Muted bronze &amp; festive warmth</small></article></div><h2>Website content</h2><p>Sample welcome message and event details shown in the preview.</p></section><aside className="website-live-preview"><div className="website-preview-bar"><span>Live desktop preview</span><Globe2 size={16} /></div><Image alt="Wedding reception in a courtyard" className="website-preview-image" height={280} src="/images/marketing/reception-evening.jpg" width={460} /><div><p>18 February 2027 · Udaipur, Rajasthan</p><h2 className="editorial">Aditi &amp; Rahul</h2><span>Together with our families, we invite you to celebrate.</span><hr /><strong>Celebration schedule</strong><p>Mehendi · Sangeet · Wedding Ceremony · Reception</p></div></aside></div></div>;
}

function GalleryView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Private by default" title="Private Galleries" description="Keep your wedding memories close and share them through private links." action="Upload Photos" /><div className="gallery-privacy-callout demo-panel"><LockKeyhole size={17} /><span>Private by default — access is shared using unique gallery links.</span></div><div className="gallery-album-toolbar"><div><h2 className="editorial">Haldi &amp; Mehendi</h2><span>4 sample photos · Newest first</span></div><span className="demo-chip accepted">View access active</span></div><div className="gallery-share-grid"><article className="demo-panel"><div><LockKeyhole size={16} /><strong>View access link</strong><span>Active</span></div><p>Lets invited people view and download photos.</p><small>…/gallery/view-8492</small><span className="readonly-action">Copy link</span></article><article className="demo-panel"><div><ImagePlus size={16} /><strong>Upload access link</strong><span>Active</span></div><p>Lets invited guests contribute their own photos.</p><small>…/gallery/upload-3104</small><span className="readonly-action">Copy link</span></article></div><SampleNotice /><div className="gallery-photo-grid">{[["haldi-celebration.jpg", "Haldi celebration"], ["mehendi-gathering.jpg", "Mehendi gathering"], ["reception-evening.jpg", "Reception evening"], ["haldi-celebration.jpg", "Family celebration"]].map(([src, label], index) => <figure key={`${label}-${index}`}><Image alt={label} fill sizes="(max-width: 600px) 45vw, 22vw" src={`/images/marketing/${src}`} /><figcaption>{label}<small>Uploaded by {index % 2 ? "Guest" : "Aditi"}</small></figcaption></figure>)}</div></div>;
}

function LivestreamView() {
  return <div className="dashboard-demo-page"><PageHeading eyebrow="Guest access" title="Livestream" description="Embed an existing YouTube livestream on your public wedding website." action="Save Configuration" /><p className="livestream-disclaimer"><Video size={17} /> Make My Marriage embeds your YouTube livestream on your wedding website; it does not host or operate the livestream.</p><SampleNotice /><div className="livestream-dashboard-grid"><section className="demo-panel"><h2>Stream configuration</h2><p>Sample YouTube broadcast details and visibility.</p><label>YouTube livestream URL<input readOnly value="https://youtube.com/live/sample-wedding-stream" /></label><label>Stream title<input readOnly value="Aditi & Rahul — Wedding Ceremony" /></label><label>Associated wedding event<input readOnly value="Wedding Ceremony · 18 Feb 2027" /></label><span className="demo-switch"><i /> Display on wedding website</span></section><section className="demo-panel livestream-player"><div className="player-screen"><Video size={42} /><span>Sample YouTube player preview</span><button aria-label="Play preview" disabled type="button">▶</button></div><div><span className="demo-chip accepted">Scheduled · 18 Feb 2027</span><h2>Aditi &amp; Rahul — Wedding Ceremony</h2><p>Preview only · Not connected to a live broadcast</p></div></section></div></div>;
}

export function DashboardSection({ title, description, variant }: DashboardSectionProps) {
  switch (variant) {
    case "tasks": return <TasksView />;
    case "guests": return <GuestsView />;
    case "invitations": return <InvitationsView />;
    case "vendors": return <VendorsView />;
    case "expenses": return <ExpensesView />;
    case "website": return <WebsiteView />;
    case "gallery": return <GalleryView />;
    case "livestream": return <LivestreamView />;
    default: return <div className="dashboard-demo-page"><PageHeading eyebrow="Wedding workspace" title={title} description={description} /><SampleNotice /></div>;
  }
}
