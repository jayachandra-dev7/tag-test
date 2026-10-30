import { useNavigate } from "react-router-dom";
import { track } from "../citeimpact.js";

export default function Contact() {
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();
    // Form fields (name/email/company/message) are intentionally never
    // read into any track() call below.
    track("Lead");
    track("book_demo");
    navigate("/thank-you");
  }

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Request a demo</h1>
          <p>Tell us a bit about your team. Submitting fires Lead and book_demo events.</p>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="audience-callout">
            <strong>Audience test hook:</strong> a successful submission fires{" "}
            <code>book_demo</code>, which feeds the <strong>demo-requesters</strong> audience in
            both Meta and GA4.
          </div>

          <form id="contact-form" noValidate onSubmit={handleSubmit}>
            <label htmlFor="name">
              Name
              <input type="text" id="name" name="name" autoComplete="name" required />
            </label>
            <label htmlFor="email">
              Email
              <input type="email" id="email" name="email" autoComplete="email" required />
            </label>
            <label htmlFor="company">
              Company
              <input type="text" id="company" name="company" autoComplete="organization" />
            </label>
            <label htmlFor="message">
              Message
              <textarea id="message" name="message" rows={4} />
            </label>
            <button type="submit" className="btn btn-primary">
              Request demo
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
