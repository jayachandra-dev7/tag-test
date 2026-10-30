import { Link } from "react-router-dom";
import { track } from "../citeimpact.js";

export default function Features() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Everything you need to launch confidently</h1>
          <p>Three pillars that make campaign measurement trustworthy from day one.</p>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="audience-callout">
            <strong>Audience test hook:</strong> visitors who land here but never visit{" "}
            <Link to="/pricing">/pricing</Link> are the{" "}
            <strong>"features-only, no pricing"</strong> segment — useful for retargeting people
            who are interested but haven't seen pricing yet.
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <h3>Consent-gated tagging</h3>
              <p>
                A single script tag loads Meta Pixel and GA4 only after a visitor explicitly
                accepts cookies — nothing fires before that.
              </p>
            </div>
            <div className="feature-card">
              <h3>Structured events</h3>
              <p>
                Every interaction is tracked as a named event with clean, non-personal
                parameters, ready for both ad platforms.
              </p>
            </div>
            <div className="feature-card">
              <h3>Built-in debug console</h3>
              <p>
                A live event log and status panel let you verify exactly what fired, when, and
                with which event ID — without opening DevTools.
              </p>
            </div>
          </div>

          <p style={{ marginTop: "2rem" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => track("LearnMore")}
            >
              Learn more
            </button>
          </p>
        </div>
      </section>
    </>
  );
}
