import "dotenv/config";
import express from "express";
import session from "express-session";
import { google } from "googleapis";

const app = express();

const PORT = Number(process.env.PORT || 3001);
const APP_URL = process.env.APP_URL || "http://localhost:5173";
const SESSION_SECRET =
  process.env.SESSION_SECRET || "replace-this-session-secret";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI =
  process.env.GOOGLE_REDIRECT_URI ||
  `http://localhost:${PORT}/api/google-analytics/oauth/callback`;
const BIGQUERY_REDIRECT_URI =
  process.env.BIGQUERY_REDIRECT_URI ||
  `http://localhost:${PORT}/api/bigquery/oauth/callback`;

const OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly"
];
const BIGQUERY_SCOPES = [
  "https://www.googleapis.com/auth/bigquery.readonly"
];

const TRACKED_EVENT_NAMES = [
  "page_view",
  "session_start",
  "begin_checkout",
  "purchase"
];

app.use(express.json());
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false
    }
  })
);

function createOAuthClient(redirectUri = GOOGLE_REDIRECT_URI) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error(
      "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET. Add them to your .env file."
    );
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    redirectUri
  );
}

function getAuthenticatedOAuthClient(req, options = {}) {
  const redirectUri = options.redirectUri || GOOGLE_REDIRECT_URI;
  const sessionKey = options.sessionKey || "googleTokens";
  const errorMessage =
    options.errorMessage || "Google Analytics is not connected.";
  const oauth2Client = createOAuthClient(redirectUri);
  const tokens = req.session[sessionKey];

  if (!tokens) {
    const error = new Error(errorMessage);
    error.statusCode = 401;
    throw error;
  }

  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

function ensureStateMatches(req, receivedState) {
  if (!req.session.oauthState || req.session.oauthState !== receivedState) {
    const error = new Error("OAuth state validation failed.");
    error.statusCode = 400;
    throw error;
  }
}

function getBigQueryAuthenticatedClient(req) {
  return getAuthenticatedOAuthClient(req, {
    redirectUri: BIGQUERY_REDIRECT_URI,
    sessionKey: "bigQueryTokens",
    errorMessage: "BigQuery is not connected."
  });
}

function mapPropertySummary(propertySummary) {
  return {
    id: propertySummary.property?.replace("properties/", "") || "",
    name: propertySummary.displayName || "Unnamed Property"
  };
}

function mapEventCounts(rows = []) {
  const counts = Object.fromEntries(
    TRACKED_EVENT_NAMES.map((eventName) => [eventName, 0])
  );

  rows.forEach((row) => {
    const eventName = row.dimensionValues?.[0]?.value;
    const eventCount = Number(row.metricValues?.[0]?.value || 0);

    if (eventName && Object.hasOwn(counts, eventName)) {
      counts[eventName] = eventCount;
    }
  });

  return counts;
}

app.get("/api/google-analytics/oauth/start", (req, res, next) => {
  try {
    const oauth2Client = createOAuthClient(GOOGLE_REDIRECT_URI);
    const state = Math.random().toString(36).slice(2);

    req.session.oauthState = state;

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: OAUTH_SCOPES,
      state
    });

    res.redirect(authUrl);
  } catch (error) {
    next(error);
  }
});

app.get("/api/bigquery/oauth/start", (req, res, next) => {
  try {
    const oauth2Client = createOAuthClient(BIGQUERY_REDIRECT_URI);
    const state = Math.random().toString(36).slice(2);

    req.session.oauthState = state;

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: BIGQUERY_SCOPES,
      state
    });

    res.redirect(authUrl);
  } catch (error) {
    next(error);
  }
});

app.get("/api/google-analytics/oauth/callback", async (req, res, next) => {
  try {
    const { code, state } = req.query;

    ensureStateMatches(req, state);

    if (!code) {
      const error = new Error("Missing OAuth authorization code.");
      error.statusCode = 400;
      throw error;
    }

    const oauth2Client = createOAuthClient(GOOGLE_REDIRECT_URI);
    const { tokens } = await oauth2Client.getToken(String(code));

    req.session.googleTokens = tokens;
    req.session.oauthState = null;

    res.redirect(`${APP_URL}/ga4-connection-test?ga4=connected`);
  } catch (error) {
    next(error);
  }
});

