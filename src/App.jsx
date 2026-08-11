import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

const measurementId =
  import.meta.env.VITE_GA_MEASUREMENT_ID || "G-VRPCLV3VX3";

function limitValue(value) {
  return value ? String(value).slice(0, 100) : undefined;
}

function getCollectionParams() {
  if (typeof window === "undefined") {
    return {};
  }

  const params = new URLSearchParams(window.location.search);
  const referrer = document.referrer || "";
  let referrerDomain = "";

  try {
    referrerDomain = referrer
      ? new URL(referrer).hostname.replace(/^www\./, "")
      : "";
  } catch {
    referrerDomain = "";
  }

  const segments = window.location.pathname.split("/").filter(Boolean);
  const slug = segments[segments.length - 1] || "";

  return {
    referrer_domain: limitValue(referrerDomain) || "(none)",
    referrer_path: limitValue(
      referrer ? referrer.replace(/^https?:\/\/[^/]+/, "") : ""
    ),
    has_referrer: referrer ? "true" : "false",
    landing_path: limitValue(window.location.pathname),
    path_depth: segments.length,
    slug_word_count: slug.split(/[-_]/).filter(Boolean).length,
    ua_ai_hint: /OpenAI|Perplexity|Claude|Gemini|Copilot/i.test(
      navigator.userAgent
    )
      ? "true"
      : "false",
    is_webview: /wv\)|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent)
      ? "true"
      : "false",
    ai_source_param: limitValue(
      params.get("ai_source") || params.get("utm_source")
    ),
    lsp_id: limitValue(params.get("lsp_id")),
    lsp_ad: limitValue(params.get("lsp_ad")),
    lsp_campaign: limitValue(params.get("lsp_campaign")),
    lsp_platform: limitValue(params.get("lsp_platform")),
    gclid: limitValue(params.get("gclid")),
    gbraid: limitValue(params.get("gbraid")),
    wbraid: limitValue(params.get("wbraid")),
    fbclid: limitValue(params.get("fbclid")),
    msclkid: limitValue(params.get("msclkid")),
    tag_version: "collect-1.0"
  };
}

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

  if (!window.__sandboxConsentInitialized) {
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      wait_for_update: 500
    });
    window.__sandboxConsentInitialized = true;
  }

  if (!window.__sandboxConfigInitialized) {
    window.gtag("config", measurementId, {
      send_page_view: false,
      ...getCollectionParams()
    });
    window.__sandboxConfigInitialized = true;
  }
}

