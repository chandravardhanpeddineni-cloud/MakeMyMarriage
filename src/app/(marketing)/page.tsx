import { ArrowRight, Check, UsersRound } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const planningAreas = [
  { title: "Plan the day", detail: "Events, schedules, and tasks in one shared space.", icon: Check },
  { title: "Bring everyone in", detail: "Keep family, guests, and responses together.", icon: UsersRound },
  { title: "Keep the memories", detail: "A wedding website and private photo gallery for your people.", icon: ArrowRight },
];

export default function HomePage() {
  return (
    <main className="marketing-shell">
      <header className="marketing-header">
        <Brand />
        <nav aria-label="Main navigation" className="marketing-nav">
          <ButtonLink href="/login" variant="secondary">Log in</ButtonLink>
          <ButtonLink href="/signup">Get started</ButtonLink>
        </nav>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">Your day, thoughtfully planned</p>
          <h1 className="editorial hero-title">A beautiful beginning, made together.</h1>
          <p className="hero-description">
            Bring your people, plans, and precious details together in one calm place.
          </p>
          <div className="hero-actions">
            <ButtonLink href="/signup">Create your workspace <ArrowRight aria-hidden="true" size={16} /></ButtonLink>
            <ButtonLink href="/login" variant="secondary">I already have an account</ButtonLink>
          </div>
        </div>

        <div aria-label="Soft ivory and sand abstract artwork" className="hero-art">
          <div className="hero-art-orbit hero-art-orbit-outer" />
          <div className="hero-art-orbit hero-art-orbit-inner" />
          <div className="hero-art-sun" />
          <p className="hero-art-caption">A shared home for the plans, people, and moments that make your celebration yours.</p>
        </div>
      </section>

      <section aria-labelledby="planning-heading" className="planning-section">
        <div className="section-heading">
          <p className="eyebrow">All the details, together</p>
          <h2 className="editorial" id="planning-heading">Room for everything that matters.</h2>
        </div>
        <div className="planning-grid">
          {planningAreas.map(({ title, detail, icon: Icon }) => (
            <Card className="planning-card" key={title}>
              <Icon aria-hidden="true" className="planning-icon" size={20} strokeWidth={1.6} />
              <h3>{title}</h3>
              <p>{detail}</p>
            </Card>
          ))}
        </div>
      </section>

      <footer className="marketing-footer">
        <Brand />
        <p>A thoughtful space for your celebration.</p>
      </footer>
    </main>
  );
}
