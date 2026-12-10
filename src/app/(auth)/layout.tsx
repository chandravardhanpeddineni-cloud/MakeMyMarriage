import Image from "next/image";
import Link from "next/link";
import loginPhoto from "../../../docs/stitch-designs/desktop/previews/editorial-candid-photograph-of-a-contemporary-indian-wedding-couple-stan.jpg";

function AuthWordmark() {
  return (
    <Link aria-label="Make My Marriage home" className="auth-wordmark" href="/">
      <span aria-hidden="true" className="auth-wordmark-symbol">
        <svg fill="none" viewBox="0 0 24 24"><circle cx="9.25" cy="12" r="5.25" /><circle cx="14.75" cy="12" r="5.25" /></svg>
      </span>
      <span>Make My Marriage</span>
    </Link>
  );
}

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="auth-layout">
      <aside className="auth-story-panel">
        <div className="auth-desktop-brand"><AuthWordmark /></div>
        <div className="auth-story-content">
          <div className="auth-photo-card">
            <Image
              alt="A couple celebrating together beneath sandstone arches"
              className="auth-story-photo"
              fill
              preload
              sizes="(max-width: 1023px) 100vw, 50vw"
              src={loginPhoto}
            />
          </div>
          <div className="auth-story-copy">
            <h1>Your wedding journey, all in one place.</h1>
            <p>Welcome back. Pick up where you left off and keep every detail beautifully together.</p>
          </div>
        </div>
        <footer className="auth-story-footer">
          <span>EDITORIAL WEDDING SANCTUARY</span>
          <span>Est. 2025</span>
        </footer>
      </aside>
      <section className="auth-form-panel">
        <div className="auth-mobile-brand"><AuthWordmark /></div>
        <div className="auth-form-card">{children}</div>
      </section>
    </main>
  );
}
