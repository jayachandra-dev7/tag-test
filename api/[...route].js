import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { google } from "googleapis";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 8;
const STATE_MAX_AGE_SECONDS = 60 * 10;
const GA4_TOKEN_COOKIE = "sandbox_ga4_tokens";
const BIGQUERY_TOKEN_COOKIE = "sandbox_bigquery_tokens";
const OAUTH_STATE_COOKIE = "sandbox_oauth_state";
const TRACKED_EVENT_NAMES = [
  "page_view",
  "session_start",
  "begin_checkout",
  "purchase"
];

function getRequestOrigin(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${proto}://${host}`;
}

function getAppUrl(req) {
  return process.env.APP_URL || getRequestOrigin(req);
}

function getGa4RedirectUri(req) {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    `${getRequestOrigin(req)}/api/google-analytics/oauth/callback`
  );
}

function getBigQueryRedirectUri(req) {
  return (
    process.env.BIGQUERY_REDIRECT_URI ||
    `${getRequestOrigin(req)}/api/bigquery/oauth/callback`
  );
}

function getSigningSecret() {
  return (
    process.env.OAUTH_COOKIE_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "sandbox-fallback-secret"
  );
}

function base64UrlEncode(value) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4 || 4)) % 4);
  return Buffer.from(`${normalized}${padding}`, "base64").toString("utf8");
}

