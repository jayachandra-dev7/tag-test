/*! CiteImpact Tag v1.0 */
(function (w, d) {
  "use strict";
  if (w.CiteImpact && w.CiteImpact.__loaded) return;

  var script = d.currentScript || (function () {
    var s = d.getElementsByTagName("script");
    return s[s.length - 1];
  })();
  function attr(name, fallback) {
    var v = script && script.getAttribute("data-" + name);
    return v && v.indexOf("__") !== 0 ? v : fallback;
  }
  var CONFIG = {
    metaId: attr("meta-id", ""),
    ga4Id: attr("ga4-id", ""),
    clientId: attr("client-id", ""),
    collector: attr("collector", ""),
    consentKey: "ci_consent",
    debug: /[?&]ci_debug=1/.test(w.location.search)
  };

  var log = [];
  function dbg() {
    if (CONFIG.debug && w.console) console.log.apply(console, ["[CiteImpact]"].concat([].slice.call(arguments)));
  }
  function store(get, val) {
    try {
      if (get) return w.localStorage.getItem(CONFIG.consentKey);
      w.localStorage.setItem(CONFIG.consentKey, val);
    } catch (e) { return null; }
  }
  function uid() {
    return "ci_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }
  var PII = /(e-?mail|phone|tel|first.?name|last.?name|full.?name|^name$|address|zip|postal|ssn|dob|birth|password|card)/i;
  function clean(params) {
    var out = {};
    for (var k in params) {
      if (Object.prototype.hasOwnProperty.call(params, k) && !PII.test(k)) out[k] = params[k];
    }
    return out;
  }

  var META_STANDARD = {
    PageView: 1, ViewContent: 1, Lead: 1, CompleteRegistration: 1, Contact: 1,
    Search: 1, AddToCart: 1, InitiateCheckout: 1, Purchase: 1, Subscribe: 1,
    Schedule: 1, SubmitApplication: 1, FindLocation: 1
  };
  var GA4_MAP = {
    PageView: "page_view", ViewContent: "view_item", SelectPlan: "select_item",
    Lead: "generate_lead", Contact: "contact", Search: "search",
    CompleteRegistration: "sign_up", Purchase: "purchase", Schedule: "schedule"
  };
  function snake(s) {
    return String(s).replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase();
  }

  var loaded = { meta: false, ga4: false };

  function loadMeta() {
    if (loaded.meta || !CONFIG.metaId) return;
    loaded.meta = true;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0";
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(w, d, "script", "https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", CONFIG.metaId);
    dbg("Meta loaded", CONFIG.metaId);
  }

  function loadGA4() {
    if (loaded.ga4 || !CONFIG.ga4Id) return;
    loaded.ga4 = true;
    var s = d.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.ga4Id);
    d.head.appendChild(s);
    w.dataLayer = w.dataLayer || [];
    w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", CONFIG.ga4Id, { send_page_view: false });
    dbg("GA4 loaded", CONFIG.ga4Id);
  }

  function consent() { return store(true) === "granted"; }

  function send(name, params, eventId) {
    var p = clean(params || {});
    var entry = { name: name, params: p, event_id: eventId, ts: new Date().toISOString(), url: w.location.href };
    log.push(entry);
    try { w.sessionStorage.setItem("ci_log", JSON.stringify(log.slice(-200))); } catch (e) {}

    if (loaded.meta && w.fbq) {
      var fn = META_STANDARD[name] ? "track" : "trackCustom";
      w.fbq(fn, name, p, { eventID: eventId });
    }
    if (loaded.ga4 && w.gtag) {
      var gp = {}; for (var k in p) gp[k] = p[k];
      gp.event_id = eventId;
      w.gtag("event", GA4_MAP[name] || snake(name), gp);
    }
    if (CONFIG.collector) {
      var body = JSON.stringify({
        client_id: CONFIG.clientId, name: name, params: p, event_id: eventId,
        url: w.location.href, referrer: d.referrer || "", ts: entry.ts
      });
      try {
        if (w.navigator.sendBeacon) {
          w.navigator.sendBeacon(CONFIG.collector, new Blob([body], { type: "text/plain" }));
        } else {
          w.fetch(CONFIG.collector, { method: "POST", body: body, keepalive: true, mode: "no-cors" });
        }
      } catch (e) { dbg("collector error", e); }
    }
    dbg("event", name, p, eventId);
    return entry;
  }

  var pageViewSent = false;
  function start() {
    loadMeta();
    loadGA4();
    if (!pageViewSent) { pageViewSent = true; api.track("PageView"); }
  }

  var api = {
    __loaded: true,
    version: "1.0",
    config: CONFIG,
    track: function (name, params) {
      if (!consent()) { dbg("blocked (no consent):", name); return null; }
      return send(name, params, uid());
    },
    grantConsent: function () { store(false, "granted"); start(); },
    revokeConsent: function () {
      store(false, "denied");
      dbg("consent revoked; reload to unload third-party scripts");
    },
    resetConsent: function () { try { w.localStorage.removeItem(CONFIG.consentKey); } catch (e) {} },
    consentState: function () { return store(true) || "unset"; },
    status: function () { return { consent: api.consentState(), meta: loaded.meta, ga4: loaded.ga4, clientId: CONFIG.clientId }; },
    getLog: function () { return log.slice(); }
  };
  w.CiteImpact = api;

  d.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-ci-event]") : null;
    if (!el) return;
    var params = {};
    try { params = JSON.parse(el.getAttribute("data-ci-params") || "{}"); } catch (err) {}
    api.track(el.getAttribute("data-ci-event"), params);
  }, true);

  if (!CONFIG.metaId && !CONFIG.ga4Id) dbg("No IDs configured. Set data-meta-id and/or data-ga4-id.");
  if (consent()) start();
})(window, document);
