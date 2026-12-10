import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Globe2,
  Heart,
  Images,
  UsersRound,
  Video,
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
    title: "Events and tasks",
    detail: "Keep the celebration schedule and next steps clear for everyone in your workspace.",
    icon: CalendarDays,
  },
  {
    title: "Guests, invitations, and RSVPs",
    detail: "Gather guest details, share digital invitations, and keep responses together.",
    icon: UsersRound,
  },
  {
    title: "Vendors and expenses",
    detail: "Save the vendors you find and maintain a simple record of wedding expenses.",
    icon: CircleDollarSign,
  },
  {
    title: "Your wedding website",
    detail: "Share the important details of your celebration with a dedicated wedding page.",
    icon: Globe2,
  },
  {
    title: "Private photo galleries",
    detail: "Give family and friends private links to view or contribute celebration photos.",
    icon: Images,
  },
  {
    title: "Plan with your family",
    detail: "Invite the people closest to you to help organize the details in one shared space.",
    icon: Heart,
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
    title: "Bring your people together",
    detail: "Invite family members to help with events, guests, and tasks.",
  },
  {
    number: "03",
    title: "Plan and share the details",
    detail: "Keep your plans organized and share the moments with your guests.",
  },
];

const faqs = [
  {
    question: "Can family members help plan the wedding?",
    answer:
      "Yes. A wedding workspace has an Owner and invited Members who can collaborate on the plans.",
  },
  {
    question: "Do guests need an account to RSVP?",
    answer:
      "No. Guests can respond to a digital invitation without creating a Make My Marriage account.",
  },
  {
    question: "Can I share wedding photos with guests?",
    answer:
      "Yes. Private gallery links can let invited people view photos or contribute their own.",
  },
  {
    question: "Can I make a wedding website?",
    answer:
      "Yes. You can share your celebration details on a wedding website with a predefined theme.",
  },
];