app.get("/api/bigquery/oauth/callback", async (req, res, next) => {
  try {
    const { code, state } = req.query;

    ensureStateMatches(req, state);

    if (!code) {
      const error = new Error("Missing OAuth authorization code.");
      error.statusCode = 400;
      throw error;
    }

    const oauth2Client = createOAuthClient(BIGQUERY_REDIRECT_URI);
    const { tokens } = await oauth2Client.getToken(String(code));

    req.session.bigQueryTokens = tokens;
    req.session.oauthState = null;

    res.redirect(`${APP_URL}/bigquery-connection-test?bigquery=connected`);
  } catch (error) {
    next(error);
  }
});

app.get("/api/google-analytics/properties", async (req, res, next) => {
  try {
    const auth = getAuthenticatedOAuthClient(req);
    const analyticsAdmin = google.analyticsadmin({
      version: "v1beta",
      auth
    });

    const response = await analyticsAdmin.accountSummaries.list({
      pageSize: 200
    });

    const properties =
      response.data.accountSummaries?.flatMap(
        (accountSummary) =>
          accountSummary.propertySummaries?.map(mapPropertySummary) || []
      ) || [];

    res.json({ properties });
  } catch (error) {
    next(error);
  }
});

app.get(
  "/api/google-analytics/properties/:propertyId/event-counts",
  async (req, res, next) => {
    try {
      const auth = getAuthenticatedOAuthClient(req);
      const analyticsData = google.analyticsdata({
        version: "v1beta",
        auth
      });
      const propertyId = String(req.params.propertyId);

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

      res.json({
        eventCounts: mapEventCounts(response.data.rows)
      });
    } catch (error) {
      next(error);
    }
  }
);

app.get("/api/google-analytics/session", async (req, res) => {
  res.json({ connected: Boolean(req.session.googleTokens) });
});

app.get("/api/bigquery/session", async (req, res) => {
  res.json({ connected: Boolean(req.session.bigQueryTokens) });
});