function grantSandboxConsent() {
  if (typeof window === "undefined" || !window.gtag || window.__sandboxConsentGranted) {
    return;
  }

  window.gtag("consent", "update", {
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "granted",
    analytics_storage: "granted"
  });
  window.__sandboxConsentGranted = true;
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

const ga4ConnectionEndpoints = {
  oauthStart: "/api/google-analytics/oauth/start",
  session: "/api/google-analytics/session",
  properties: "/api/google-analytics/properties",
  eventCounts: (propertyId) =>
    `/api/google-analytics/properties/${propertyId}/event-counts`
};

const bigQueryEndpoints = {
  oauthStart: "/api/bigquery/oauth/start",
  session: "/api/bigquery/session",
  projects: "/api/bigquery/projects",
  datasets: (projectId) => `/api/bigquery/projects/${projectId}/datasets`,
  exportStatus: (projectId, datasetId) =>
    `/api/bigquery/projects/${projectId}/datasets/${datasetId}/ga4-export-status`,
  queryPreview: (projectId, datasetId) =>
    `/api/bigquery/projects/${projectId}/datasets/${datasetId}/query-preview`,
  testSourceQuery: (projectId, datasetId) =>
    `/api/bigquery/projects/${projectId}/datasets/${datasetId}/test-source-query`
};

const trackedEventNames = [
  "page_view",
  "session_start",
  "begin_checkout",
  "purchase"
];

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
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
          <NavLink to="/ga4-connection-test">GA4 Connection Test</NavLink>
          <NavLink to="/bigquery-connection-test">BigQuery Connection Test</NavLink>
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
        <h2>MOI attribution sandbox</h2>
        <p className="body-copy">
          This sandbox now mirrors the MOI collection flow: one GA4 tag using
          measurement ID <strong>{measurementId}</strong>, attribution
          parameters on the config call, and a test `page_view` signal carrying
          `test_source=loclshop_test`.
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
        <p className="eyebrow">Validation sequence</p>
        <ul className="checklist">
          <li>Check GA4 DebugView immediately for `page_view` plus MOI parameters.</li>
          <li>Create custom dimensions in GA4 before production; reporting is not retroactive.</li>
          <li>Expect custom definitions in GA4 reporting after roughly 24 hours.</li>
          <li>Expect BigQuery export rows after roughly 24 to 48 hours once the link is active.</li>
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

function GA4ConnectionTestPage() {
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [eventCounts, setEventCounts] = useState(null);
  const [hasConnection, setHasConnection] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [isLoadingCounts, setIsLoadingCounts] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isOAuthReturn = params.get("ga4") === "connected";

    if (!isOAuthReturn) {
      return;
    }

    loadProperties();
  }, []);

  async function checkSession() {
    try {
      const data = await fetchJson(ga4ConnectionEndpoints.session);
      setHasConnection(Boolean(data.connected));
    } catch {
      setHasConnection(false);
    }
  }

  async function loadProperties() {
    setIsCheckingConnection(true);
    setErrorMessage("");

    try {
      const data = await fetchJson(ga4ConnectionEndpoints.properties);
      const nextProperties = Array.isArray(data.properties) ? data.properties : [];

      setHasConnection(true);
      setProperties(nextProperties);

      if (nextProperties.length === 1) {
        const onlyProperty = nextProperties[0];
        setSelectedPropertyId(onlyProperty.id);
        setSelectedProperty(onlyProperty);
        await loadEventCounts(onlyProperty.id, nextProperties);
      }
    } catch (error) {
      setHasConnection(false);
      setErrorMessage(error.message);
    } finally {
      setIsCheckingConnection(false);
    }
  }

  async function loadEventCounts(propertyId, nextProperties = properties) {
    if (!propertyId) {
      return;
    }

    setIsLoadingCounts(true);
    setErrorMessage("");

    try {
      const data = await fetchJson(ga4ConnectionEndpoints.eventCounts(propertyId));
      setEventCounts(data.eventCounts || {});
      setSelectedProperty(
        nextProperties.find((property) => property.id === propertyId) || null
      );
    } catch (error) {
      setErrorMessage(error.message);
      setEventCounts(null);
    } finally {
      setIsLoadingCounts(false);
    }
  }

  function handleConnect() {
    window.location.assign(ga4ConnectionEndpoints.oauthStart);
  }

  function handlePropertyChange(event) {
    const propertyId = event.target.value;
    setSelectedPropertyId(propertyId);
    setEventCounts(null);

    if (propertyId) {
      loadEventCounts(propertyId);
    } else {
      setSelectedProperty(null);
    }
  }

  const isConnected = properties.length > 0;

  return (
    <main className="connection-layout">
      <section className="card connection-card">
        <p className="eyebrow">Google Analytics</p>
        <h2>Connection test</h2>
        <div className="connection-stack">
          <button
            className="button button-primary"
            type="button"
            onClick={handleConnect}
            disabled={isCheckingConnection}
          >
            {isCheckingConnection ? "Checking Connection..." : "Connect Google Analytics"}
          </button>

          {!hasConnection && !errorMessage ? (
            <p className="body-copy">
              Connect a Google account with GA4 access to load properties and
              query event counts.
            </p>
          ) : null}

          {isConnected ? (
            <div className="status-panel">
              <p className="status-ok">✓ Connected</p>

              <label htmlFor="property-select">Property</label>
              <select
                id="property-select"
                className="select"
                value={selectedPropertyId}
                onChange={handlePropertyChange}
              >
                <option value="">Select a GA4 property</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.name}
                  </option>
                ))}
              </select>

              {selectedProperty ? (
                <div className="property-meta">
                  <p>
                    <span>Property:</span> {selectedProperty.name}
                  </p>
                  <p>
                    <span>Property ID:</span> {selectedProperty.id}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {errorMessage ? <p className="status-error">{errorMessage}</p> : null}
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">GA4 Connection Test</p>
        <div className="checklist-block">
          <p>{hasConnection ? "✓" : "○"} OAuth authentication</p>
          <p>{selectedProperty ? "✓" : "○"} Property access</p>
          <p>{eventCounts ? "✓" : "○"} GA4 API access</p>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">GA4 validation notes</p>
        <div className="checklist-block">
          <p>DebugView should show `page_view` and `test_source` immediately.</p>
          <p>Custom dimensions only become reportable after they are created in GA4 UI.</p>
          <p>Those definitions are not retroactive, so create them before going live.</p>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Events found</p>
        {isLoadingCounts ? <p className="body-copy">Loading event counts...</p> : null}

        <div className="event-list">
          {trackedEventNames.map((eventName) => (
            <div key={eventName} className="event-row">
              <span>{eventName}</span>
              <strong>{eventCounts?.[eventName] ?? "-"}</strong>
            </div>
          ))}
        </div>

        <button
          className="button button-secondary"
          type="button"
          onClick={() => loadEventCounts(selectedPropertyId)}
          disabled={!selectedPropertyId || isLoadingCounts}
        >
          View GA4 Data
        </button>
      </section>
    </main>
  );
}

