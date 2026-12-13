import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleDollarSign,
  Globe2,
  Heart,
  Images,
  LockKeyhole,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/features/auth/session";
import { LogoutButton } from "@/features/auth/components/logout-button";

export const metadata: Metadata = {
  title: "Wedding planning, beautifully together",
  description:
    "Plan wedding events and tasks, organize guests, and share your celebration with one thoughtful workspace for your family.",
};

const features = [
  {
    number: "01",
    eyebrow: "Wedding planning",
    title: "A clear plan for every celebration.",
    detail: "Keep wedding events, schedules, and next steps together in one shared workspace.",
    icon: CalendarDays,
    preview: "events",
  },
  {
    number: "02",
    eyebrow: "Guest management",
    title: "Every guest, thoughtfully accounted for.",
    detail: "Keep guest details, invitations, and responses in one organized place.",
    icon: UsersRound,
    preview: "guests",
  },
  {
    number: "03",
    eyebrow: "Your wedding website",
    title: "A beautiful place to share your celebration.",
    detail: "Share the essential details of your wedding on a dedicated page for your guests.",
    icon: Globe2,
    preview: "website",
  },
  {
    number: "04",
    eyebrow: "Private wedding galleries",
    title: "Keep the memories close.",
    detail: "Create a private gallery and invite people to view or contribute celebration photos.",
    icon: Images,
    preview: "gallery",
  },
  {
    number: "05",
    eyebrow: "Vendors and expenses",
    title: "Keep the practical details in view.",
    detail: "Save vendor details and keep a record of wedding expenses alongside your plans.",
    icon: CircleDollarSign,
    preview: "expenses",
  },
  {
    number: "06",
    eyebrow: "Family collaboration",
    title: "Plan together, celebrate together.",
    detail: "Invite the people helping you plan and give everyone a shared place for the details.",
    icon: Heart,
    preview: "members",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your wedding space",
    detail: "Start a shared workspace for your celebration and its plans.",
  },
  {
    number: "02",
    title: "Bring everyone and everything together",
    detail: "Invite family members and keep events, guests, and tasks organized.",
  },
  {
    number: "03",
    title: "Celebrate and share",
    detail: "Share your wedding details and collect memories in a private gallery.",
  },
];

const themes = [
  {
    name: "Classic editorial",
    couple: "Aditi & Rahul",
    date: "18 February 2027 · Udaipur",
    style: "theme-classic",
  },
  {
    name: "Contemporary minimal",
    couple: "ADITI + RAHUL",
    date: "18.02.2027 · Jagmandir Courtyard",
    style: "theme-minimal",
  },
  {
    name: "Indian celebration",
    couple: "Aditi weds Rahul",
    date: "18 February 2027 · Rajasthan",
    style: "theme-celebration",
  },
];

const moments = [
  {
    src: "/images/marketing/haldi-celebration.jpg",
    alt: "Family celebrating together at an outdoor Haldi gathering",
    label: "Haldi celebration",
  },
  {
    src: "https://lh3.googleusercontent.com/aida-public/AB6AXuCgjMaNoP25hFB5hQzh8PUUmQiuSuftgozD2hsNrxSMzJvEQGlL4cFDIOQze_ACrFUzHsRppNvXg3vj7FikKzqEXUYt4mEq0eA4dwzffX29lxnMHtpA-pyo-Zm9p0XX3fOZeUaHtvswt_Q8q7xxoVfPd6fx0bxFyrl4XQTO3WNq-eePlyAaXXs4sboA_U2oqjtQq30NpLHH8Yjmr3kJGZxRSHkzp9gceawfsXQxjSY",
    alt: "Contemporary Indian wedding couple portrait",
    label: "The couple",
  },
  {
    src: "/images/marketing/mehendi-gathering.jpg",
    alt: "Friends and family sharing a Mehendi celebration",
    label: "Mehendi gathering",
  },
  {
    src: "/images/marketing/reception-evening.jpg",
    alt: "An Indian wedding reception in an open-air courtyard",
    label: "Reception evening",
  },
];