const moments = [
  {
    src: "/images/marketing/haldi-celebration.jpg",
    alt: "Family and friends celebrating together at an outdoor Haldi gathering",
    label: "The celebrations",
  },
  {
    src: "/images/marketing/reception-evening.jpg",
    alt: "An intimate wedding reception in a warmly lit courtyard",
    label: "The little details",
  },
  {
    src: "/images/marketing/mehendi-gathering.jpg",
    alt: "Friends and family sharing a relaxed Mehendi celebration",
    label: "The people you love",
  },
];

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
              <a className="nav-text-link" href="#faq">FAQ</a>
            </div>
            <div className="marketing-nav-actions">
              {user ? (
                <>
                  <ButtonLink href="/dashboard" variant="secondary">Dashboard</ButtonLink>
                  <LogoutButton redirectTo="/" />
                </>
              ) : (
                <>
                  <ButtonLink href="/login" variant="secondary">Log in</ButtonLink>
                  <ButtonLink href="/signup">Get started</ButtonLink>
                </>
              )}
            </div>
          </nav>
        </header>

        <section aria-labelledby="hero-title" className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow">A better way to plan your wedding</p>
            <h1 className="editorial hero-title" id="hero-title">Every detail, beautifully together.</h1>
            <p className="hero-description">
              Bring your events, guests, plans, and family into one thoughtful space for your celebration.
            </p>
            <div className="hero-actions">
              <ButtonLink href="/signup">
                Create your workspace <ArrowRight aria-hidden="true" size={17} />
              </ButtonLink>
              <a className="understated-link hero-secondary-link" href="#features">Explore features</a>
            </div>
            <p className="hero-note"><Heart aria-hidden="true" size={15} /> Made for planning together</p>
          </div>

          <div aria-label="Sample wedding workspace dashboard" className="hero-dashboard" role="group">
            <Card className="dashboard-preview">
              <div className="dashboard-preview-header">
                <div>
                  <p className="eyebrow">Sample wedding workspace</p>
                  <h2>Good morning, Aditi &amp; Rahul</h2>
                </div>
                <span className="dashboard-preview-date">18 February 2027</span>
              </div>

              <div className="dashboard-preview-grid">
                <section className="dashboard-panel" aria-label="Upcoming events">
                  <div className="dashboard-panel-heading"><h3>Upcoming events</h3><span>5 celebrations</span></div>
                  <ul className="dashboard-event-list">
                    <li><span>Haldi ceremony</span><time>16 Feb · 10:00 AM</time></li>
                    <li><span>Mehendi</span><time>16 Feb · 4:00 PM</time></li>
                    <li><span>Sangeet</span><time>17 Feb · 7:30 PM</time></li>
                    <li><span>Wedding ceremony</span><time>18 Feb · 11:00 AM</time></li>
                    <li><span>Reception</span><time>18 Feb · 8:00 PM</time></li>
                  </ul>
                </section>

                <section className="dashboard-panel" aria-label="Task overview">
                  <div className="dashboard-panel-heading"><h3>Task overview</h3><span className="completion-pill">68% complete</span></div>
                  <div aria-label="68 percent complete" className="progress-track"><span /></div>
                  <ul className="dashboard-task-list">
                    <li><span>Finalize venue</span><small>Done</small></li>
                    <li><span>Confirm guest list</span><small>In progress</small></li>
                    <li><span>Review invitations</span><small>Pending</small></li>
                    <li><span>Coordinate photography</span><small>Done</small></li>
                  </ul>
                </section>

                <section className="dashboard-panel" aria-label="Guest overview">
                  <div className="dashboard-panel-heading"><h3>Guest overview</h3></div>
                  <div className="guest-stat-grid">
                    <div><strong>240</strong><span>Invited</span></div>
                    <div><strong>164</strong><span>Confirmed</span></div>
                    <div><strong>76</strong><span>Pending</span></div>
                  </div>
                </section>

                <section className="dashboard-panel" aria-label="Expense overview">
                  <div className="dashboard-panel-heading"><h3>Expense overview</h3><strong>₹18,40,000</strong></div>
                  <ul className="dashboard-expense-list">
                    <li><span>Heritage courtyard venue</span><strong>₹12,00,000</strong></li>
                    <li><span>Editorial photography</span><strong>₹3,90,000</strong></li>
                    <li><span>Floral and décor</span><strong>₹2,50,000</strong></li>
                  </ul>
                </section>
              </div>
            </Card>
            <div aria-hidden="true" className="hero-decoration hero-decoration-one" />
            <div aria-hidden="true" className="hero-decoration hero-decoration-two" />
          </div>
        </section>

        <section aria-labelledby="features-heading" className="content-section features-section" id="features">
          <div className="section-intro">
            <p className="eyebrow">Everything in its place</p>
            <h2 className="editorial" id="features-heading">A little more organized.<br />A lot more together.</h2>
            <p>Thoughtful tools for the plans, people, and memories that make your celebration yours.</p>
          </div>
          <div className="feature-grid">
            {features.map(({ title, detail, icon: Icon }, index) => (
              <Card className="feature-card" key={title}>
                <span className="feature-icon"><Icon aria-hidden="true" size={21} strokeWidth={1.6} /></span>
                <span className="feature-number">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{detail}</p>
                <ArrowRight aria-hidden="true" className="feature-arrow" size={17} />
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="moments-heading" className="moments-section">
          <div className="moments-copy">
            <p className="eyebrow">For every moment that matters</p>
            <h2 className="editorial" id="moments-heading">Make room for the moments.</h2>
            <p>
              Keep the practical details close, so you can spend more time with the people who make the day yours.
            </p>
            <a className="text-arrow-link" href="#how-it-works">See how it works <ArrowRight aria-hidden="true" size={16} /></a>
          </div>
          <div className="moments-grid">
            {moments.map(({ src, alt, label }, index) => (
              <figure className={`moment-card moment-card-${index + 1}`} key={src}>
                <Image alt={alt} fill sizes="(max-width: 760px) 90vw, 30vw" src={src} />
                <figcaption>{label}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="content-section steps-section" id="how-it-works">
          <div className="section-intro steps-intro">
            <p className="eyebrow">A simple place to begin</p>
            <h2 className="editorial" id="steps-heading">Plan together, one step at a time.</h2>
          </div>
          <div className="steps-grid">
            {steps.map(({ number, title, detail }) => (
              <article className="step-card" key={number}>
                <span className="step-number">{number}</span>
                <h3>{title}</h3>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="livestream-heading" className="livestream-note">
          <span className="livestream-icon"><Video aria-hidden="true" size={21} /></span>
          <div>
            <p className="eyebrow">For loved ones near and far</p>
            <h2 className="editorial" id="livestream-heading">Share the celebration, wherever they are.</h2>
            <p>Add your YouTube livestream details to your wedding workspace for guests to find.</p>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="content-section faq-section" id="faq">
          <div className="section-intro">
            <p className="eyebrow">A few helpful details</p>
            <h2 className="editorial" id="faq-heading">Questions, answered.</h2>
          </div>
          <div className="faq-list">
            {faqs.map(({ question, answer }) => (
              <details className="faq-item" key={question}>
                <summary>{question}<span aria-hidden="true" className="faq-plus" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="final-cta-heading" className="final-cta">
          <div className="final-cta-flower" aria-hidden="true"><Heart size={32} strokeWidth={1.2} /></div>
          <p className="eyebrow">Your celebration starts here</p>
          <h2 className="editorial" id="final-cta-heading">Make a little space for what matters.</h2>
          <p>Bring your plans and your people together.</p>
          <ButtonLink href="/signup">Get started <ArrowRight aria-hidden="true" size={17} /></ButtonLink>
        </section>

        <footer className="marketing-footer">
          <div className="footer-brand"><Brand /><p>A thoughtful space for your celebration.</p></div>
          <nav aria-label="Footer navigation" className="footer-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
            <a href="/login">Log in</a>
          </nav>
          <p className="footer-copyright">© 2026 Make My Marriage</p>
        </footer>
      </div>
    </main>
  );
}