function BigQueryConnectionTestPage() {
  const [hasConnection, setHasConnection] = useState(false);
  const [projects, setProjects] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [ga4Tables, setGa4Tables] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedDatasetId, setSelectedDatasetId] = useState("");
  const [previewRows, setPreviewRows] = useState([]);
  const [previewQuery, setPreviewQuery] = useState("");
  const [previewTableId, setPreviewTableId] = useState("");
  const [testSourceRows, setTestSourceRows] = useState([]);
  const [testSourceQuery, setTestSourceQuery] = useState("");
  const [testSourceMessage, setTestSourceMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isLoadingDatasets, setIsLoadingDatasets] = useState(false);
  const [isCheckingDataset, setIsCheckingDataset] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isLoadingTestSource, setIsLoadingTestSource] = useState(false);

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isOAuthReturn = params.get("bigquery") === "connected";

    if (!isOAuthReturn) {
      return;
    }

    loadProjects();
  }, []);

  async function checkSession() {
    try {
      const data = await fetchJson(bigQueryEndpoints.session);
      setHasConnection(Boolean(data.connected));
    } catch {
      setHasConnection(false);
    }
  }

  async function loadProjects() {
    setIsLoadingProjects(true);
    setErrorMessage("");

    try {
      const data = await fetchJson(bigQueryEndpoints.projects);
      const nextProjects = Array.isArray(data.projects) ? data.projects : [];

      setHasConnection(true);
      setProjects(nextProjects);
    } catch (error) {
      setHasConnection(false);
      setErrorMessage(error.message);
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function loadDatasets(projectId) {
    if (!projectId) {
      return;
    }

    setIsLoadingDatasets(true);
    setErrorMessage("");
    setStatusMessage("");
    setDatasets([]);
    setSelectedDatasetId("");
    setGa4Tables([]);
    setPreviewRows([]);
    setPreviewQuery("");
    setPreviewTableId("");
    setTestSourceRows([]);
    setTestSourceQuery("");
    setTestSourceMessage("");

    try {
      const data = await fetchJson(bigQueryEndpoints.datasets(projectId));
      const nextDatasets = Array.isArray(data.datasets) ? data.datasets : [];

      setDatasets(nextDatasets);
      if (nextDatasets.length === 0) {
        setStatusMessage("No datasets found for the selected BigQuery project.");
      }
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoadingDatasets(false);
    }
  }

  async function inspectDataset(projectId, datasetId) {
    if (!projectId || !datasetId) {
      return;
    }

    setIsCheckingDataset(true);
    setErrorMessage("");
    setStatusMessage("");
    setGa4Tables([]);
    setPreviewRows([]);
    setPreviewQuery("");
    setPreviewTableId("");
    setTestSourceRows([]);
    setTestSourceQuery("");
    setTestSourceMessage("");

    try {
      const data = await fetchJson(bigQueryEndpoints.exportStatus(projectId, datasetId));
      const nextTables = Array.isArray(data.tables) ? data.tables : [];

      setGa4Tables(nextTables);
      setPreviewTableId(data.latestTable?.id || "");
      setStatusMessage(
        data.hasGa4Export
          ? `GA4 export tables found in ${datasetId}.`
          : `No GA4 export tables found in ${datasetId}.`
      );
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsCheckingDataset(false);
    }
  }

  async function loadPreview() {
    if (!selectedProjectId || !selectedDatasetId) {
      return;
    }

    setIsLoadingPreview(true);
    setErrorMessage("");

    try {
      const data = await fetchJson(
        bigQueryEndpoints.queryPreview(selectedProjectId, selectedDatasetId),
        { method: "POST" }
      );

      setPreviewRows(Array.isArray(data.rows) ? data.rows : []);
      setPreviewQuery(data.query || "");
      setPreviewTableId(data.tableId || "");
    } catch (error) {
      setErrorMessage(error.message);
      setPreviewRows([]);
      setPreviewQuery("");
    } finally {
      setIsLoadingPreview(false);
    }
  }

  async function loadTestSourceQuery() {
    if (!selectedProjectId || !selectedDatasetId) {
      return;
    }

    setIsLoadingTestSource(true);
    setErrorMessage("");
    setTestSourceMessage("");

    try {
      const data = await fetchJson(
        bigQueryEndpoints.testSourceQuery(selectedProjectId, selectedDatasetId),
        { method: "POST" }
      );
      const rows = Array.isArray(data.rows) ? data.rows : [];

      setTestSourceRows(rows);
      setTestSourceQuery(data.query || "");

      if (rows.length === 0) {
        setTestSourceMessage("No page_view rows were returned from the selected dataset.");
      } else if (rows.every((row) => !row.test_source)) {
        setTestSourceMessage(
          "Rows were found, but `test_source` is null on all returned page_view events."
        );
      } else {
        setTestSourceMessage("`test_source` values were found in recent page_view events.");
      }
    } catch (error) {
      setErrorMessage(error.message);
      setTestSourceRows([]);
      setTestSourceQuery("");
      setTestSourceMessage("");
    } finally {
      setIsLoadingTestSource(false);
    }
  }

  function handleConnect() {
    window.location.assign(bigQueryEndpoints.oauthStart);
  }

  function handleProjectChange(event) {
    const projectId = event.target.value;
    setSelectedProjectId(projectId);

    if (projectId) {
      loadDatasets(projectId);
    } else {
      setDatasets([]);
      setSelectedDatasetId("");
      setGa4Tables([]);
      setPreviewRows([]);
      setPreviewQuery("");
      setPreviewTableId("");
      setTestSourceRows([]);
      setTestSourceQuery("");
      setTestSourceMessage("");
      setStatusMessage("");
    }
  }

  function handleDatasetChange(event) {
    const datasetId = event.target.value;
    setSelectedDatasetId(datasetId);

    if (datasetId) {
      inspectDataset(selectedProjectId, datasetId);
    } else {
      setGa4Tables([]);
      setPreviewRows([]);
      setPreviewQuery("");
      setPreviewTableId("");
      setTestSourceRows([]);
      setTestSourceQuery("");
      setTestSourceMessage("");
      setStatusMessage("");
    }
  }

  return (
    <main className="connection-layout">
      <section className="card connection-card">
        <p className="eyebrow">BigQuery</p>
        <h2>Connection test</h2>
        <div className="connection-stack">
          <button
            className="button button-primary"
            type="button"
            onClick={handleConnect}
            disabled={isLoadingProjects}
          >
            {isLoadingProjects ? "Loading BigQuery..." : "Connect Google"}
          </button>

          {!hasConnection && !errorMessage ? (
            <p className="body-copy">
              Connect a Google account that already has BigQuery dataset access.
            </p>
          ) : null}

          {hasConnection ? <p className="status-ok">✓ Connected</p> : null}
          {errorMessage ? <p className="status-error">{errorMessage}</p> : null}
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">BigQuery Connection Test</p>
        <div className="checklist-block">
          <p>{hasConnection ? "✓" : "○"} OAuth authentication</p>
          <p>{selectedProjectId ? "✓" : "○"} Project access</p>
          <p>{selectedDatasetId ? "✓" : "○"} Dataset access</p>
          <p>{ga4Tables.length > 0 ? "✓" : "○"} GA4 export detection</p>
          <p>{previewRows.length > 0 ? "✓" : "○"} Preview query</p>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Export behavior</p>
        <div className="checklist-block">
          <p>`analytics_&lt;property_id&gt;` is one dataset per linked GA4 property.</p>
          <p>`events_intraday_YYYYMMDD` is the streaming table for the current day.</p>
          <p>`events_YYYYMMDD` is the stable daily export table.</p>
          <p>Streaming appends into the same intraday table throughout the day, not a new table per event.</p>
          <p>The intraday table is removed after the daily table is finalized.</p>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Sources</p>

        <label htmlFor="project-select">Project</label>
        <select
          id="project-select"
          className="select"
          value={selectedProjectId}
          onChange={handleProjectChange}
          disabled={!hasConnection || isLoadingProjects}
        >
          <option value="">Select a BigQuery project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.friendlyName} ({project.id})
            </option>
          ))}
        </select>

        <label htmlFor="dataset-select">Dataset</label>
        <select
          id="dataset-select"
          className="select"
          value={selectedDatasetId}
          onChange={handleDatasetChange}
          disabled={!selectedProjectId || isLoadingDatasets}
        >
          <option value="">Select a dataset</option>
          {datasets.map((dataset) => (
            <option key={dataset.id} value={dataset.id}>
              {dataset.friendlyName} ({dataset.id})
            </option>
          ))}
        </select>

        {isCheckingDataset ? (
          <p className="body-copy">Checking dataset for GA4 export tables...</p>
        ) : null}
        {statusMessage ? <p className="body-copy">{statusMessage}</p> : null}

        <div className="event-list">
          {ga4Tables.length > 0 ? (
            ga4Tables.map((table) => (
              <div key={table.id} className="event-row">
                <span>{table.id}</span>
                <strong>{table.id === previewTableId ? "Latest" : table.type}</strong>
              </div>
            ))
          ) : (
            <div className="event-row">
              <span>GA4 export tables</span>
              <strong>-</strong>
            </div>
          )}
        </div>

        <button
          className="button button-secondary"
          type="button"
          onClick={loadPreview}
          disabled={!selectedProjectId || !selectedDatasetId || isLoadingPreview}
        >
          {isLoadingPreview ? "Loading Preview..." : "View BigQuery Preview"}
        </button>

        <button
          className="button button-secondary"
          type="button"
          onClick={loadTestSourceQuery}
          disabled={!selectedProjectId || !selectedDatasetId || isLoadingTestSource}
        >
          {isLoadingTestSource ? "Running test_source Query..." : "Run test_source Query"}
        </button>
      </section>

      <section className="card">
        <p className="eyebrow">Preview</p>
        {previewTableId ? (
          <p className="body-copy">
            Latest table used: <strong>{previewTableId}</strong>
          </p>
        ) : null}
        {previewQuery ? <pre className="query-block">{previewQuery}</pre> : null}

        <div className="preview-grid">
          {previewRows.length > 0 ? (
            previewRows.map((row, index) => (
              <div key={`${row.event_timestamp}-${index}`} className="preview-card">
                <p>
                  <span>event_date</span>
                  {row.event_date || "-"}
                </p>
                <p>
                  <span>event_name</span>
                  {row.event_name || "-"}
                </p>
                <p>
                  <span>user_pseudo_id</span>
                  {row.user_pseudo_id || "-"}
                </p>
                <p>
                  <span>event_timestamp</span>
                  {row.event_timestamp || "-"}
                </p>
              </div>
            ))
          ) : (
            <p className="body-copy">
              Load a preview to verify that the connected account can read from
              the selected GA4 export dataset.
            </p>
          )}
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">test_source query</p>
        {testSourceQuery ? <pre className="query-block">{testSourceQuery}</pre> : null}
        {testSourceMessage ? <p className="body-copy">{testSourceMessage}</p> : null}

        <div className="preview-grid">
          {testSourceRows.length > 0 ? (
            testSourceRows.map((row, index) => (
              <div key={`${row.event_timestamp}-${index}-test-source`} className="preview-card">
                <p>
                  <span>event_date</span>
                  {row.event_date || "-"}
                </p>
                <p>
                  <span>event_name</span>
                  {row.event_name || "-"}
                </p>
                <p>
                  <span>manual_source</span>
                  {row.manual_source || "-"}
                </p>
                <p>
                  <span>test_source</span>
                  {row.test_source || "-"}
                </p>
              </div>
            ))
          ) : (
            <p className="body-copy">
              Run the preset query to verify whether `test_source` exists in
              recent `page_view` rows from the selected GA4 export dataset.
            </p>
          )}
        </div>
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
    grantSandboxConsent();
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
          <Route path="/ga4-connection-test" element={<GA4ConnectionTestPage />} />
          <Route
            path="/bigquery-connection-test"
            element={<BigQueryConnectionTestPage />}
          />
        </Routes>
      </Layout>
    </>
  );
}