const faqs = [
  {
    question: "Who can use Make My Marriage?",
    answer: "Couples and the family members they invite can plan a wedding together in a shared workspace.",
  },
  {
    question: "Can family members collaborate?",
    answer: "Yes. Invite family members to join the wedding workspace and help with the planning.",
  },
  {
    question: "Do guests need to create an account?",
    answer: "Guests can respond to a digital invitation without creating a Make My Marriage account.",
  },
  {
    question: "Can I create a wedding website?",
    answer: "Yes. Share your celebration details on a wedding website with a predefined theme.",
  },
  {
    question: "Can guests share wedding photos?",
    answer: "You can create a private gallery and share a link that lets invited people view or contribute photos.",
  },
  {
    question: "Can I track wedding expenses?",
    answer: "The workspace includes an area to keep a record of your wedding expenses.",
  },
  {
    question: "Can I discover wedding vendors?",
    answer: "You can keep vendor details together with the rest of your wedding plans.",
  },
];

function FeaturePreview({ type }: { type: string }) {
  if (type === "events") {
    return (
      <div className="product-preview event-preview" aria-label="Sample event schedule and tasks">
        <div className="preview-column">
          <p className="preview-label">Event timeline</p>
          {["Haldi ceremony", "Mehendi & Sangeet", "Wedding ceremony", "Reception"].map((item, index) => (
            <div className="preview-timeline-row" key={item}><span className="preview-dot" /><span>{item}</span><small>{["16 Feb · 10:00 AM", "16–17 Feb · Evening", "18 Feb · 11:00 AM", "18 Feb · 8:00 PM"][index]}</small></div>
          ))}
        </div>
        <div className="preview-column">
          <p className="preview-label">Planning tasks</p>
          <div className="preview-task"><span>Confirm venue details</span><em>Done</em></div>
          <div className="preview-task"><span>Review guest list</span><em className="status-pending">In progress</em></div>
          <div className="preview-task"><span>Plan ceremony schedule</span><em className="status-neutral">To do</em></div>
        </div>
      </div>
    );
  }

  if (type === "guests") {
    return (
      <div className="product-preview guest-preview" aria-label="Sample guest directory">
        <div className="preview-topline"><span>Guest directory & invitations</span><span>Guest account not required</span></div>
        {["Vikram & Ananya Sharma", "Dr. Kavita Iyer", "Meera and family"].map((guest, index) => (
          <div className="preview-guest-row" key={guest}>
            <span><strong>{guest}</strong><small>{["Family · 4 guests", "Family · 2 guests", "Friends · 3 guests"][index]}</small></span>
            <em className={index === 1 ? "status-neutral" : ""}>{["Attending", "Pending", "Invited"][index]}</em>
          </div>
        ))}
        <div className="preview-rsvp"><span>Responses</span><span><i /> <i /> <i /></span></div>
      </div>
    );
  }

  if (type === "website") {
    return (
      <div className="product-preview website-preview" aria-label="Sample wedding website preview">
        <div className="website-toolbar"><span>makemymarriage.com/aditi-and-rahul</span><span className="website-tag">Classic editorial</span></div>
        <div className="website-card"><p>Together with their families</p><strong>Aditi &amp; Rahul</strong><span>18 February 2027 · Udaipur</span><div><span>Schedule</span><span>Venue</span><span>RSVP</span></div></div>
      </div>
    );
  }

  if (type === "gallery") {
    return (
      <div className="product-preview gallery-preview" aria-label="Sample private gallery layout">
        <div className="preview-topline"><span><LockKeyhole size={13} /> Private gallery · Haldi &amp; Mehendi</span><em>Invite only</em></div>
        <div className="gallery-placeholders"><div className="gallery-photo"><Image alt="Haldi celebration" fill sizes="(max-width: 680px) 28vw, 16vw" src="/images/marketing/haldi-celebration.jpg" /></div><div className="gallery-photo"><Image alt="Mehendi gathering" fill sizes="(max-width: 680px) 28vw, 16vw" src="/images/marketing/mehendi-gathering.jpg" /></div><span className="gallery-upload"><Images size={19} /> Add a photo</span></div>
        <div className="gallery-links"><span>View-only link</span><span>Photo upload link</span></div>
      </div>
    );
  }

  if (type === "expenses") {
    return (
      <div className="product-preview expenses-preview" aria-label="Sample vendor and expense records">
        <div className="vendor-preview-grid"><div><small>Saved venue</small><strong>Jagmandir Courtyard</strong><span>Udaipur · Shortlisted</span></div><div><small>Saved photographer</small><strong>Atelier Veda Studios</strong><span>Editorial · Booked</span></div></div>
        <p className="preview-label">Recorded expenses <span>Sample records</span></p>
        <div className="preview-expense-row"><span>Venue booking advance</span><strong>₹6,00,000</strong></div>
        <div className="preview-expense-row"><span>Makeup artist retainer</span><strong>₹85,000</strong></div>
      </div>
    );
  }

  return (
    <div className="product-preview members-preview" aria-label="Sample workspace members">
      <div className="preview-topline"><span>Workspace members</span><span className="invite-label">+ Invite member</span></div>
      <div className="preview-member-row"><span className="member-avatar">AR</span><span><strong>Aditi &amp; Rahul</strong><small>Couple workspace</small></span><em>Owner</em></div>
      <div className="preview-member-row"><span className="member-avatar member-avatar-alt">MS</span><span><strong>Meera Sharma</strong><small>Family member</small></span><em>Member</em></div>
    </div>
  );
}

