import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Ship campaigns you can actually measure</h1>
          <p>
            CiteImpact Demo is a fake product used to prove that Meta Pixel and GA4 events fire
            correctly, respect visitor consent, and build the right audiences — before you spend a
            single ad dollar.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/pricing">
              View pricing
            </Link>
            <Link className="btn btn-secondary" to="/contact">
              Request a demo
            </Link>
          </div>
        </div>
      </section>

      <section>
        <div className="container">
          <h2>Why teams use this test site</h2>
          <p className="section-intro">
            Every page on this site is instrumented with a single consent-gated tag. Nothing from
            Meta or Google loads until a visitor accepts cookies.
          </p>
          <div className="feature-grid">
            <div className="feature-card">
              <h3>Consent-first</h3>
              <p>No pixel, no gtag, no beacon until Accept is clicked.</p>
            </div>
            <div className="feature-card">
              <h3>Clean events</h3>
              <p>Every event is a named, structured object — never raw form data.</p>
            </div>
            <div className="feature-card">
              <h3>Audience-ready</h3>
              <p>Page visits and conversions map directly to Meta and GA4 audiences.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
