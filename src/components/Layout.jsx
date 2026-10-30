import { NavLink } from "react-router-dom";
import { resetConsent } from "../citeimpact.js";
import ConsentBanner from "./ConsentBanner.jsx";

export default function Layout({ children, onChangeCookieChoice, resetSignal }) {
  return (
    <>
      <header className="site-header">
        <div className="container">
          <NavLink className="brand" to="/">
            Cite<span>Impact</span>
          </NavLink>
          <nav className="main-nav" aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/features">Features</NavLink>
            <NavLink to="/pricing">Pricing</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer">
        <div className="container">
          <span>&copy; 2026 CiteImpact Demo. For testing purposes only.</span>
          <div className="footer-links">
            <NavLink to="/privacy">Privacy policy</NavLink>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                resetConsent();
                onChangeCookieChoice();
              }}
            >
              Change cookie choice
            </a>
            <NavLink to="/debug">Debug</NavLink>
          </div>
        </div>
      </footer>

      <ConsentBanner resetSignal={resetSignal} />
    </>
  );
}