function WorkspaceOverview() {
  return (
    <div className="workspace-preview" aria-label="Illustrative wedding workspace overview">
      <aside className="workspace-preview-sidebar"><strong>Aditi &amp; Rahul</strong><small>18 February 2027</small>{["Overview", "Events", "Tasks", "Guests", "Invitations", "Vendors", "Expenses", "Wedding website", "Gallery"].map((item, index) => <span className={index === 0 ? "active" : ""} key={item}>{item}</span>)}</aside>
      <div className="workspace-preview-main">
        <div className="workspace-summary-grid"><div><small>Wedding countdown</small><strong>328 days</strong></div><div><small>Planning progress</small><strong>68% complete</strong></div><div><small>Guest responses</small><strong>164 / 240</strong></div></div>
        <div className="workspace-lists"><div><p>Recent tasks</p><span>Finalize catering menu <em>In review</em></span><span>Send digital save-the-dates <em>Completed</em></span></div><div><p>Recent expense records</p><span>Heritage courtyard venue <b>₹12,00,000</b></span><span>Editorial photography <b>₹3,90,000</b></span></div></div>
        <small className="sample-caption">Illustrative workspace preview</small>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="marketing-page">
      <div className="marketing-shell">
        <header className="marketing-header">
          <Brand />
          <nav aria-label="Main navigation" className="marketing-nav">
            <div className="marketing-nav-links">
              <a className="nav-text-link" href="#features">Features</a>
              <a className="nav-text-link" href="#how-it-works">How it works</a>
              <a className="nav-text-link" href="#approach">Our approach</a>
              <a className="nav-text-link" href="#faq">FAQ</a>
            </div>
            <div className="marketing-nav-actions">
              {user ? <><ButtonLink href="/dashboard" variant="secondary">Dashboard</ButtonLink><LogoutButton redirectTo="/" /></> : <><ButtonLink href="/login" variant="secondary">Log in</ButtonLink><ButtonLink href="/signup">Start planning</ButtonLink></>}
            </div>
          </nav>
        </header>

        <section aria-labelledby="hero-title" className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow">A better way to plan your wedding</p>
            <h1 className="editorial hero-title" id="hero-title">Every detail, beautifully together.</h1>
            <p className="hero-description">From the first celebration to the final farewell, bring your wedding plans, people, guests, and memories together in one thoughtfully designed space.</p>
            <div className="hero-actions"><ButtonLink href="/signup">Start planning <ArrowRight aria-hidden="true" size={17} /></ButtonLink><a className="understated-link hero-secondary-link" href="#features">Explore features</a></div>
            <p className="hero-note"><Heart aria-hidden="true" size={15} /> One shared space for the people and moments that matter.</p>
          </div>

          <div aria-label="Illustrative wedding workspace dashboard" className="hero-dashboard" role="group">
            <Card className="dashboard-preview">
              <div className="dashboard-preview-header"><div><p className="eyebrow">Wedding workspace · Sample</p><h2>Good morning, Aditi &amp; Rahul</h2></div><span className="dashboard-preview-date">18 February 2027<br /><small>328 days remaining</small></span></div>
              <div className="dashboard-preview-grid">
                <section className="dashboard-panel" aria-label="Upcoming events"><div className="dashboard-panel-heading"><h3>Upcoming events</h3><span>5 celebrations</span></div><ul className="dashboard-event-list"><li><span>Haldi ceremony</span><time>16 Feb · 10:00 AM</time></li><li><span>Mehendi</span><time>16 Feb · 4:00 PM</time></li><li><span>Sangeet</span><time>17 Feb · 7:30 PM</time></li><li><span>Wedding ceremony</span><time>18 Feb · 11:00 AM</time></li><li><span>Reception</span><time>18 Feb · 8:00 PM</time></li></ul></section>
                <section className="dashboard-panel" aria-label="Task overview"><div className="dashboard-panel-heading"><h3>Task overview</h3><span className="completion-pill">68% complete</span></div><div aria-label="Sample progress" className="progress-track"><span /></div><ul className="dashboard-task-list"><li><span>Finalize venue</span><small>Done</small></li><li><span>Confirm guest list</span><small>In progress</small></li><li><span>Review invitations</span><small>Pending</small></li><li><span>Coordinate photography</span><small>Done</small></li></ul></section>
                <section className="dashboard-panel" aria-label="Guest overview"><div className="dashboard-panel-heading"><h3>Guest overview</h3></div><div className="guest-stat-grid"><div><strong>240</strong><span>Invited</span></div><div><strong>164</strong><span>Confirmed</span></div><div><strong>76</strong><span>Pending</span></div></div></section>
                <section className="dashboard-panel" aria-label="Expense overview"><div className="dashboard-panel-heading"><h3>Expense overview</h3><strong>₹18,40,000</strong></div><ul className="dashboard-expense-list"><li><span>Venue</span><strong>₹12,00,000</strong></li><li><span>Photography</span><strong>₹3,90,000</strong></li><li><span>Floral and décor</span><strong>₹2,50,000</strong></li></ul></section>
              </div>
            </Card>
          </div>
        </section>

        <div className="homepage-benefits" aria-label="Workspace highlights"><span><UsersRound size={15} /> One shared wedding workspace</span><span><CalendarDays size={15} /> Plans and schedules together</span><span><Check size={15} /> Guests and invitations organized</span><span><Images size={15} /> Share memories through galleries</span></div>

        <section aria-labelledby="approach-heading" className="content-section approach-section" id="approach">
          <div className="section-intro"><p className="eyebrow">Our approach</p><h2 className="editorial" id="approach-heading">A beautiful celebration deserves a better way to organize it.</h2><p>Wedding planning brings together details, conversations, people, and decisions. Keeping everyone in the loop can be difficult when plans are spread across places.</p></div>
          <div className="approach-table"><div className="approach-table-head"><span>Planning moment</span><span>The challenge</span><span>With Make My Marriage</span></div><div><strong>Too many moving pieces</strong><span>Events, schedules, and tasks scattered across conversations and notes.</span><span>Keep wedding details together in one shared workspace.</span></div><div><strong>Guest coordination</strong><span>Guest lists, invitations, and responses are difficult to track.</span><span>Manage guest details, digital invitations, and responses together.</span></div><div><strong>Shared responsibilities</strong><span>Important details get lost when family members are involved.</span><span>Bring the people helping with the wedding into one workspace.</span></div></div>
        </section>

        <section aria-labelledby="features-heading" className="content-section features-section" id="features">
          <div className="section-intro"><p className="eyebrow">Core features</p><h2 className="editorial" id="features-heading">Everything that brings a wedding together.</h2><p>From the first planning conversation to the memories you share afterwards, keep important details in one place.</p></div>
          <div className="feature-showcases">{features.map(({ number, eyebrow, title, detail, icon: Icon, preview }, index) => <article className={`feature-showcase ${index % 2 ? "feature-showcase-reverse" : ""}`} id={`feature-${preview}`} key={number}><div className="feature-showcase-copy"><p className="eyebrow"><span>{number} · </span>{eyebrow}</p><h3 className="editorial">{title}</h3><p>{detail}</p><span className="showcase-icon"><Icon size={18} strokeWidth={1.6} /></span></div><FeaturePreview type={preview} /></article>)}</div>
        </section>

        <section aria-labelledby="workspace-heading" className="content-section workspace-overview-section"><div className="section-intro centered-intro"><p className="eyebrow">Product experience</p><h2 className="editorial" id="workspace-heading">One workspace. A more organized wedding journey.</h2><p>See how the important parts of your wedding can come together in one place.</p></div><WorkspaceOverview /></section>

        <section aria-labelledby="steps-heading" className="content-section steps-section" id="how-it-works"><div className="section-intro steps-intro"><p className="eyebrow">How it works</p><h2 className="editorial" id="steps-heading">From the first plan to the big day.</h2><p>Get started simply. Bring your wedding details together and make planning a shared experience.</p></div><div className="steps-grid">{steps.map(({ number, title, detail }) => <article className="step-card" key={number}><span className="eyebrow">Step {number}</span><h3>{title}</h3><p>{detail}</p><div className="step-preview">{number === "01" ? <span>Aditi &amp; Rahul · 18 Feb 2027</span> : number === "02" ? <span>Family members <i /></span> : <span>Wedding website &amp; gallery <Check size={14} /></span>}</div></article>)}</div></section>

        <section aria-labelledby="themes-heading" className="content-section themes-section"><div className="section-intro"><p className="eyebrow">Predefined themes</p><h2 className="editorial" id="themes-heading">Your wedding deserves its own beautiful space.</h2><p>Share your story and wedding details through a dedicated wedding website.</p></div><div className="theme-grid">{themes.map(({ name, couple, date, style }) => <article className={`theme-card ${style}`} key={name}><span className="eyebrow">Wedding website preview</span><div className="theme-card-content"><small>Together with their families</small><h3 className="editorial">{couple}</h3><p>{date}</p><span>Schedule · Venue · RSVP</span></div><div className="theme-card-footer"><strong>{name}</strong><span>Sample theme preview</span></div></article>)}</div></section>

        <section aria-labelledby="moments-heading" className="moments-section stitch-moments-section"><div className="moments-copy"><p className="eyebrow">Private galleries</p><h2 className="editorial" id="moments-heading">The moments worth keeping, together.</h2><p>Create private galleries for your celebrations and invite friends and family to view or contribute photos through unique sharing links.</p><div className="gallery-access-note"><div className="gallery-access-heading"><span><LockKeyhole size={14} /> Private gallery access</span><em>Protected</em></div><div className="gallery-access-links"><span>View-only link <strong>Share with guests</strong></span><span>Photo-upload link <strong>Collect family photos</strong></span></div></div></div><div className="moments-grid">{moments.map(({ src, alt, label }, index) => <figure className={`moment-card moment-card-${index + 1}`} key={label}><Image alt={alt} fill sizes="(max-width: 680px) 90vw, 28vw" src={src} /><figcaption>{label}</figcaption></figure>)}</div></section>

        <section aria-labelledby="privacy-heading" className="content-section privacy-section" id="privacy"><div className="privacy-copy"><p className="eyebrow">Privacy and trust</p><h2 className="editorial" id="privacy-heading">Your wedding details deserve thoughtful care.</h2><p>Your workspace is for the people you invite and the details you choose to share.</p></div><div className="privacy-grid"><article><LockKeyhole size={18} /><h3>Private workspace</h3><p>Wedding planning details are available to workspace members.</p></article><article><Images size={18} /><h3>Gallery links you control</h3><p>Share gallery access with invited guests using private links.</p></article><article><ShieldCheck size={18} /><h3>Personal accounts</h3><p>Sign in to your account to access your wedding workspace.</p></article></div></section>

        <section aria-labelledby="faq-heading" className="content-section faq-section" id="faq"><div className="section-intro"><p className="eyebrow">FAQ</p><h2 className="editorial" id="faq-heading">A few things you might be wondering.</h2></div><div className="faq-list">{faqs.map(({ question, answer }) => <details className="faq-item" key={question}><summary>{question}<span aria-hidden="true" className="faq-plus" /></summary><p>{answer}</p></details>)}</div></section>

        <section aria-labelledby="final-cta-heading" className="final-cta"><p className="eyebrow">Make My Marriage</p><h2 className="editorial" id="final-cta-heading">Make room for the moments. We’ll help organize the details.</h2><p>Bring your wedding plans, people, and memories together in one thoughtfully designed space.</p><ButtonLink href="/signup">Start planning <ArrowRight aria-hidden="true" size={17} /></ButtonLink><span className="cta-caption">Every detail, beautifully together.</span></section>

        <footer className="marketing-footer"><div className="footer-brand"><Brand /><p>Every detail, beautifully together.</p></div><div className="footer-column"><strong>Product</strong><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#themes-heading">Wedding website</a><a href="#feature-gallery">Private galleries</a></div><div className="footer-column"><strong>Company</strong><a href="#approach">Our approach</a><a href="#faq">FAQ</a></div><div className="footer-column"><strong>Account</strong><a href="/login">Log in</a><a href="/signup">Start planning</a></div><div className="footer-column"><strong>Legal</strong><a href="#privacy">Privacy and trust</a></div><p className="footer-copyright">© 2026 Make My Marriage. All rights reserved.</p></footer>
      </div>
    </main>
  );
}
