import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";

const measurementId =
  import.meta.env.VITE_GA_MEASUREMENT_ID || "G-VRPCLV3VX3";

function ensureAnalytics() {
  if (!measurementId || typeof window === "undefined") {
    return;
  }

  if (!window.dataLayer) {
    window.dataLayer = [];
  }

  if (!window.gtag) {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  if (document.querySelector(`script[data-ga="${measurementId}"]`)) {
    return;
  }

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  script.dataset.ga = measurementId;
  document.head.appendChild(script);

  window.gtag("js", new Date());
  window.gtag("config", measurementId, { send_page_view: false });
}

function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined") {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...params });

  if (window.gtag && measurementId) {
    window.gtag("event", eventName, params);
  }
}

function Layout({ children }) {
  return (
    <div className="shell">
      <header className="site-header">
        <div>
          <p className="kicker">GA4 Sandbox</p>
          <h1>Tag Test</h1>
        </div>
        <nav className="nav">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
      </header>
      {children}
    </div>
  );
}

function HomePage() {
  return (
    <main className="page-grid">
      <section className="card hero-card">
        <p className="eyebrow">Route 1</p>
        <h2>Test pageviews and CTA clicks</h2>
        <p className="body-copy">
          Use this page to confirm the GA4 config loads and route-based pageview
          events fire correctly in a React single-page app.
        </p>
        <div className="actions">
          <button
            className="button button-primary"
            type="button"
            onClick={() =>
              trackEvent("select_promo", {
                page_name: "home",
                cta_name: "hero_primary"
              })
            }
          >
            Fire Hero CTA
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={() =>
              trackEvent("generate_lead", {
                page_name: "home",
                lead_source: "demo_banner"
              })
            }
          >
            Fire Lead Event
          </button>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Suggested checks</p>
        <ul className="checklist">
          <li>`page_view` on initial load</li>
          <li>`select_promo` from the hero CTA</li>
          <li>`generate_lead` from the secondary button</li>
        </ul>
      </section>
    </main>
  );
}

function PricingPage() {
  return (
    <main className="page-grid">
      <section className="card">
        <p className="eyebrow">Route 2</p>
        <h2>Pricing interactions</h2>
        <p className="body-copy">
          This page gives you another route plus a different event shape for GA4
          validation.
        </p>
        <div className="pricing-grid">
          {["Starter", "Growth", "Scale"].map((plan) => (
            <button
              key={plan}
              className="plan-card"
              type="button"
              onClick={() =>
                trackEvent("view_item", {
                  page_name: "pricing",
                  item_list_name: "plans",
                  item_name: plan
                })
              }
            >
              <span>{plan}</span>
              <strong>
                {plan === "Starter"
                  ? "$19"
                  : plan === "Growth"
                    ? "$49"
                    : "$99"}
              </strong>
            </button>
          ))}
        </div>
      </section>

      <section className="card accent-card">
        <p className="eyebrow">Media test</p>
        <h3>Video play event</h3>
        <p className="body-copy">
          Click the action below to simulate an engagement event without needing
          a real embedded player.
        </p>
        <button
          className="button button-dark"
          type="button"
          onClick={() =>
            trackEvent("video_start", {
              page_name: "pricing",
              video_title: "product_walkthrough"
            })
          }
        >
          Simulate Video Start
        </button>
      </section>
    </main>
  );
}

function ContactPage() {
  function handleSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    trackEvent("sign_up", {
      page_name: "contact",
      form_name: "newsletter_signup",
      email_domain: String(formData.get("email")).split("@")[1] || "unknown"
    });

    event.currentTarget.reset();
    window.alert("Form event sent to GA4 and dataLayer.");
  }

  return (
    <main className="page-grid">
      <section className="card">
        <p className="eyebrow">Route 3</p>
        <h2>Form submission test</h2>
        <p className="body-copy">
          Submit the form to send a GA4-style signup event and inspect the
          payload in Tag Assistant or GA4 DebugView.
        </p>
      </section>

      <section className="card">
        <form className="form" onSubmit={handleSubmit}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" type="text" placeholder="Alex Doe" required />

          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="alex@example.com"
            required
          />

          <button className="button button-primary" type="submit">
            Submit Test Form
          </button>
        </form>
      </section>
    </main>
  );
}

function RouteTracker() {
  const location = useLocation();

  useEffect(() => {
    const pageTitle =
      location.pathname === "/"
        ? "Tag Test | Home"
        : `Tag Test | ${location.pathname.slice(1)}`;

    document.title = pageTitle;
    ensureAnalytics();
    trackEvent("page_view", {
      page_location: window.location.href,
      page_path: location.pathname,
      page_title: pageTitle,
      test_source: "loclshop_test"
    });
  }, [location]);

  return null;
}

export default function App() {
  return (
    <>
      <RouteTracker />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Routes>
      </Layout>
    </>
  );
}