app.get("/api/bigquery/projects", async (req, res, next) => {
  try {
    const bigquery = google.bigquery({
      version: "v2",
      auth: getBigQueryAuthenticatedClient(req)
    });
    const response = await bigquery.projects.list();
    const projects =
      response.data.projects?.map((project) => ({
        id: project.id || "",
        friendlyName: project.friendlyName || project.id || ""
      })) || [];

    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

app.get("/api/bigquery/projects/:projectId/datasets", async (req, res, next) => {
  try {
    const bigquery = google.bigquery({
      version: "v2",
      auth: getBigQueryAuthenticatedClient(req)
    });
    const projectId = String(req.params.projectId);
    const response = await bigquery.datasets.list({
      projectId,
      all: true
    });
    const datasets =
      response.data.datasets?.map((dataset) => ({
        id: dataset.datasetReference?.datasetId || "",
        projectId: dataset.datasetReference?.projectId || projectId,
        friendlyName:
          dataset.friendlyName ||
          dataset.datasetReference?.datasetId ||
          "Unnamed Dataset"
      })) || [];

    res.json({ datasets });
  } catch (error) {
    next(error);
  }
});

app.get(
  "/api/bigquery/projects/:projectId/datasets/:datasetId/tables",
  async (req, res, next) => {
    try {
      const bigquery = google.bigquery({
        version: "v2",
        auth: getBigQueryAuthenticatedClient(req)
      });
      const projectId = String(req.params.projectId);
      const datasetId = String(req.params.datasetId);
      const response = await bigquery.tables.list({
        projectId,
        datasetId
      });
      const tables =
        response.data.tables?.map((table) => ({
          id: table.tableReference?.tableId || "",
          type: table.type || ""
        })) || [];
      const ga4Tables = tables.filter((table) =>
        /^events(_intraday)?_\d+/.test(table.id)
      );

      res.json({
        tables,
        ga4Tables,
        hasGa4Export: ga4Tables.length > 0
      });
    } catch (error) {
      next(error);
    }
  }
);

app.get(
  "/api/bigquery/projects/:projectId/datasets/:datasetId/ga4-export-status",
  async (req, res, next) => {
    try {
      const bigquery = google.bigquery({
        version: "v2",
        auth: getBigQueryAuthenticatedClient(req)
      });
      const projectId = String(req.params.projectId);
      const datasetId = String(req.params.datasetId);
      const response = await bigquery.tables.list({
        projectId,
        datasetId
      });
      const ga4Tables =
        response.data.tables
          ?.map((table) => ({
            id: table.tableReference?.tableId || "",
            type: table.type || ""
          }))
          .filter((table) => /^events(_intraday)?_\d+/.test(table.id)) || [];
      const latestTable =
        [...ga4Tables].sort((left, right) => right.id.localeCompare(left.id))[0] || null;

      res.json({
        hasGa4Export: ga4Tables.length > 0,
        latestTable,
        tables: ga4Tables
      });
    } catch (error) {
      next(error);
    }
  }
);

app.post(
  "/api/bigquery/projects/:projectId/datasets/:datasetId/query-preview",
  async (req, res, next) => {
    try {
      const bigquery = google.bigquery({
        version: "v2",
        auth: getBigQueryAuthenticatedClient(req)
      });
      const projectId = String(req.params.projectId);
      const datasetId = String(req.params.datasetId);
      const tablesResponse = await bigquery.tables.list({
        projectId,
        datasetId
      });
      const ga4Tables =
        tablesResponse.data.tables
          ?.map((table) => table.tableReference?.tableId || "")
          .filter((tableId) => /^events(_intraday)?_\d+/.test(tableId)) || [];
      const latestTable = [...ga4Tables].sort((left, right) =>
        right.localeCompare(left)
      )[0];

      if (!latestTable) {
        const error = new Error("No GA4 export tables found in the selected dataset.");
        error.statusCode = 404;
        throw error;
      }

      const query = [
        "SELECT event_date, event_name, user_pseudo_id, event_timestamp",
        `FROM \`${projectId}.${datasetId}.${latestTable}\``,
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

      const fieldNames =
        response.data.schema?.fields?.map((field) => field.name) || [];
      const rows =
        response.data.rows?.map((row) =>
          Object.fromEntries(
            fieldNames.map((fieldName, index) => [fieldName, row.f?.[index]?.v ?? ""])
          )
        ) || [];

      res.json({
        tableId: latestTable,
        query,
        rows
      });
    } catch (error) {
      next(error);
    }
  }
);

app.post(
  "/api/bigquery/projects/:projectId/datasets/:datasetId/test-source-query",
  async (req, res, next) => {
    try {
      const bigquery = google.bigquery({
        version: "v2",
        auth: getBigQueryAuthenticatedClient(req)
      });
      const projectId = String(req.params.projectId);
      const datasetId = String(req.params.datasetId);
      const tablesResponse = await bigquery.tables.list({
        projectId,
        datasetId
      });
      const ga4Tables =
        tablesResponse.data.tables
          ?.map((table) => table.tableReference?.tableId || "")
          .filter((tableId) => /^events(_intraday)?_\d+/.test(tableId)) || [];

      if (ga4Tables.length === 0) {
        const error = new Error("No GA4 export tables found in the selected dataset.");
        error.statusCode = 404;
        throw error;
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

      const fieldNames =
        response.data.schema?.fields?.map((field) => field.name) || [];
      const rows =
        response.data.rows?.map((row) =>
          Object.fromEntries(
            fieldNames.map((fieldName, index) => [fieldName, row.f?.[index]?.v ?? null])
          )
        ) || [];

      res.json({
        query,
        rowCount: rows.length,
        rows
      });
    } catch (error) {
      next(error);
    }
  }
);

app.post("/api/google-analytics/logout", (req, res) => {
  req.session.destroy(() => {
    res.status(204).end();
  });
});

app.use((error, req, res, next) => {
  const statusCode = error.statusCode || error.code || 500;
  const message =
    error.errors?.[0]?.message || error.message || "Unexpected server error.";

  res.status(Number(statusCode) >= 400 ? Number(statusCode) : 500).json({
    error: message
  });
});

app.listen(PORT, () => {
  console.log(`GA4 OAuth server listening on http://localhost:${PORT}`);
});
