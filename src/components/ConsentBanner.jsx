import { useCallback, useEffect, useRef, useState } from "react";
import { grantConsent, revokeConsent, consentState } from "../citeimpact.js";

export default function ConsentBanner({ resetSignal }) {
  const [visible, setVisible] = useState(false);
  const acceptRef = useRef(null);

  const sync = useCallback(() => {
    const state = consentState();
    setVisible(state !== "granted" && state !== "denied");
  }, []);

  useEffect(() => {
    sync();
  }, [sync, resetSignal]);

  useEffect(() => {
    if (visible && acceptRef.current) acceptRef.current.focus();
  }, [visible]);

  if (!visible) return null;

  return (
    <div id="ci-consent-banner" role="dialog" aria-label="Cookie consent" aria-live="polite">
      <div className="container">
        <p>
          We use cookies for analytics and advertising (Meta Pixel, Google Analytics). No
          tracking scripts load until you accept. See our{" "}
          <a href="/privacy">privacy policy</a>.
        </p>
        <div className="consent-actions">
          <button
            type="button"
            className="btn btn-secondary"
            aria-label="Decline cookies"
            onClick={() => {
              revokeConsent();
              setVisible(false);
            }}
          >
            Decline
          </button>
          <button
            type="button"
            className="btn btn-primary"
            aria-label="Accept cookies"
            ref={acceptRef}
            onClick={() => {
              grantConsent();
              setVisible(false);
            }}
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
