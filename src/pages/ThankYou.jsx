import { Link } from "react-router-dom";

export default function ThankYou() {
  return (
    <section className="hero">
      <div className="container">
        <h1>Thanks — we'll be in touch</h1>
        <p>
          Your demo request was received. In the full product, this is where a{" "}
          <code>book_demo</code> conversion would already be building your{" "}
          <strong>demo-requesters</strong> audience in Meta and GA4.
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