function signPayload(payload) {
  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${body}.${signature}`;
}

function verifySignedPayload(value) {
  if (!value || !value.includes(".")) {
    return null;
  }

  const [body, signature] = value.split(".");
  const expected = createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (payload.expiresAt && Date.now() > payload.expiresAt) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  return Object.fromEntries(
    String(req.headers.cookie || "")
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        const key = index >= 0 ? part.slice(0, index) : part;
        const value = index >= 0 ? part.slice(index + 1) : "";
        return [key, decodeURIComponent(value)];
      })
  );
}

function serializeCookie(name, value, options = {}) {
  const segments = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    segments.push(`Max-Age=${options.maxAge}`);
  }
  if (options.path) {
    segments.push(`Path=${options.path}`);
  }
  if (options.httpOnly) {
    segments.push("HttpOnly");
  }
  if (options.sameSite) {
    segments.push(`SameSite=${options.sameSite}`);
  }
  if (options.secure) {
    segments.push("Secure");
  }

  return segments.join("; ");
}

function appendCookie(res, cookieValue) {
  const current = res.getHeader("Set-Cookie");

  if (!current) {
    res.setHeader("Set-Cookie", [cookieValue]);
    return;
  }

  res.setHeader(
    "Set-Cookie",
    Array.isArray(current) ? [...current, cookieValue] : [current, cookieValue]
  );
}

function setSignedCookie(res, name, payload, maxAge) {
  appendCookie(
    res,
    serializeCookie(name, signPayload(payload), {
      maxAge,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      secure: true
    })
  );
}

function clearCookie(res, name) {
  appendCookie(
    res,
    serializeCookie(name, "", {
      maxAge: 0,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      secure: true
    })
  );
}

function readSignedCookie(req, name) {
  const cookies = parseCookies(req);
  return verifySignedPayload(cookies[name]);
}

function createOAuthClient(clientId, clientSecret, redirectUri) {
  if (!clientId || !clientSecret) {
    throw createHttpError(
      500,
      "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET."
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function sendJson(res, statusCode, payload) {
  res.status(statusCode).json(payload);
}

function getAuthenticatedOAuthClient(req, options = {}) {
  const redirectUri = options.redirectUri;
  const cookieName = options.cookieName;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const tokensPayload = readSignedCookie(req, cookieName);

  if (!tokensPayload?.tokens) {
    throw createHttpError(401, options.errorMessage || "Google account is not connected.");
  }

  const oauthClient = createOAuthClient(clientId, clientSecret, redirectUri);
  oauthClient.setCredentials(tokensPayload.tokens);
  return oauthClient;
}

async function listBigQueryTables(bigquery, projectId, datasetId) {
  const tables = [];
  let pageToken;

  do {
    const response = await bigquery.tables.list({
      projectId,
      datasetId,
      pageToken
    });
    tables.push(
      ...((response.data.tables || []).map((table) => ({
        id: table.tableReference?.tableId || "",
        type: table.type || ""
      })))
    );
    pageToken = response.data.nextPageToken || undefined;
  } while (pageToken);

  return tables;
}

function detectGa4Tables(tables) {
  const ga4Tables = tables.filter((table) => /^events(_intraday)?_\d+/.test(table.id));
  const latestTable =
    [...ga4Tables].sort((left, right) => right.id.localeCompare(left.id))[0] || null;

  return {
    hasGa4Export: ga4Tables.length > 0,
    latestTable,
    tables: ga4Tables
  };
}

function matchRoute(pathname, regex) {
  const match = pathname.match(regex);
  return match ? match.slice(1) : null;
}

async function handleGa4OAuthStart(req, res) {
  const client = createOAuthClient(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    getGa4RedirectUri(req)
  );
  const state = randomBytes(24).toString("hex");

  setSignedCookie(
    res,
    OAUTH_STATE_COOKIE,
    {
      state,
      flow: "ga4",
      redirectPath: "/ga4-connection-test",
      expiresAt: Date.now() + STATE_MAX_AGE_SECONDS * 1000
    },
    STATE_MAX_AGE_SECONDS
  );

  const authUrl = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/analytics.readonly"],
    state
  });

  res.redirect(authUrl);
}

async function handleBigQueryOAuthStart(req, res) {
  const client = createOAuthClient(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    getBigQueryRedirectUri(req)
  );
  const state = randomBytes(24).toString("hex");

  setSignedCookie(
    res,
    OAUTH_STATE_COOKIE,
    {
      state,
      flow: "bigquery",
      redirectPath: "/bigquery-connection-test",
      expiresAt: Date.now() + STATE_MAX_AGE_SECONDS * 1000
    },
    STATE_MAX_AGE_SECONDS
  );

  const authUrl = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/bigquery.readonly"],
    state
  });

  res.redirect(authUrl);
}

async function handleOAuthCallback(req, res, flow) {
  const query = new URL(req.url, getRequestOrigin(req)).searchParams;
  const code = query.get("code");
  const state = query.get("state");
  const statePayload = readSignedCookie(req, OAUTH_STATE_COOKIE);

  if (!code) {
    throw createHttpError(400, "Missing OAuth authorization code.");
  }
  if (!statePayload || statePayload.state !== state || statePayload.flow !== flow) {
    throw createHttpError(400, "OAuth state validation failed.");
  }

  const redirectUri =
    flow === "ga4" ? getGa4RedirectUri(req) : getBigQueryRedirectUri(req);
  const cookieName = flow === "ga4" ? GA4_TOKEN_COOKIE : BIGQUERY_TOKEN_COOKIE;
  const connectedParam = flow === "ga4" ? "ga4=connected" : "bigquery=connected";
  const client = createOAuthClient(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri
  );
  const { tokens } = await client.getToken(code);

  setSignedCookie(
    res,
    cookieName,
    {
      tokens,
      expiresAt: Date.now() + COOKIE_MAX_AGE_SECONDS * 1000
    },
    COOKIE_MAX_AGE_SECONDS
  );
  clearCookie(res, OAUTH_STATE_COOKIE);

  res.redirect(`${getAppUrl(req)}${statePayload.redirectPath}?${connectedParam}`);
}

async function handleGa4Properties(req, res) {
  const auth = getAuthenticatedOAuthClient(req, {
    redirectUri: getGa4RedirectUri(req),
    cookieName: GA4_TOKEN_COOKIE,
    errorMessage: "Google Analytics is not connected."
  });
  const analyticsAdmin = google.analyticsadmin({
    version: "v1beta",
    auth
  });
  const response = await analyticsAdmin.accountSummaries.list({ pageSize: 200 });
  const properties =
    response.data.accountSummaries?.flatMap(
      (accountSummary) =>
        accountSummary.propertySummaries?.map((propertySummary) => ({
          id: propertySummary.property?.replace("properties/", "") || "",
          name: propertySummary.displayName || "Unnamed Property"
        })) || []
    ) || [];

  sendJson(res, 200, { properties });
}

async function handleGa4EventCounts(req, res, propertyId) {
  const auth = getAuthenticatedOAuthClient(req, {
    redirectUri: getGa4RedirectUri(req),
    cookieName: GA4_TOKEN_COOKIE,
    errorMessage: "Google Analytics is not connected."
  });
  const analyticsData = google.analyticsdata({
    version: "v1beta",
    auth
  });
  const response = await analyticsData.properties.runReport({
    property: `properties/${propertyId}`,
    requestBody: {
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "eventCount" }],
      dimensionFilter: {
        filter: {
          fieldName: "eventName",
          inListFilter: {
            values: TRACKED_EVENT_NAMES
          }
        }
      },
      dateRanges: [{ startDate: "30daysAgo", endDate: "today" }]
    }
  });
  const counts = Object.fromEntries(TRACKED_EVENT_NAMES.map((name) => [name, 0]));
  (response.data.rows || []).forEach((row) => {
    const eventName = row.dimensionValues?.[0]?.value;
    const count = Number(row.metricValues?.[0]?.value || 0);
    if (eventName && Object.hasOwn(counts, eventName)) {
      counts[eventName] = count;
    }
  });

  sendJson(res, 200, { eventCounts: counts });
}

async function getBigQueryClient(req) {
  return google.bigquery({
    version: "v2",
    auth: getAuthenticatedOAuthClient(req, {
      redirectUri: getBigQueryRedirectUri(req),
      cookieName: BIGQUERY_TOKEN_COOKIE,
      errorMessage: "BigQuery is not connected."
    })
  });
}

async function handleBigQueryProjects(req, res) {
  const bigquery = await getBigQueryClient(req);
  const projects = [];
  let pageToken;

  do {
    const response = await bigquery.projects.list({ pageToken });
    projects.push(
      ...((response.data.projects || []).map((project) => ({
        id: project.id || "",
        friendlyName: project.friendlyName || project.id || ""
      })))
    );
    pageToken = response.data.nextPageToken || undefined;
  } while (pageToken);

  sendJson(res, 200, { projects });
}

async function handleBigQueryDatasets(req, res, projectId) {
  const bigquery = await getBigQueryClient(req);
  const datasets = [];
  let pageToken;

  do {
    const response = await bigquery.datasets.list({
      projectId,
      all: true,
      pageToken
    });
    datasets.push(
      ...((response.data.datasets || []).map((dataset) => ({
        id: dataset.datasetReference?.datasetId || "",
        projectId: dataset.datasetReference?.projectId || projectId,
        friendlyName:
          dataset.friendlyName || dataset.datasetReference?.datasetId || "Unnamed Dataset"
      })))
    );
    pageToken = response.data.nextPageToken || undefined;
  } while (pageToken);

  sendJson(res, 200, { datasets });
}

async function handleBigQueryTables(req, res, projectId, datasetId) {
  const bigquery = await getBigQueryClient(req);
  const tables = await listBigQueryTables(bigquery, projectId, datasetId);
  const ga4Export = detectGa4Tables(tables);
  sendJson(res, 200, {
    tables,
    ga4Tables: ga4Export.tables,
    hasGa4Export: ga4Export.hasGa4Export
  });
}

async function handleBigQueryGa4ExportStatus(req, res, projectId, datasetId) {
  const bigquery = await getBigQueryClient(req);
  const status = detectGa4Tables(await listBigQueryTables(bigquery, projectId, datasetId));
  sendJson(res, 200, status);
}

async function handleBigQueryPreview(req, res, projectId, datasetId) {
  const bigquery = await getBigQueryClient(req);
  const status = detectGa4Tables(await listBigQueryTables(bigquery, projectId, datasetId));

  if (!status.latestTable) {
    throw createHttpError(404, "No GA4 export tables found in the selected dataset.");
  }

  const query = [
    "SELECT event_date, event_name, user_pseudo_id, event_timestamp",
    `FROM \`${projectId}.${datasetId}.${status.latestTable.id}\``,
    "ORDER BY event_timestamp DESC",
    "LIMIT 10"
  ].join("\n");

  const response = await bigquery.jobs.query({
    projectId,
    requestBody: {
      query,
      useLegacySql: false,
      maxResults: 10
    }
  });
  const fieldNames = response.data.schema?.fields?.map((field) => field.name) || [];
  const rows =
    response.data.rows?.map((row) =>
      Object.fromEntries(
        fieldNames.map((fieldName, index) => [fieldName, row.f?.[index]?.v ?? ""])
      )
    ) || [];

  sendJson(res, 200, {
    tableId: status.latestTable.id,
    query,
    rows
  });
}

