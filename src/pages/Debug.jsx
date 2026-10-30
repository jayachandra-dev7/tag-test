import { useEffect, useRef, useState } from "react";
import { track, resetConsent, status, getLog, getCiteImpact } from "../citeimpact.js";

export default function Debug() {
  const [tagStatus, setTagStatus] = useState(status());
  const [log, setLog] = useState(getLog());
  const clearedBeforeRef = useRef(0);

  useEffect(() => {
    document.title = "CiteImpact Demo — Debug";
    let meta = document.querySelector('meta[name="robots"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex, nofollow";

    const interval = setInterval(() => {
      setTagStatus(status());
      setLog(getLog().slice(clearedBeforeRef.current));
    }, 1000);

    return () => {
      clearInterval(interval);
      if (created) meta.remove();
    };
  }, []);

  const cfg = getCiteImpact()?.config ?? { metaId: "", ga4Id: "", clientId: "" };

  function handleReset() {
    resetConsent();
    window.location.reload();
  }

  function handleClear() {
    clearedBeforeRef.current = getLog().length;
    setLog([]);
  }

  return (
    <section>
      <div className="container">
        <h1>Debug console</h1>
        <p>Live tag status and event log for this browser session.</p>

        <div className="status-grid">
          <StatusCard label="Consent" value={tagStatus.consent} cls={tagStatus.consent === "granted" ? "ok" : tagStatus.consent === "denied" ? "bad" : ""} />
          <StatusCard label="Meta loaded" value={tagStatus.meta ? "yes" : "no"} cls={tagStatus.meta ? "ok" : "bad"} />
          <StatusCard label="GA4 loaded" value={tagStatus.ga4 ? "yes" : "no"} cls={tagStatus.ga4 ? "ok" : "bad"} />
          <StatusCard label="Meta Pixel ID" value={cfg.metaId || "(none)"} />
          <StatusCard label="GA4 Measurement ID" value={cfg.ga4Id || "(none)"} />
          <StatusCard label="Client ID" value={cfg.clientId || "(none)"} />
        </div>

        <div className="debug-actions">
          <button type="button" className="btn btn-secondary" onClick={() => track("PageView")}>
            Send test PageView
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => track("Lead")}>
            Send test Lead
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Reset consent
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleClear}>
            Clear log
          </button>
        </div>

        <h2>Event log</h2>
        <p className="section-intro">
          Refreshes every second from <code>CiteImpact.getLog()</code>. "Clear log" only clears
          this table's display — it does not clear the tag's internal in-memory log (the script
          exposes no method to do that), so events sent after a clear will still include earlier
          entries if you reload.
        </p>

        {log.length === 0 ? (
          <p className="event-log-empty">No events yet.</p>
        ) : (
          <table className="event-log">
            <thead>
              <tr>
                <th>Name</th>
                <th>Params</th>
                <th>Event ID</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {log
                .slice()
                .reverse()
                .map((entry) => (
                  <tr key={entry.event_id}>
                    <td>{entry.name}</td>
                    <td className="params">{JSON.stringify(entry.params)}</td>
                    <td>{entry.event_id}</td>
                    <td>{entry.ts}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function StatusCard({ label, value, cls = "" }) {
  return (
    <div className="status-card">
      <div className="label">{label}</div>
      <div className={`value ${cls}`}>{String(value)}</div>
    </div>
  );
}