async function handleBigQueryTestSourceQuery(req, res, projectId, datasetId) {
  const bigquery = await getBigQueryClient(req);
  const status = detectGa4Tables(await listBigQueryTables(bigquery, projectId, datasetId));

  if (!status.hasGa4Export) {
    throw createHttpError(404, "No GA4 export tables found in the selected dataset.");
  }

  const query = [
    "SELECT",
    "  event_date,",
    "  event_timestamp,",
    "  event_name,",
    "  collected_traffic_source.manual_source AS manual_source,",
    "  (",
    "    SELECT value.string_value",
    "    FROM UNNEST(event_params)",
    "    WHERE key = 'test_source'",
    "  ) AS test_source",
    `FROM \`${projectId}.${datasetId}.events_*\``,
    "WHERE event_name = 'page_view'",
    "ORDER BY event_timestamp DESC",
    "LIMIT 100"
  ].join("\n");

  const response = await bigquery.jobs.query({
    projectId,
    requestBody: {
      query,
      useLegacySql: false,
      maxResults: 100
    }
  });
  const fieldNames = response.data.schema?.fields?.map((field) => field.name) || [];
  const rows =
    response.data.rows?.map((row) =>
      Object.fromEntries(
        fieldNames.map((fieldName, index) => [fieldName, row.f?.[index]?.v ?? null])
      )
    ) || [];

  sendJson(res, 200, {
    query,
    rowCount: rows.length,
    rows
  });
}

async function handleRequest(req, res) {
  const pathname = new URL(req.url, getRequestOrigin(req)).pathname;

  if (req.method === "GET" && pathname === "/api/google-analytics/oauth/start") {
    return handleGa4OAuthStart(req, res);
  }
  if (req.method === "GET" && pathname === "/api/bigquery/oauth/start") {
    return handleBigQueryOAuthStart(req, res);
  }
  if (req.method === "GET" && pathname === "/api/google-analytics/oauth/callback") {
    return handleOAuthCallback(req, res, "ga4");
  }
  if (req.method === "GET" && pathname === "/api/bigquery/oauth/callback") {
    return handleOAuthCallback(req, res, "bigquery");
  }
  if (req.method === "GET" && pathname === "/api/google-analytics/session") {
    return sendJson(res, 200, {
      connected: Boolean(readSignedCookie(req, GA4_TOKEN_COOKIE)?.tokens)
    });
  }
  if (req.method === "GET" && pathname === "/api/bigquery/session") {
    return sendJson(res, 200, {
      connected: Boolean(readSignedCookie(req, BIGQUERY_TOKEN_COOKIE)?.tokens)
    });
  }
  if (req.method === "GET" && pathname === "/api/google-analytics/properties") {
    return handleGa4Properties(req, res);
  }

  const ga4EventCountMatch = matchRoute(
    pathname,
    /^\/api\/google-analytics\/properties\/([^/]+)\/event-counts$/
  );
  if (req.method === "GET" && ga4EventCountMatch) {
    return handleGa4EventCounts(req, res, ga4EventCountMatch[0]);
  }

  if (req.method === "GET" && pathname === "/api/bigquery/projects") {
    return handleBigQueryProjects(req, res);
  }

  const datasetMatch = matchRoute(
    pathname,
    /^\/api\/bigquery\/projects\/([^/]+)\/datasets$/
  );
  if (req.method === "GET" && datasetMatch) {
    return handleBigQueryDatasets(req, res, datasetMatch[0]);
  }

  const tablesMatch = matchRoute(
    pathname,
    /^\/api\/bigquery\/projects\/([^/]+)\/datasets\/([^/]+)\/tables$/
  );
  if (req.method === "GET" && tablesMatch) {
    return handleBigQueryTables(req, res, tablesMatch[0], tablesMatch[1]);
  }

  const exportStatusMatch = matchRoute(
    pathname,
    /^\/api\/bigquery\/projects\/([^/]+)\/datasets\/([^/]+)\/ga4-export-status$/
  );
  if (req.method === "GET" && exportStatusMatch) {
    return handleBigQueryGa4ExportStatus(
      req,
      res,
      exportStatusMatch[0],
      exportStatusMatch[1]
    );
  }

  const previewMatch = matchRoute(
    pathname,
    /^\/api\/bigquery\/projects\/([^/]+)\/datasets\/([^/]+)\/query-preview$/
  );
  if (req.method === "POST" && previewMatch) {
    return handleBigQueryPreview(req, res, previewMatch[0], previewMatch[1]);
  }

  const testSourceMatch = matchRoute(
    pathname,
    /^\/api\/bigquery\/projects\/([^/]+)\/datasets\/([^/]+)\/test-source-query$/
  );
  if (req.method === "POST" && testSourceMatch) {
    return handleBigQueryTestSourceQuery(
      req,
      res,
      testSourceMatch[0],
      testSourceMatch[1]
    );
  }

  if (req.method === "POST" && pathname === "/api/google-analytics/logout") {
    clearCookie(res, GA4_TOKEN_COOKIE);
    sendJson(res, 204, {});
    return;
  }

  throw createHttpError(404, `No API route found for ${pathname}`);
}

export default async function handler(req, res) {
  try {
    await handleRequest(req, res);
  } catch (error) {
    const statusCode =
      typeof error.statusCode === "number" ? error.statusCode : 500;
    sendJson(res, statusCode, {
      error:
        error.errors?.[0]?.message ||
        error.message ||
        "Unexpected server error."
    });
  }
}
